import { DATA_FEATURES, PET_FEATURES, PET_PLANS, TEAM_FEATURES, type PetFeature, type PetPlanKey } from "@/app/lib/petPlans";
import { staffOffered } from "@/app/lib/staff";
import { esMX } from "./esMX";
import { ar } from "./ar";
import { frCA } from "./frCA";
import type { LocalFeaturePage, MarketingSite, MarketingSiteId } from "./types";

export type { MarketingSite, MarketingSiteId, LocalFeaturePage } from "./types";

/*
 * Translated pet grooming marketing sites (app/lib/marketing/types.ts).
 * English stays at /pet-grooming; each market has its own base path.
 */

export const MARKETING_SITES: Record<MarketingSiteId, MarketingSite> = { "fr-CA": frCA, "es-MX": esMX, ar };

const BASE_URL = "https://simplebookme.com";

/* The translated site a path belongs to ("/fr/toilettage/tarifs" -> fr-CA), or null. */
export function marketingSiteFromPath(pathname: string): MarketingSite | null {
  return Object.values(MARKETING_SITES).find((s) => pathname === s.base || pathname.startsWith(`${s.base}/`)) ?? null;
}

export const siteHome = (s: MarketingSite) => s.base;
export const sitePricing = (s: MarketingSite) => `${s.base}/${s.seg.pricing}`;
export const siteAbout = (s: MarketingSite) => `${s.base}/${s.seg.about}`;
export const siteFeature = (s: MarketingSite, slug: string) => `${s.base}/${s.seg.features}/${slug}`;
/* Setup with the clients' language picked (app/setup/SetupClient.tsx reads ?lang=). */
export const siteSetup = (s: MarketingSite) => `/setup?industry=pet-grooming&lang=${s.clientLang}`;

export const localFeature = (s: MarketingSite, slug: string): LocalFeaturePage | null => s.features.find((f) => f.slug === slug) ?? null;

/* Features in the site's language (English where a translation is missing). Pro Plus only where offered. */
const translate = (s: MarketingSite, list: PetFeature[]): PetFeature[] =>
  list.filter((f) => f.plan !== "proplus" || s.proPlus).map((f) => {
    const t = s.petFeatures[f.title];
    return t ? { ...f, title: t.title, text: t.text } : f;
  });

export const localPetFeatures = (s: MarketingSite): PetFeature[] => translate(s, PET_FEATURES);

/* The landing page's feature list: the plan features, Staff & team (when offered) and "Your data is yours". */
export const localLandingFeatures = (s: MarketingSite): PetFeature[] =>
  translate(s, [...PET_FEATURES, ...(staffOffered() ? TEAM_FEATURES : []), ...DATA_FEATURES]);

export const localPlanKeys = (s: MarketingSite): PetPlanKey[] => (s.proPlus ? ["basic", "pro", "proplus"] : ["basic", "pro"]);
export const planPrice = (key: PetPlanKey) => `$${PET_PLANS[key].monthlyPrice.toFixed(2)}`;

/*
 * hreflang for one page in every language. page: "home" | "pricing" |
 * "about" | a feature's English slug.
 */
export function pageLanguages(page: "home" | "pricing" | "about" | { feature: string }): Record<string, string> {
  const en =
    page === "home"
      ? "/pet-grooming"
      : page === "pricing"
        ? "/pet-grooming/pricing"
        : page === "about"
          ? "/pet-grooming/about"
          : `/pet-grooming/features/${page.feature}`;
  const out: Record<string, string> = { en: `${BASE_URL}${en}`, "x-default": `${BASE_URL}${en}` };
  for (const s of Object.values(MARKETING_SITES)) {
    const path =
      page === "home"
        ? siteHome(s)
        : page === "pricing"
          ? sitePricing(s)
          : page === "about"
            ? siteAbout(s)
            : (() => {
                const f = s.features.find((x) => x.key === page.feature);
                return f ? siteFeature(s, f.slug) : null;
              })();
    if (path) {
      // Regional code plus the plain language ("fr-CA" and "fr", "es-MX" and
      // "es"), so French speakers outside Quebec and Spanish speakers in all
      // of Latin America get the translated page, not the English one.
      out[s.id] = `${BASE_URL}${path}`;
      out[s.htmlLang] = `${BASE_URL}${path}`;
    }
  }
  return out;
}

export const absolute = (path: string) => `${BASE_URL}${path}`;
