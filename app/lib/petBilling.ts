import "server-only";

import Stripe from "stripe";

import { getSupabase } from "@/app/lib/supabase";
import { PET_PLANS, isPetPlanKey, type PetPlanKey } from "@/app/lib/petPlans";

/*
 * Stripe subscriptions for pet grooming sites (Basic / Pro / Pro Plus).
 *
 * - Checkout: /api/billing/checkout creates a subscription Checkout
 *   session tagged with the site (metadata + client_reference_id), with
 *   Stripe Tax (GST/HST, US sales tax) and a required billing address.
 * - The webhook calls syncSubscription() for checkout.session.completed
 *   and customer.subscription.created/updated/deleted. It re-reads the
 *   subscription from Stripe, so event payload versions don't matter.
 * - Owners cancel / switch / update their card in Stripe's Customer
 *   Portal (/api/billing/portal).
 */

export const BILLING_VERSION = "pet-sub-1";

let client: Stripe | null = null;
export function stripe(): Stripe {
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY!);
  return client;
}

export function priceIdFor(plan: PetPlanKey): string | null {
  return process.env[PET_PLANS[plan].priceEnv]?.trim() || null;
}

export function planForPriceId(priceId?: string | null): PetPlanKey | null {
  if (!priceId) return null;
  for (const key of ["basic", "pro", "proplus"] as const) {
    if (priceIdFor(key) === priceId) return key;
  }
  return null;
}

export const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com";

/* Subscription -> site_subscriptions row. Returns the site it updated. */
export async function syncSubscription(
  subscriptionOrId: string | Stripe.Subscription,
  siteIdHint?: string | null
): Promise<string | null> {
  const id = typeof subscriptionOrId === "string" ? subscriptionOrId : subscriptionOrId.id;
  // Always re-read: the webhook payload may use a different API version.
  const sub = await stripe().subscriptions.retrieve(id);

  const supabase = getSupabase();
  let siteId = sub.metadata?.siteId || siteIdHint || null;
  if (!siteId) {
    const { data } = await supabase
      .from("site_subscriptions")
      .select("site_id")
      .eq("stripe_subscription_id", sub.id)
      .maybeSingle();
    siteId = data?.site_id ?? null;
  }
  if (!siteId) {
    console.error("Subscription without a site:", sub.id);
    return null;
  }

  const item = sub.items.data[0];
  const plan = planForPriceId(item?.price?.id) ?? (isPetPlanKey(sub.metadata?.plan) ? sub.metadata.plan : null);
  const periodEnd =
    (sub as unknown as { current_period_end?: number }).current_period_end ??
    (item as unknown as { current_period_end?: number })?.current_period_end;

  const { error } = await supabase.from("site_subscriptions").upsert(
    {
      site_id: siteId,
      plan,
      status: sub.status,
      stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
      stripe_subscription_id: sub.id,
      price_id: item?.price?.id ?? null,
      currency: sub.currency ?? null,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      cancel_at_period_end: Boolean(sub.cancel_at_period_end),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "site_id" }
  );
  if (error) throw new Error(`site_subscriptions: ${error.message}`);
  return siteId;
}

export async function handleSubscriptionEvent(event: Stripe.Event): Promise<boolean> {
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.mode !== "subscription" || session.metadata?.billingVersion !== BILLING_VERSION) return false;
    if (session.subscription) {
      await syncSubscription(
        typeof session.subscription === "string" ? session.subscription : session.subscription.id,
        session.metadata?.siteId ?? session.client_reference_id
      );
    }
    return true;
  }

  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    const sub = event.data.object as Stripe.Subscription;
    // Only ours (other products don't use subscriptions, but be safe).
    if (sub.metadata?.billingVersion && sub.metadata.billingVersion !== BILLING_VERSION) return false;
    await syncSubscription(sub);
    return true;
  }

  return false;
}
