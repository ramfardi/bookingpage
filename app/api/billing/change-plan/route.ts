export const runtime = "nodejs";

import { NextResponse } from "next/server";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { requireOwnerCode } from "@/app/lib/ownerGate";
import { isPetSite } from "@/app/lib/plan";
import { changePlan } from "@/app/lib/petBilling";
import { isPetPlanKey } from "@/app/lib/petPlans";

/*
 * POST /api/billing/change-plan { siteId, plan }  (needs the edit token)
 *
 * Switches a live subscription to another plan, prorated. Our own button
 * because Stripe's portal can't switch subscriptions with a staff line.
 * Moving to Basic removes the staff seats (groomers stay saved). Pro Plus
 * is still switched on by hand (ProPlusRequestButton), so only Basic and
 * Pro can be chosen here.
 */
export async function POST(request: Request) {
  const noStore = { "Cache-Control": "no-store" };
  const body = await request.json().catch(() => null);
  const siteId = String(body?.siteId ?? "").trim();
  const plan = body?.plan;

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });
  // Subscription changes also need the emailed code (app/lib/ownerGate.ts).
  const needsCode = await requireOwnerCode(siteId, "Changing your plan");
  if (needsCode) return needsCode;
  const customer = site.data as CustomerConfig;
  if (!isPetSite(customer) || !isPetPlanKey(plan)) {
    return NextResponse.json({ error: "Choose a plan." }, { status: 400, headers: noStore });
  }
  if (plan === "proplus") {
    return NextResponse.json({ error: "Ask for Pro Plus from the Billing page and we will switch it on." }, { status: 400, headers: noStore });
  }

  try {
    const result = await changePlan(siteId, plan);
    return result.ok
      ? NextResponse.json({ ok: true }, { headers: noStore })
      : NextResponse.json({ error: result.error }, { status: result.status, headers: noStore });
  } catch (error) {
    console.error("Changing plan failed:", error);
    return NextResponse.json({ error: "Couldn't switch plans right now. Please try again." }, { status: 500, headers: noStore });
  }
}
