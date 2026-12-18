export const runtime = "nodejs";

import { NextResponse } from "next/server";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { lookupTravel } from "@/app/lib/mobileTravel";
import { mobileEnabled } from "@/app/lib/mobileService";
import { withEntitlements } from "@/app/lib/plan";

/*
 * POST /api/booking/travel { siteId, location }
 *
 * Booking form, mobile services: estimated distance, drive time and
 * travel fee for the client's location. Never returns the owner's base.
 * The booking API recalculates on submit, so this is display only.
 */

const hits = new Map<string, { count: number; ts: number }>();

function limited(ip: string, limit = 60, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now - rec.ts > windowMs) {
    hits.set(ip, { count: 1, ts: now });
    if (hits.size > 5000) hits.delete(hits.keys().next().value as string);
    return false;
  }
  rec.count += 1;
  return rec.count > limit;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (limited(ip)) {
    return NextResponse.json({ error: "Too many lookups. Please wait a few minutes." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const siteId = String(body?.siteId ?? "").trim().slice(0, 100);
  const location = String(body?.location ?? "");
  if (!siteId) return NextResponse.json({ error: "Missing site" }, { status: 400 });

  const { data: site, error } = await getSupabase()
    .from("sites")
    .select("data")
    .eq("site_id", siteId)
    .single();
  if (error || !site) return NextResponse.json({ error: "Site not found" }, { status: 404 });

  const customer = await withEntitlements(siteId, site.data as CustomerConfig);
  if (!mobileEnabled(customer)) {
    return NextResponse.json({ error: "This business doesn't offer mobile services." }, { status: 400 });
  }

  const result = await lookupTravel(siteId, customer, location);
  const headers = { "Cache-Control": "no-store" };

  if (result.status === "not_found") {
    return NextResponse.json({ status: "not_found" }, { headers });
  }
  if (result.status === "unknown") {
    return NextResponse.json({ status: "unknown" }, { headers });
  }

  return NextResponse.json(
    {
      status: "ok",
      placeLabel: result.placeLabel,
      distance: result.estimate.distance,
      unit: result.estimate.unit,
      driveMinutes: result.estimate.driveMinutes,
      fee: result.estimate.fee,
      currency: result.travel.currency,
      outOfRange: result.estimate.outOfRange,
      maxDistance: Number(customer.mobile?.maxDistance) || null,
      // Zone days ("we're in Burnaby on Tue & Thu") and an approximate point
      // (the client's own location) for "we're nearby" time slots.
      zone: result.zone,
      point: {
        lat: Math.round((result.travel.lat ?? 0) * 1000) / 1000,
        lon: Math.round((result.travel.lon ?? 0) * 1000) / 1000,
      },
    },
    { headers }
  );
}
