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
 * - Owners cancel / update their card in Stripe's Customer Portal
 *   (/api/billing/portal). Plans are switched with our own button
 *   (/api/billing/change-plan): the portal can't switch a subscription
 *   that has more than one line, which staff seats add.
 * - Staff (app/lib/staff.ts): each extra groomer is a second line on the
 *   same subscription (STRIPE_PRICE_PET_STAFF, quantity = seats), changed
 *   with /api/billing/staff, prorated.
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

/* $5/month per extra groomer (USD and CAD on the same Stripe price). */
export function staffPriceId(): string | null {
  return process.env.STRIPE_PRICE_PET_STAFF?.trim() || null;
}

/* $8/month per extra groomer when groomers can reply to clients' texts (staff.groomerReplies). */
export function staffReplyPriceId(): string | null {
  return process.env.STRIPE_PRICE_PET_STAFF_REPLY?.trim() || null;
}

/*
 * Price rises with existing customers kept on their price ("grandfathered"):
 * create the new prices in Stripe, put the new IDs in the usual env vars and
 * list the OLD ones here, so their subscriptions are still recognised:
 *   STRIPE_LEGACY_PRICES = "basic:price_A,pro:price_B,proplus:price_C,staff:price_D,staff_reply:price_E"
 * (several old prices per kind are fine). New checkouts use the new prices;
 * existing subscriptions keep theirs, also when seats are added or removed.
 */
type PriceKind = PetPlanKey | "staff" | "staff_reply";
function legacyPrices(kind: PriceKind): string[] {
  return (process.env.STRIPE_LEGACY_PRICES ?? "")
    .split(",")
    .map((pair) => pair.split(":").map((s) => s.trim()))
    .filter(([k, id]) => k === kind && Boolean(id))
    .map(([, id]) => id);
}

/* A $8 seat price (groomers can reply), current or old. */
export const isReplySeatPrice = (id?: string | null) =>
  Boolean(id) && ((Boolean(staffReplyPriceId()) && id === staffReplyPriceId()) || legacyPrices("staff_reply").includes(id!));

/* Either seat price, current or old: the staff line of a subscription. */
export const isStaffPrice = (id?: string | null) =>
  Boolean(id) && (id === staffPriceId() || isReplySeatPrice(id) || legacyPrices("staff").includes(id!));

/* The seat price for this site: with replies ($8) or receive-only ($5). */
export const seatPriceFor = (replies: boolean) => (replies ? staffReplyPriceId() : staffPriceId());

export function planForPriceId(priceId?: string | null): PetPlanKey | null {
  if (!priceId) return null;
  for (const key of ["basic", "pro", "proplus"] as const) {
    if (priceIdFor(key) === priceId || legacyPrices(key).includes(priceId)) return key;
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

  // The plan line, found by its price (the staff line may come first).
  const item = sub.items.data.find((i) => planForPriceId(i.price?.id)) ?? sub.items.data.find((i) => !isStaffPrice(i.price?.id)) ?? sub.items.data[0];
  const staffItem = sub.items.data.find((i) => isStaffPrice(i.price?.id));
  const plan = planForPriceId(item?.price?.id) ?? (isPetPlanKey(sub.metadata?.plan) ? sub.metadata.plan : null);
  const periodEnd =
    (sub as unknown as { current_period_end?: number }).current_period_end ??
    (item as unknown as { current_period_end?: number })?.current_period_end;

  const row = {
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
  };
  const save = (r: Record<string, unknown>) => supabase.from("site_subscriptions").upsert(r, { onConflict: "site_id" });
  let { error } = await save({ ...row, staff_seats: staffItem?.quantity ?? 0 });
  // staff_seats not added yet (supabase/staff.sql).
  if (error && /staff_seats/.test(error.message)) ({ error } = await save(row));
  if (error) throw new Error(`site_subscriptions: ${error.message}`);

  // "Groomers can reply" follows the seat price actually paid ($8 vs $5).
  if (staffItem) {
    const paysReplies = isReplySeatPrice(staffItem.price?.id);
    const { data: siteRow } = await supabase.from("sites").select("data").eq("site_id", siteId).maybeSingle();
    const data = siteRow?.data as { staff?: { members?: unknown[]; groomerReplies?: boolean } } | undefined;
    if (data && (data.staff?.groomerReplies === true) !== paysReplies) {
      const staff = { members: [], ...(data.staff ?? {}) } as { members: unknown[]; groomerReplies?: boolean };
      if (paysReplies) staff.groomerReplies = true;
      else delete staff.groomerReplies;
      await supabase.from("sites").update({ data: { ...data, staff } }).eq("site_id", siteId);
    }
  }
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

/* ---------------- changes from the editor ---------------- */

type ChangeResult = { ok: true } | { ok: false; error: string; status: number };

async function liveSubscription(siteId: string) {
  const { data } = await getSupabase()
    .from("site_subscriptions")
    .select("stripe_subscription_id, status, plan")
    .eq("site_id", siteId)
    .maybeSingle();
  if (!data?.stripe_subscription_id || !["active", "trialing", "past_due"].includes(String(data.status))) return null;
  return stripe().subscriptions.retrieve(data.stripe_subscription_id);
}

/*
 * Paid groomer seats (Pro / Pro Plus only). Adds, changes or removes the
 * staff line; Stripe prorates the difference on the next invoice.
 */
export async function setStaffSeats(siteId: string, seats: number, replies = false): Promise<ChangeResult> {
  // The seat price follows "Groomers can reply" ($8) or not ($5).
  const price = seatPriceFor(replies);
  if (!price) {
    console.error(replies ? "Missing STRIPE_PRICE_PET_STAFF_REPLY." : "Missing STRIPE_PRICE_PET_STAFF.");
    return { ok: false, error: "Team seats aren't available right now.", status: 500 };
  }
  const sub = await liveSubscription(siteId);
  if (!sub) return { ok: false, error: "Choose the Pro plan first, then add your team.", status: 400 };
  const planItem = sub.items.data.find((i) => planForPriceId(i.price?.id));
  const plan = planForPriceId(planItem?.price?.id);
  if (!plan || plan === "basic") return { ok: false, error: "Team seats come with Pro and Pro Plus. Switch to Pro first.", status: 400 };

  const staffItem = sub.items.data.find((i) => isStaffPrice(i.price?.id));
  // Same seat type as now: only the number changes, so an older (grandfathered) seat price stays.
  const sameKind = staffItem && isReplySeatPrice(staffItem.price?.id) === replies;
  const items =
    seats > 0
      ? [staffItem ? (sameKind ? { id: staffItem.id, quantity: seats } : { id: staffItem.id, price, quantity: seats }) : { price, quantity: seats }]
      : staffItem
        ? [{ id: staffItem.id, deleted: true }]
        : [];
  if (!items.length) return { ok: true };
  await stripe().subscriptions.update(sub.id, { items, proration_behavior: "create_prorations" });
  await syncSubscription(sub.id, siteId);
  return { ok: true };
}

/* Switch Basic / Pro / Pro Plus. Moving to Basic removes the staff line. */
export async function changePlan(siteId: string, plan: PetPlanKey): Promise<ChangeResult> {
  const price = priceIdFor(plan);
  if (!price) {
    console.error(`Missing Stripe price env for pet plan "${plan}".`);
    return { ok: false, error: "Couldn't switch plans right now.", status: 500 };
  }
  const sub = await liveSubscription(siteId);
  if (!sub) return { ok: false, error: "No active plan to switch. Choose a plan instead.", status: 400 };
  const planItem = sub.items.data.find((i) => planForPriceId(i.price?.id)) ?? sub.items.data.find((i) => !isStaffPrice(i.price?.id));
  if (!planItem) return { ok: false, error: "Couldn't find your plan in Stripe.", status: 500 };
  if (planItem.price?.id === price) return { ok: true };

  const staffItem = sub.items.data.find((i) => isStaffPrice(i.price?.id));
  await stripe().subscriptions.update(sub.id, {
    items: [
      { id: planItem.id, price },
      ...(plan === "basic" && staffItem ? [{ id: staffItem.id, deleted: true }] : []),
      // Leaving Pro Plus: groomers can't reply any more, seats back to $5.
      ...(plan === "pro" && staffItem && isReplySeatPrice(staffItem.price?.id) && staffPriceId()
        ? [{ id: staffItem.id, price: staffPriceId()!, quantity: staffItem.quantity ?? 1 }]
        : []),
    ],
    proration_behavior: "create_prorations",
    metadata: { ...sub.metadata, plan },
  });
  await syncSubscription(sub.id, siteId);
  if (plan !== "proplus") await setGroomerReplies(siteId, false).catch((e) => console.error("Turning off groomer replies failed:", e));
  return { ok: true };
}

/*
 * Pro Plus: "Groomers can reply to clients' texts" on / off. Changes the
 * seat price of the staff line ($5 <-> $8, prorated) and saves the setting
 * on the site in the same step, so billing and the site always agree.
 * No paid seats (free start, or no team yet): only the setting changes.
 */
export async function setGroomerReplies(siteId: string, on: boolean): Promise<ChangeResult> {
  const sub = await liveSubscription(siteId);
  const staffItem = sub?.items.data.find((i) => isStaffPrice(i.price?.id));
  if (sub && staffItem) {
    const price = seatPriceFor(on);
    if (!price) {
      console.error(on ? "Missing STRIPE_PRICE_PET_STAFF_REPLY." : "Missing STRIPE_PRICE_PET_STAFF.");
      return { ok: false, error: "This option isn't available right now.", status: 500 };
    }
    // Already the right seat type (maybe an older price): leave it.
    if (isReplySeatPrice(staffItem.price?.id) !== on) {
      await stripe().subscriptions.update(sub.id, {
        items: [{ id: staffItem.id, price, quantity: staffItem.quantity ?? 1 }],
        proration_behavior: "create_prorations",
      });
      await syncSubscription(sub.id, siteId);
    }
  }
  const { data: site, error } = await getSupabase().from("sites").select("data").eq("site_id", siteId).maybeSingle();
  if (error || !site?.data) return { ok: false, error: "Couldn't save the setting.", status: 500 };
  const data = site.data as { staff?: { members?: unknown[]; groomerReplies?: boolean } };
  const staff = { members: [], ...(data.staff ?? {}), groomerReplies: on };
  if (!on) delete (staff as { groomerReplies?: boolean }).groomerReplies;
  const { error: saveError } = await getSupabase().from("sites").update({ data: { ...data, staff } }).eq("site_id", siteId);
  if (saveError) return { ok: false, error: "Couldn't save the setting.", status: 500 };
  return { ok: true };
}
