/*
 * Pet grooming plans: Basic and Pro (monthly, USD or CAD), with a
 * 14-day free trial of Pro. Pure, safe in the browser.
 *
 * Subscriptions live in public.site_subscriptions (supabase/pet_subscriptions.sql),
 * written only by the Stripe webhook. computeEntitlements() turns a row
 * into what the site may use; app/lib/plan.ts loads the row on the server.
 */

export const TRIAL_DAYS = 14;

export type PetPlanKey = "basic" | "pro";

export type PetPlan = {
  key: PetPlanKey;
  name: string;
  monthlyPrice: number; // same number in USD and CAD
  priceEnv: string; // Stripe price ID (USD with a CAD currency option)
  tagline: string;
  features: string[];
};

export const BASIC_FEATURES = [
  "Your own booking page and link",
  "Smart calendar: service lengths and weekly hours, no double-bookings",
  "Confirmations with calendar invite, reminder the day before",
  "Review requests after each visit",
  "Automatic rebook reminders when each pet is due",
  "Instant price estimate and \"Ask the groomer\" messages",
  "Deposits with your own Stripe, Square or PayPal link",
  "Gallery, before-and-after slider and your photo",
];

export const PRO_EXTRA_FEATURES = [
  "Client profiles: pets, notes and full visit history",
  "Mobile grooming: client address, travel fee and drive-time blocking",
  "\"Time to leave\" email before each mobile visit",
  "Route map of your day with 🐶 and 🐱 pins",
  "Upcoming appointments with totals",
  "No SimpleBookMe branding on your site or emails",
];

export const PET_PLANS: Record<PetPlanKey, PetPlan> = {
  basic: {
    key: "basic",
    name: "Basic",
    monthlyPrice: 4.99,
    priceEnv: "STRIPE_PRICE_PET_BASIC",
    tagline: "Everything you need to take bookings online.",
    features: BASIC_FEATURES,
  },
  pro: {
    key: "pro",
    name: "Pro",
    monthlyPrice: 12.99,
    priceEnv: "STRIPE_PRICE_PET_PRO",
    tagline: "For busy and mobile groomers.",
    features: PRO_EXTRA_FEATURES,
  },
};

export const isPetPlanKey = (v: unknown): v is PetPlanKey => v === "basic" || v === "pro";

export const formatPlanPrice = (plan: PetPlan) => `$${plan.monthlyPrice.toFixed(2)}`;

/* Stripe statuses that keep the plan's features on. past_due: Stripe is retrying the card. */
export const ACTIVE_STATUSES = ["active", "trialing", "past_due"];

export type SubscriptionRow = {
  site_id: string;
  trial_ends_at: string | null;
  plan: string | null;
  status: string | null;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end?: boolean | null;
  currency?: string | null;
};

export type Entitlements = {
  tier: "pro" | "basic" | "none";
  source: "trial" | "subscription" | "expired" | "not-pet";
  bookingOpen: boolean; // false after the trial without a plan: booking paused
  clients: boolean;
  mobile: boolean;
  route: boolean;
  upcoming: boolean;
  removeBranding: boolean;
  plan: PetPlanKey | null; // the paid plan, if any
  trialEndsAt: string | null;
  trialDaysLeft: number | null;
  status: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  hasStripeCustomer: boolean;
};

/* Sites that aren't pet grooming keep everything (they're billed differently). */
export const NOT_PET_ENTITLEMENTS: Entitlements = {
  tier: "pro",
  source: "not-pet",
  bookingOpen: true,
  clients: true,
  mobile: true,
  route: true,
  upcoming: true,
  removeBranding: false,
  plan: null,
  trialEndsAt: null,
  trialDaysLeft: null,
  status: null,
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
  hasStripeCustomer: false,
};

const DAY = 86_400_000;

export function computeEntitlements(row: SubscriptionRow | null, now = Date.now()): Entitlements {
  const trialEnd = row?.trial_ends_at ? new Date(row.trial_ends_at).getTime() : NaN;
  const subscribed =
    Boolean(row?.status && ACTIVE_STATUSES.includes(row.status)) && isPetPlanKey(row?.plan);
  const inTrial = Number.isFinite(trialEnd) && trialEnd > now;

  const tier: Entitlements["tier"] = subscribed ? (row!.plan as PetPlanKey) : inTrial ? "pro" : "none";
  const pro = tier === "pro";

  return {
    tier,
    source: subscribed ? "subscription" : inTrial ? "trial" : "expired",
    bookingOpen: tier !== "none",
    clients: pro,
    mobile: pro,
    route: pro,
    upcoming: pro,
    // The trial includes every Pro feature, branding removal too.
    removeBranding: pro,
    plan: subscribed ? (row!.plan as PetPlanKey) : null,
    trialEndsAt: row?.trial_ends_at ?? null,
    trialDaysLeft: inTrial ? Math.max(1, Math.ceil((trialEnd - now) / DAY)) : null,
    status: row?.status ?? null,
    currentPeriodEnd: row?.current_period_end ?? null,
    cancelAtPeriodEnd: Boolean(row?.cancel_at_period_end),
    hasStripeCustomer: Boolean(row?.stripe_customer_id),
  };
}

/* What public pages may see (no Stripe details). */
export type PublicEntitlements = Pick<Entitlements, "tier" | "bookingOpen" | "mobile" | "removeBranding">;

export function toPublicEntitlements(e: Entitlements): PublicEntitlements {
  return { tier: e.tier, bookingOpen: e.bookingOpen, mobile: e.mobile, removeBranding: e.removeBranding };
}
