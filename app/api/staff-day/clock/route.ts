export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";

import { TIME_CLOCK } from "@/app/lib/staff";
import { staffFromLink } from "@/app/lib/staffDay";
import { ClockError, clockIn, clockOut, clockStatus } from "@/app/lib/timeClock";

/*
 * POST /api/staff-day/clock { site, staff, k, action: "in" | "out" }
 *
 * A groomer clocks in or out on their "My day" page (app/lib/timeClock.ts).
 * The key in their private link is the only access. Returns the new status.
 */
const noStore = { "Cache-Control": "no-store, private" };

export async function POST(request: Request) {
  if (!TIME_CLOCK) return NextResponse.json({ error: "Clock in isn't turned on." }, { status: 404, headers: noStore });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const siteId = String(body?.site ?? "").trim().slice(0, 100);
  const staffId = String(body?.staff ?? "").trim().slice(0, 40);
  const key = String(body?.k ?? "").trim();
  const action = body?.action;
  if (action !== "in" && action !== "out") return NextResponse.json({ error: "Bad request." }, { status: 400, headers: noStore });

  try {
    const access = await staffFromLink(siteId, staffId, key);
    if (!access) {
      return NextResponse.json(
        { error: "This link doesn't work anymore. Ask the salon owner for your new link.", code: "NOT_FOUND" },
        { status: 404, headers: noStore }
      );
    }
    if (action === "in") await clockIn(siteId, staffId);
    else await clockOut(siteId, staffId);
    return NextResponse.json({ clock: await clockStatus(siteId, access.customer, staffId) }, { headers: noStore });
  } catch (error) {
    if (error instanceof ClockError) return NextResponse.json({ error: error.message }, { status: 400, headers: noStore });
    console.error("Clock in/out failed:", error);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500, headers: noStore });
  }
}
