export const runtime = "nodejs";

import { NextResponse } from "next/server";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { getEntitlements } from "@/app/lib/plan";
import { saveCardCheckout } from "@/app/lib/payments";

/*
 * POST /api/pay/save-card { siteId, email, name } -> { url }
 * After requesting a booking: save a card with the groomer (Stripe
 * Checkout, setup mode, on the groomer's account) for no-show protection.
 */

const hits = new Map<string, { count: number; ts: number }>();
function limited(ip: string, limit = 10, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now - rec.ts > windowMs) {
    hits.set(ip, { count: 1, ts: now });
    return false;
  }
  rec.count += 1;
  return rec.count > limit;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (limited(ip)) return NextResponse.json({ error: "Too many requests." }, { status: 429 });

  const body = await req.json().catch(() => null);
  const siteId = String(body?.siteId ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  if (!siteId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Missing details." }, { status: 400 });
  }

  const { data: site } = await getSupabase().from("sites").select("data").eq("site_id", siteId).maybeSingle();
  const customer = site?.data as CustomerConfig | undefined;
  if (!customer?.payments?.cardOnFile) return NextResponse.json({ error: "Not available." }, { status: 400 });
  if ((await getEntitlements(siteId, customer)).tier !== "pro") return NextResponse.json({ error: "Not available." }, { status: 400 });

  try {
    const url = await saveCardCheckout(siteId, email, String(body?.name ?? "").slice(0, 100) || null);
    return NextResponse.json({ url });
  } catch (error) {
    console.error("Save card failed:", error);
    return NextResponse.json({ error: "Couldn't open the card form. Please try again." }, { status: 500 });
  }
}
