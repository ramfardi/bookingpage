export const runtime = "nodejs";

import { NextResponse } from "next/server";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { isPetSite } from "@/app/lib/plan";
import { setStaffSeats } from "@/app/lib/petBilling";
import { MAX_STAFF, staffOffered } from "@/app/lib/staff";

/*
 * POST /api/billing/staff { siteId, seats }  (needs the edit token)
 *
 * Sets how many extra groomers the site pays for (Pro / Pro Plus, the
 * staff line on its subscription, prorated). See app/lib/staff.ts.
 */
export async function POST(request: Request) {
  const noStore = { "Cache-Control": "no-store" };
  const body = await request.json().catch(() => null);
  const siteId = String(body?.siteId ?? "").trim();
  const seats = Math.round(Number(body?.seats));

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });
  if (!staffOffered() || !isPetSite(site.data as CustomerConfig)) {
    return NextResponse.json({ error: "Teams aren't available for this site." }, { status: 400, headers: noStore });
  }
  if (!Number.isFinite(seats) || seats < 0 || seats > MAX_STAFF) {
    return NextResponse.json({ error: `Choose between 0 and ${MAX_STAFF} groomers.` }, { status: 400, headers: noStore });
  }

  try {
    const result = await setStaffSeats(siteId, seats);
    return result.ok
      ? NextResponse.json({ ok: true, seats }, { headers: noStore })
      : NextResponse.json({ error: result.error }, { status: result.status, headers: noStore });
  } catch (error) {
    console.error("Changing staff seats failed:", error);
    return NextResponse.json({ error: "Couldn't change your team seats. Please try again." }, { status: 500, headers: noStore });
  }
}
