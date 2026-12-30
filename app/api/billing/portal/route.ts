export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { requireOwnerCode } from "@/app/lib/ownerGate";
import { loadSubscriptionRow } from "@/app/lib/plan";
import { BASE_URL, stripe } from "@/app/lib/petBilling";

/*
 * POST /api/billing/portal { siteId, flow? }  (needs the edit token)
 * flow "cancel": opens straight on Stripe's cancel screen for the subscription.
 *
 * Opens Stripe's Customer Portal for the site's subscription: cancel,
 * switch Basic <-> Pro, update the card, download invoices. Protected:
 * anyone could otherwise cancel someone else's plan.
 */
export async function POST(request: Request) {
  const noStore = { "Cache-Control": "no-store" };
  const body = await request.json().catch(() => null);
  const siteId = String(body?.siteId ?? "").trim();

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });
  // Subscription changes also need the emailed code (app/lib/ownerGate.ts).
  const needsCode = await requireOwnerCode(siteId, "Opening your subscription in Stripe");
  if (needsCode) return needsCode;

  try {
    const row = await loadSubscriptionRow(siteId);
    if (!row.stripe_customer_id) {
      return NextResponse.json({ error: "No subscription yet. Choose a plan first." }, { status: 400, headers: noStore });
    }
    const cancel = body?.flow === "cancel" && row.stripe_subscription_id;
    const session = await stripe().billingPortal.sessions.create({
      customer: row.stripe_customer_id,
      ...(cancel
        ? {
            flow_data: {
              type: "subscription_cancel" as const,
              subscription_cancel: { subscription: row.stripe_subscription_id! },
              after_completion: { type: "redirect" as const, redirect: { return_url: `${BASE_URL}/billing/done?status=portal&site=${encodeURIComponent(siteId)}` } },
            },
          }
        : {}),
      // Opened in a new tab; this page says it can be closed.
      return_url: `${BASE_URL}/billing/done?status=portal&site=${encodeURIComponent(siteId)}`,
    });
    return NextResponse.json({ url: session.url }, { headers: noStore });
  } catch (error) {
    console.error("Stripe portal failed:", error);
    return NextResponse.json(
      { error: "Couldn't open billing right now. Please try again." },
      { status: 500, headers: noStore }
    );
  }
}
