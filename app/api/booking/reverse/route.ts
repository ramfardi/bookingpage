export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { reverseGeocode } from "@/app/lib/geocode";
import { CLIENT_LANGUAGES, type ClientLanguage } from "@/app/lib/i18n";

/*
 * POST /api/booking/reverse { lat, lon, lang }
 *
 * Booking form, "Choose on map": a readable address for the point the
 * client picked. Display only: the booking keeps the exact coordinates.
 */

const hits = new Map<string, { count: number; ts: number }>();

function limited(ip: string, limit = 30, windowMs = 10 * 60 * 1000) {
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
  const headers = { "Cache-Control": "no-store" };
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (limited(ip)) return NextResponse.json({ label: null }, { status: 429, headers });

  const body = await req.json().catch(() => null);
  const lat = Number(body?.lat);
  const lon = Number(body?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: "Bad point" }, { status: 400, headers });
  }
  const lang: ClientLanguage = (CLIENT_LANGUAGES as readonly string[]).includes(body?.lang) ? body.lang : "en";

  const label = await reverseGeocode(lat, lon, lang);
  return NextResponse.json({ label }, { headers });
}
