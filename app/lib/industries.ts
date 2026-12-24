import type { CustomerConfig } from "./customerConfig";
import { FREE_BOOKINGS, TRIAL_DAYS as PET_TRIAL_DAYS } from "./petPlans";

/*
 * Industry landing pages (/detailing, /pet-grooming, /photographers).
 *
 * One entry per industry. Everything that differs between industries
 * lives here, so a new industry, its own plan price or its own
 * features can be added without touching the page components:
 *
 * - templates: the business types offered in the /setup dropdown when
 *   someone arrives from this landing page (/setup?industry=<slug>).
 *   Add a dedicated template id here once one exists.
 * - plan: the monthly plan shown on /<slug>/pricing. Stripe is set up
 *   later; put the Stripe price id in the env var named by
 *   stripePriceEnv so each industry can bill its own price.
 * - features: what the plan includes. Add industry-only features here.
 * - accent: Tailwind classes (written out in full so Tailwind keeps them).
 */

export type TemplateId = CustomerConfig["templateId"];

export type IndustryAccent = {
  text: string; // accent text, e.g. eyebrow labels
  textHover: string;
  bg: string; // primary buttons
  bgHover: string;
  soft: string; // light highlight rows / badges
  softText: string; // text on the soft background
  border: string; // selected time slot
  dark: string; // dark panel ("your own page")
  darkText: string; // body text on the dark panel
};

export type IndustryPlan = {
  name: string;
  monthlyPrice: number; // USD
  trialDays: number;
  // Free for the first N bookings (pet grooming), for up to trialDays days.
  freeBookings?: number;
  stripePriceEnv: string;
  // Several tiers (pet grooming: Basic / Pro, app/lib/petPlans.ts):
  // monthlyPrice is the lowest and summaries say "from".
  tiered?: boolean;
};

export type Industry = {
  slug: IndustrySlug;
  path: `/${string}`;
  shortName: string; // "detailers"
  navLabel: string; // footer link
  templates: { id: TemplateId; label: string }[];
  plan: IndustryPlan;
  features: string[];
  accent: IndustryAccent;
  // Has its own free-tools hub at {path}/tools (the menu's Tools link goes there).
  toolsPage?: boolean;
  // Has its own About page at {path}/about (the menu's About link goes there).
  aboutPage?: boolean;
};

export type IndustrySlug = "detailing" | "pet-grooming" | "photographers";

const TRIAL_DAYS = 14;

/* Lower than the paid plans of Setmore, Calendly, Acuity, Square
 * Appointments Plus, Booksy, MoeGo, Urable, HoneyBook and Dubsado. */
const MONTHLY_PRICE = 4.99;

export const INDUSTRIES: Record<IndustrySlug, Industry> = {
  detailing: {
    slug: "detailing",
    path: "/detailing",
    shortName: "detailers",
    navLabel: "Car detailing",
    templates: [{ id: "auto", label: "Car Detailing" }],
    plan: {
      name: "Detailer plan",
      monthlyPrice: MONTHLY_PRICE,
      trialDays: TRIAL_DAYS,
      stripePriceEnv: "STRIPE_PRICE_DETAILING_MONTHLY",
    },
    features: [
      "Your own booking page and link",
      "Packages with prices and durations",
      "Quote requests for paint correction, coatings, RVs and boats",
      "Weekly hours: clients only see open times",
      "Portfolio gallery and before-and-after slider",
      "Email confirmations, calendar invite and 24-hour reminder",
      "Review requests and your Google reviews on your page",
      "Your logo, service-area map and built-in SEO",
    ],
    accent: {
      text: "text-blue-700",
      textHover: "hover:text-blue-900",
      bg: "bg-blue-700",
      bgHover: "hover:bg-blue-800",
      soft: "bg-blue-50",
      softText: "text-blue-900",
      border: "border-blue-700",
      dark: "bg-blue-900",
      darkText: "text-blue-100",
    },
  },

  "pet-grooming": {
    slug: "pet-grooming",
    path: "/pet-grooming",
    shortName: "groomers",
    navLabel: "Pet grooming",
    toolsPage: true,
    aboutPage: true,
    templates: [{ id: "pet", label: "Pet Grooming" }],
    plan: {
      name: "Groomer plans",
      monthlyPrice: 4.99, // Basic; Pro is 12.99 (app/lib/petPlans.ts)
      trialDays: PET_TRIAL_DAYS,
      freeBookings: FREE_BOOKINGS,
      stripePriceEnv: "STRIPE_PRICE_PET_BASIC",
      tiered: true,
    },
    features: [
      "Your own grooming website and booking link",
      "Smart calendar: services, packages and no double-bookings",
      "Confirmations, reminders and rebook reminders",
      "Client and pet profiles with full visit history (Pro)",
      "Get paid your way: cash, card machine, e-Transfer or online",
      "Invoices, card payments and tips to your own account (Pro)",
      "A shop: products added to the visit (Pro)",
      "Route optimization to save fuel, for mobile groomers (Pro)",
      "Your day without signal: offline mode and morning email (Pro)",
      "Gallery, before-and-after slider and Google reviews",
      "Instagram posts made for you: sales, open spots, price list",
      "Your logo, colours and service area",
    ],
    accent: {
      text: "text-teal-700",
      textHover: "hover:text-teal-900",
      bg: "bg-teal-700",
      bgHover: "hover:bg-teal-800",
      soft: "bg-teal-50",
      softText: "text-teal-900",
      border: "border-teal-700",
      dark: "bg-teal-900",
      darkText: "text-teal-100",
    },
  },

  photographers: {
    slug: "photographers",
    path: "/photographers",
    shortName: "photographers",
    navLabel: "Photographers",
    templates: [{ id: "photo", label: "Photography" }],
    plan: {
      name: "Photographer plan",
      monthlyPrice: MONTHLY_PRICE,
      trialDays: TRIAL_DAYS,
      stripePriceEnv: "STRIPE_PRICE_PHOTOGRAPHERS_MONTHLY",
    },
    features: [
      "Your own booking page and link",
      "Portfolio gallery above your sessions",
      "Session menu with prices and lengths, including minis",
      "Quote requests for weddings and events",
      "Weekly shooting hours: clients only see open times",
      "Email confirmations, calendar invite and 24-hour reminder",
      "Review requests and your Google reviews on your page",
      "Built-in SEO and a map of where you shoot",
    ],
    accent: {
      text: "text-amber-700",
      textHover: "hover:text-amber-900",
      bg: "bg-amber-700",
      bgHover: "hover:bg-amber-800",
      soft: "bg-amber-50",
      softText: "text-amber-900",
      border: "border-amber-700",
      dark: "bg-amber-900",
      darkText: "text-amber-100",
    },
  },
};

export function getIndustry(slug: string | null | undefined): Industry | null {
  if (!slug) return null;
  return Object.prototype.hasOwnProperty.call(INDUSTRIES, slug)
    ? INDUSTRIES[slug as IndustrySlug]
    : null;
}

/* Which industry landing page a path belongs to (/detailing, /detailing/pricing). */
export function industryFromPath(pathname: string): Industry | null {
  return (
    Object.values(INDUSTRIES).find(
      (industry) =>
        pathname === industry.path || pathname.startsWith(`${industry.path}/`)
    ) ?? null
  );
}

export function setupHref(industry: Industry): string {
  return `/setup?industry=${industry.slug}`;
}

export function aboutHref(industry: Industry | null): string {
  return industry?.aboutPage ? `${industry.path}/about` : "/about";
}

export function toolsHref(industry: Industry | null): string {
  return industry?.toolsPage ? `${industry.path}/tools` : "/tools";
}

export function pricingHref(industry: Industry): string {
  return `${industry.path}/pricing`;
}

export function formatMonthly(plan: IndustryPlan): string {
  return `$${plan.monthlyPrice.toFixed(2)}`;
}

/* "First 100 grooms free" / "14 days free" */
export function freeOffer(plan: IndustryPlan): string {
  return plan.freeBookings ? `First ${plan.freeBookings} grooms free` : `${plan.trialDays} days free`;
}

/* "First 100 grooms free, then from $4.99/month" / "14 days free, then $4.99/month" */
export function planSummary(plan: IndustryPlan): string {
  return `${freeOffer(plan)}, then ${plan.tiered ? "from " : ""}${formatMonthly(plan)}/month`;
}
