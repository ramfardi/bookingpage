export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import { CALENDAR_MAX_DAYS, getCalendar, getUpcoming } from "@/app/lib/upcoming";

/*
 * GET /api/site/{siteId}/upcoming
 * GET /api/site/{siteId}/upcoming?from=YYYY-MM-DD&to=YYYY-MM-DD  (calendar: every visit in the range, past ones too)
 *
 * The editor's Upcoming tab: confirmed appointments that haven't
 * finished, soonest first, with service + travel totals. Same protection
 * as Clients: the edit token AND an owner session (emailed code).
 */
export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const noStore = { "Cache-Control": "no-store" };

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });

  // Pro feature (the trial includes it).
  const notPro = await requirePro(siteId, site.data, "upcoming");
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

  // ?from=YYYY-MM-DD&to=YYYY-MM-DD: the calendar (day / week / month), past visits too.
  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (from || to) {
    const DATE = /^\d{4}-\d{2}-\d{2}$/;
    if (!from || !to || !DATE.test(from) || !DATE.test(to) || from > to) {
      return NextResponse.json({ error: "Choose a start and end date." }, { status: 400, headers: noStore });
    }
    if (Date.parse(to) - Date.parse(from) > (CALENDAR_MAX_DAYS - 1) * 86_400_000) {
      return NextResponse.json({ error: "That range is too long." }, { status: 400, headers: noStore });
    }
    try {
      return NextResponse.json(await getCalendar(siteId, site.data, from, to), { headers: noStore });
    } catch (error) {
      console.error("Calendar failed:", error);
      return NextResponse.json({ error: "Couldn't load your calendar. Please try again." }, { status: 500, headers: noStore });
    }
  }

  try {
    return NextResponse.json(await getUpcoming(siteId, site.data), { headers: noStore });
  } catch (error) {
    console.error("Upcoming appointments failed:", error);
    return NextResponse.json(
      { error: "Couldn't load your appointments. Please try again." },
      { status: 500, headers: noStore }
    );
  }
}
