export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import { getRouteDay, todayFor } from "@/app/lib/routeDay";

/*
 * GET /api/site/{siteId}/route-day?date=YYYY-MM-DD
 *
 * The editor's Route map: one day's appointments with client addresses.
 * Same protection as Clients: the edit token AND an owner session
 * (emailed code) in this browser.
 */
export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const noStore = { "Cache-Control": "no-store" };

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });

  // Pro feature (the trial includes it).
  const notPro = await requirePro(siteId, site.data, "route");
  if (notPro) return NextResponse.json(notPro, { status: 402, headers: noStore });

  let verified = false;
  try {
    verified = await ownerCanAccess(siteId);
  } catch (error) {
    console.error("Owner session check failed:", error);
  }
  if (!verified) {
    return NextResponse.json(
      { error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" },
      { status: 401, headers: noStore }
    );
  }

  const requested = new URL(request.url).searchParams.get("date") ?? "";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(requested) ? requested : todayFor(site.data.timeZone);

  try {
    // Team: ?staff= shows one groomer's route (app/lib/staff.ts).
    const staff = (new URL(request.url).searchParams.get("staff") ?? "").trim().slice(0, 40) || null;
    return NextResponse.json(await getRouteDay(siteId, site.data, date, staff), { headers: noStore });
  } catch (error) {
    console.error("Route day failed:", error);
    return NextResponse.json({ error: "Couldn't load this day. Please try again." }, { status: 500, headers: noStore });
  }
}
