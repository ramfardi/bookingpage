export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";

import { loadStaffDay } from "@/app/lib/staffDay";

/*
 * GET /api/staff-day?site={siteId}&staff={staffId}&k={key}
 *
 * A groomer's "My day" (app/lib/staffDay.ts): their visits today and
 * tomorrow and this month's earnings. The key in their private link is
 * the only access; a wrong or reset link gets 404.
 */
const noStore = { "Cache-Control": "no-store, private", Pragma: "no-cache" };

export async function GET(request: Request) {
  const url = new URL(request.url);
  const siteId = (url.searchParams.get("site") ?? "").trim().slice(0, 100);
  const staffId = (url.searchParams.get("staff") ?? "").trim().slice(0, 40);
  const key = (url.searchParams.get("k") ?? "").trim();
  try {
    const day = await loadStaffDay(siteId, staffId, key);
    if (!day) {
      return NextResponse.json(
        { error: "This link doesn't work anymore. Ask the salon owner for your new link.", code: "NOT_FOUND" },
        { status: 404, headers: noStore }
      );
    }
    return NextResponse.json(day, { headers: noStore });
  } catch (error) {
    console.error("Staff day failed:", error);
    return NextResponse.json({ error: "Couldn't load your day. Please try again." }, { status: 500, headers: noStore });
  }
}
