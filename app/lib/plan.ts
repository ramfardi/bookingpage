import "server-only";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import {
  NOT_PET_ENTITLEMENTS,
  TRIAL_DAYS,
  computeEntitlements,
  toPublicEntitlements,
  type Entitlements,
  type SubscriptionRow,
} from "@/app/lib/petPlans";
import { TRIAL_STAFF_SEATS } from "@/app/lib/staff";

/*
 * Server side of pet grooming plans: loads a site's subscription row and
 * works out what it may use (app/lib/petPlans.ts). Rows are created on
 * first use with the free start (first FREE_BOOKINGS bookings, up to
 * TRIAL_DAYS days) and changed only by the Stripe webhook.
 */

const TABLE = "site_subscriptions";
const DAY = 86_400_000;

export const isPetSite = (customer?: Pick<CustomerConfig, "templateId"> | null) =>
  customer?.templateId === "pet";

export async function loadSubscriptionRow(siteId: string): Promise<SubscriptionRow> {
  const supabase = getSupabase();
  const { data, error } = await supabase.from(TABLE).select("*").eq("site_id", siteId).maybeSingle();
  if (error) throw new Error(`${TABLE}: ${error.message}`);
  if (data) return data as SubscriptionRow;

  // First time: start the free trial.
  const row = { site_id: siteId, trial_ends_at: new Date(Date.now() + TRIAL_DAYS * DAY).toISOString() };
  const { data: inserted, error: insertError } = await supabase
    .from(TABLE)
    .upsert(row, { onConflict: "site_id", ignoreDuplicates: true })
    .select("*")
    .maybeSingle();
  if (insertError) throw new Error(`${TABLE}: ${insertError.message}`);
  if (inserted) return inserted as SubscriptionRow;

  // Someone else created it at the same moment.
  const again = await supabase.from(TABLE).select("*").eq("site_id", siteId).maybeSingle();
  return (again.data as SubscriptionRow | null) ?? (row as SubscriptionRow);
}

/*
 * Bookings counted toward the free start (FREE_BOOKINGS): every saved
 * appointment, online or added by the groomer. Cancelled ones are deleted
 * (app/lib/cancellation.ts), so they don't count. null if the count fails:
 * a database hiccup never ends someone's free start.
 */
export async function countFreeBookings(siteId: string): Promise<number | null> {
  const { count, error } = await getSupabase()
    .from("booking_appointments")
    .select("event_uid", { count: "exact", head: true })
    .eq("site_id", siteId);
  if (error) {
    console.error("Counting bookings failed:", error);
    return null;
  }
  return count ?? 0;
}

export async function getEntitlements(
  siteId: string,
  customer: Pick<CustomerConfig, "templateId"> | null | undefined
): Promise<Entitlements> {
  if (!isPetSite(customer)) return NOT_PET_ENTITLEMENTS;
  try {
    const row = await loadSubscriptionRow(siteId);
    // Only count bookings while the free start could still be on.
    const free = computeEntitlements(row);
    return computeEntitlements(row, Date.now(), free.source === "trial" ? await countFreeBookings(siteId) : null);
  } catch (error) {
    // Table missing (SQL not run) or a database hiccup: never lock a groomer
    // out of their own site because of our problem.
    console.error("Plan lookup failed, allowing full access:", error);
    return { ...computeEntitlements(null), tier: "pro", source: "trial", bookingOpen: true, clients: true, mobile: true, route: true, upcoming: true, removeBranding: false, staffSeats: TRIAL_STAFF_SEATS };
  }
}

/* Attach the public part of the plan to a config served to pages / used in emails. */
export async function withEntitlements<T extends CustomerConfig>(siteId: string, config: T): Promise<T> {
  const ent = await getEntitlements(siteId, config);
  return { ...config, entitlements: toPublicEntitlements(ent) };
}

/* For owner-only API routes: null if allowed, else the Pro-required reason. */
export async function requirePro(
  siteId: string,
  customer: Pick<CustomerConfig, "templateId">,
  feature: "clients" | "route" | "upcoming" | "mobile"
): Promise<{ error: string; code: "PRO_REQUIRED" } | null> {
  const ent = await getEntitlements(siteId, customer);
  return ent[feature]
    ? null
    : { error: "This is a Pro feature. Upgrade to Pro in Subscription to use it.", code: "PRO_REQUIRED" };
}
