export const runtime = "nodejs";

import { NextResponse } from "next/server";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { getEntitlements } from "@/app/lib/plan";
import { addToWaitlist } from "@/app/lib/waitlist";
import { todayFor } from "@/app/lib/routeDay";

/*
 * POST /api/booking/waitlist { siteId, email, name, petName, service, dateFrom, dateTo }
 * Booking page: "No time that works? Join the waitlist" (Pro sites).
 */

const hits = new Map<string, { count: number; ts: number }>();
function limited(ip: string, limit = 5, windowMs = 10 * 60 * 1000) {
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
  if (limited(ip)) return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (body?.company) return NextResponse.json({ ok: true }); // honeypot
  const siteId = String(body?.siteId ?? "").trim().slice(0, 100);
  if (!siteId) return NextResponse.json({ error: "Missing site." }, { status: 400 });

  const { data: site } = await getSupabase().from("sites").select("data").eq("site_id", siteId).maybeSingle();
  if (!site) return NextResponse.json({ error: "Site not found." }, { status: 404 });
  const customer = site.data as CustomerConfig;

  const ent = await getEntitlements(siteId, customer);
  if (ent.tier !== "pro") return NextResponse.json({ error: "The waitlist isn't available." }, { status: 400 });

  try {
    const entry = await addToWaitlist(siteId, body ?? {}, todayFor(customer.timeZone));
    return NextResponse.json({ ok: true, dateFrom: entry.date_from, dateTo: entry.date_to });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Couldn't join the waitlist.";
    const friendly = !/waitlist:/.test(message);
    if (!friendly) console.error("Waitlist add failed:", message);
    return NextResponse.json(
      { error: friendly ? message : "Couldn't join the waitlist. Please try again." },
      { status: friendly ? 400 : 500 }
    );
  }
}
