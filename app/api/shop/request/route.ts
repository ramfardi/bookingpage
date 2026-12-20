export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { requestAddToVisit } from "@/app/lib/shopOrders";

/*
 * POST /api/shop/request { siteId, email, items: "id:2,id2:1" }
 * Shop page → "Add to my next groom": emails the client a one-tap link
 * if they have an upcoming appointment. The answer never says whether
 * they do (privacy).
 */

const recent = new Map<string, number[]>();
const WINDOW = 10 * 60_000;
const LIMIT = 8;

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (hits.length >= LIMIT) {
    return NextResponse.json({ error: "Too many requests. Please try again in a few minutes." }, { status: 429 });
  }
  recent.set(ip, [...hits, now]);

  const body = await request.json().catch(() => null);
  const siteId = String(body?.siteId ?? "").trim();
  if (!siteId) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  try {
    const result = await requestAddToVisit(siteId, String(body?.email ?? ""), String(body?.items ?? ""));
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Shop request failed:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
