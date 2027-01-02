import type { IndustryLandingContent } from "@/app/lib/industryLandingContent";
import type { PetFeaturePage } from "@/app/lib/petFeaturePages";
import type { FeatureGroupKey } from "@/app/lib/petPlans";
import type { ClientLanguage } from "@/app/lib/i18n";
import type { LegalLang } from "@/app/lib/legal";

/*
 * A translated copy of the pet grooming marketing site (/pet-grooming):
 * landing page, feature pages, pricing and About, for one market.
 * Files: app/lib/marketing/frCA.ts, esMX.ts, ar.ts. Pages: app/fr/toilettage/...,
 * app/es/estetica-canina/..., app/ar/pet-grooming/.... The free tools stay English (linked).
 *
 * To add a market: copy one of the files, translate it, add it to
 * MARKETING_SITES (index.ts) and add its four page routes.
 */

export type MarketingSiteId = "fr-CA" | "es-MX" | "ar";

/* A feature page: `slug` is the local URL slug, `key` the English one (screenshots, hreflang). */
export type LocalFeaturePage = PetFeaturePage & { key: string };

export type MarketingSite = {
  id: MarketingSiteId;
  htmlLang: "fr" | "es" | "ar";
  dir?: "rtl"; // right-to-left pages (Arabic)
  legalLang: LegalLang; // language of the Terms / Privacy links in the footer
  /* An approximate local price next to the USD plan price ("≈ 48 درهم"), or none. */
  localApprox?: (usd: number) => string;
  ogLocale: string; // "fr_CA"
  clientLang: ClientLanguage; // what "Create your site" pre-selects in setup
  base: string; // "/fr/toilettage"
  seg: { features: string; pricing: string; about: string }; // URL segments under base
  proPlus: boolean; // show Pro Plus (Canada only)
  englishLabel: string; // "English" link in the menu

  ui: {
    // Menu / footer
    navFeatures: string;
    navPricing: string;
    navAbout: string;
    navTools: string;
    getStarted: string;
    footerProduct: string;
    footerFeatures: string;
    footerCompany: string;
    support: string;
    rights: string; // "All rights reserved."
    groupToggle: { show: string; hide: string }; // "Show the features in" (screen readers)
    // Shared
    createPage: string; // "Create your free booking page"
    startFree: string; // "Start free: 100 grooms on us"
    createNote: string; // under every create button
    freeBadge: string; // "🎉 First 100 grooms free · no card, no login"
    seeFeatures: string;
    perMonth: string; // "/ month"
    currency: string; // "USD or CAD, plus applicable tax"
    pro: string;
    basic: string;
    // Landing
    costQ: string;
    costA: string;
    seePricingBefore: string; // "See"
    seePricingLink: string; // "pricing"
    seePricingAfter: string; // "for what's included."
    subject: string;
    estimatedPrice: string;
    // Feature cards
    cardsEyebrow: string;
    cardsH2: string;
    cardsIntro: string;
    learnMore: string;
    // "For salon groomers" row (shown when the site has salon feature pages)
    salonEyebrow?: string;
    salonH2?: string;
    salonIntro?: string;
    salonAlso?: string;
    mobileEyebrow: string;
    mobileH2: string;
    mobileIntro: string;
    mobileAlso: string; // before the travel fee calculator link
    mobileCalc: string;
    toolsBefore: string;
    toolsLink: string;
    toolsAfter: string;
    // Feature columns (all features)
    colsEyebrow: string;
    colsH2: string;
    colsIntro: (pro: string, basic: string) => string;
    colsTap: string;
    colMobileTitle: string;
    colMobileIntro: string;
    colAllTitle: string;
    colAllIntro: string;
    compare: string;
    // Feature page
    backToSoftware: string;
    step: (n: number) => string;
    included: string;
    includedIntro: string;
    compareBasicPro: string;
    moreFeatures: string;
    tryH2: string;
    tryText: string;
    // Pricing
    pricingTitle: string;
    pricingDescription: string;
    pricingH1: string;
    pricingIntro: string;
    mostPopular: string;
    startFreeButton: string;
    proPlusButton: string;
    everythingInBasic: string;
    everythingInPro: string;
    forMobile: string;
    tapHint: string;
    proFreeNote: string;
    proPlusCanada: string;
    proPlusNote: string;
    proPlusTexts: string;
    pricingFooter: string;
    howItWorks: string;
    faqH2: string;
    planTaglines: { basic: string; pro: string; proplus: string };
    /* The Team add-on box on the Pro and Pro Plus cards (NEXT_PUBLIC_STAFF on). */
    teamBox: { title: string; items: string[]; plusTexts: string; note: string };
  };

  landing: IndustryLandingContent;
  features: LocalFeaturePage[];
  /* PET_FEATURES, TEAM_FEATURES and DATA_FEATURES (app/lib/petPlans.ts) by their English title. */
  petFeatures: Record<string, { title: string; text: string }>;
  groups: Partial<Record<FeatureGroupKey, { label: string; blurb: string }>>;
  pricingFaq: { q: string; a: string }[];

  about: {
    title: string;
    description: string;
    eyebrow: string;
    h1: string;
    intro: string;
    intro2: string;
    seeFeatures: string;
    photoAlt: string;
    tagTitle: string;
    tagText: string;
    whyH2: string;
    why: string[];
    valuesEyebrow: string;
    valuesH2: string;
    values: { icon: string; title: string; text: string }[];
    facts: { value: string; label: string }[];
    whoH2: string;
    who: string;
    contactBefore: string;
    contactAfter: string;
    ctaH2: string;
    seePricing: string;
  };
};
