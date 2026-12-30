export const runtime = "nodejs";

import { NextResponse } from "next/server";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { requireOwnerCode } from "@/app/lib/ownerGate";
import { isPetSite } from "@/app/lib/plan";
import { setGroomerReplies, setStaffSeats } from "@/app/lib/petBilling";
import { getEntitlements } from "@/app/lib/plan";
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
  // Pro Plus: { siteId, groomerReplies: true | false } switches seats between $5 (receive-only) and $8 (can reply).
  const repliesSwitch = typeof body?.groomerReplies === "boolean" ? (body.groomerReplies as boolean) : null;

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });
  // Subscription changes also need the emailed code (app/lib/ownerGate.ts).
  const needsCode = await requireOwnerCode(siteId, "Changing your groomer seats");
  if (needsCode) return needsCode;
  if (!staffOffered() || !isPetSite(site.data as CustomerConfig)) {
    return NextResponse.json({ error: "Teams aren't available for this site." }, { status: 400, headers: noStore });
  }
  if (repliesSwitch !== null) {
    const ent = await getEntitlements(siteId, site.data as CustomerConfig);
    if (repliesSwitch && !ent.autoTexts) {
      return NextResponse.json({ error: "Replying through your business number is part of Pro Plus." }, { status: 402, headers: noStore });
    }
    try {
      const result = await setGroomerReplies(siteId, repliesSwitch);
      return result.ok
        ? NextResponse.json({ ok: true, groomerReplies: repliesSwitch }, { headers: noStore })
        : NextResponse.json({ error: result.error }, { status: result.status, headers: noStore });
    } catch (error) {
      console.error("Changing groomer replies failed:", error);
      return NextResponse.json({ error: "Couldn't change it. Please try again." }, { status: 500, headers: noStore });
    }
  }
  if (!Number.isFinite(seats) || seats < 0 || seats > MAX_STAFF) {
    return NextResponse.json({ error: `Choose between 0 and ${MAX_STAFF} groomers.` }, { status: 400, headers: noStore });
  }

  try {
    const result = await setStaffSeats(siteId, seats, (site.data as CustomerConfig).staff?.groomerReplies === true);
    return result.ok
      ? NextResponse.json({ ok: true, seats }, { headers: noStore })
      : NextResponse.json({ error: result.error }, { status: result.status, headers: noStore });
  } catch (error) {
    console.error("Changing staff seats failed:", error);
    return NextResponse.json({ error: "Couldn't change your team seats. Please try again." }, { status: 500, headers: noStore });
  }
}
