export const runtime = "nodejs";

import { businessInCanada } from "@/app/lib/canada";
import { NextResponse } from "next/server";

import { getSupabase } from "@/app/lib/supabase";
import { isPetSite, loadSubscriptionRow } from "@/app/lib/plan";
import { ACTIVE_STATUSES, PET_PLANS, isPetPlanKey } from "@/app/lib/petPlans";
import { BASE_URL, BILLING_VERSION, priceIdFor, staffPriceId, staffReplyPriceId, stripe } from "@/app/lib/petBilling";
import { MAX_STAFF, staffOffered, visibleMembers } from "@/app/lib/staff";
import type { CustomerConfig } from "@/app/lib/customerConfig";

/*
 * GET /api/billing/checkout?site={siteId}&plan=basic|pro|proplus
 *
 * Starts a Stripe Checkout subscription for a pet grooming site and
 * redirects to it. Linked from the onboarding / trial emails and the
 * editor's Billing panel. No edit token needed: paying for a site only
 * ever benefits that site, and the plan is set by the Stripe webhook.
 */

const done = (status: string, site?: string) =>
  NextResponse.redirect(
    `${BASE_URL}/billing/done?status=${status}${site ? `&site=${encodeURIComponent(site)}` : ""}`,
    303
  );

export async function GET(request: Request) {
  const url = new URL(request.url);
  const siteId = (url.searchParams.get("site") ?? "").trim().slice(0, 100);
  const plan = url.searchParams.get("plan");
  // Pro Plus team seats: "reply" ($8, groomers can reply) or "forward" ($5). Missing: the site's current setting.
  const teamParam = url.searchParams.get("team");

  if (!siteId || !isPetPlanKey(plan)) return done("invalid");

  const { data: site } = await getSupabase()
    .from("sites")
    .select("site_id, data, owner_email")
    .eq("site_id", siteId)
    .maybeSingle();
  if (!site || !isPetSite(site.data as CustomerConfig)) return done("invalid");
  // Pro Plus (automatic texts) is only for businesses in Canada (app/lib/canada.ts).
  if (plan === "proplus" && !businessInCanada(site.data as CustomerConfig)) return done("canada-only", siteId);

  const price = priceIdFor(plan);
  if (!price) {
    console.error(`Missing Stripe price env for pet plan "${plan}".`);
    return done("error", siteId);
  }

  let row;
  try {
    row = await loadSubscriptionRow(siteId);
  } catch (error) {
    console.error("Billing lookup failed:", error);
    return done("error", siteId);
  }

  // Already subscribed: switching plans happens in Stripe's portal, so the
  // owner never ends up paying for two subscriptions.
  if (row.status && ACTIVE_STATUSES.includes(row.status)) {
    return done(row.plan === plan ? "already" : "switch", siteId);
  }

  // Team (app/lib/staff.ts): Pro / Pro Plus pays for the groomers already on the Team tab.
  // Pro Plus with "Groomers can reply": the $8 seat price.
  const wantsReplies = plan === "proplus" && (teamParam ? teamParam === "reply" : (site.data as CustomerConfig).staff?.groomerReplies === true);
  const staffPrice = (wantsReplies ? staffReplyPriceId() : null) ?? staffPriceId();
  const groomers = Math.min(MAX_STAFF, visibleMembers(site.data as CustomerConfig).length);
  const staffLine = plan !== "basic" && staffOffered() && staffPrice && groomers > 0 ? [{ price: staffPrice, quantity: groomers }] : [];

  const meta = { siteId, plan, billingVersion: BILLING_VERSION };
  const existingCustomer = row.stripe_customer_id || undefined;
  const ownerEmail =
    site.owner_email || (site.data as CustomerConfig).email?.bookingNotifications || undefined;
  const automaticTax = (process.env.STRIPE_AUTOMATIC_TAX ?? "on") !== "off";

  try {
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }, ...staffLine],
      client_reference_id: siteId,
      metadata: meta,
      subscription_data: { metadata: meta, description: `SimpleBookMe ${PET_PLANS[plan].name} · ${(site.data as CustomerConfig).businessName ?? siteId}` },
      ...(existingCustomer
        ? { customer: existingCustomer, customer_update: { address: "auto" as const, name: "auto" as const } }
        : { customer_email: ownerEmail }),
      // Canada: GST/HST/PST (and US sales tax) by billing address, added on top.
      automatic_tax: { enabled: automaticTax },
      billing_address_collection: "required",
      tax_id_collection: { enabled: true },
      allow_promotion_codes: true,
      success_url: `${BASE_URL}/billing/done?status=success&site=${encodeURIComponent(siteId)}`,
      cancel_url: `${BASE_URL}/billing/done?status=cancelled&site=${encodeURIComponent(siteId)}`,
    });
    return NextResponse.redirect(session.url!, 303);
  } catch (error) {
    console.error("Stripe checkout failed:", error);
    return done("error", siteId);
  }
}
