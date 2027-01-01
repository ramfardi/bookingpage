import type { Metadata } from "next";
import { INDUSTRIES, planSummary, type IndustrySlug } from "./industries";
import { INDUSTRY_LANDING_CONTENT } from "./industryLandingContent";
import { pageLanguages } from "./marketing";

const BASE = "https://simplebookme.com";

/*
 * Industries with translated versions (pet grooming only). hreflang goes to
 * the full translated sites (pageLanguages: /fr/toilettage, /es/estetica-canina,
 * /ar/pet-grooming). The Spanish Google Ads pages (/pet-grooming/es/...) are
 * noindex and not part of the hreflang set.
 */
const SPANISH: Partial<Record<IndustrySlug, { landing: string; pricing: string }>> = {
  "pet-grooming": { landing: "/pet-grooming/es/peluqueria-canina", pricing: "/pet-grooming/es/precios" },
};
/* Pet grooming also has full French (Quebec) and Spanish (Mexico) sites (app/lib/marketing). */
const languages = (url: string, es?: string, page?: "home" | "pricing") =>
  es ? { languages: { ...(page ? pageLanguages(page) : {}), en: url, "x-default": url } } : {};

export function industryLandingMetadata(slug: IndustrySlug): Metadata {
  const industry = INDUSTRIES[slug];
  const { meta } = INDUSTRY_LANDING_CONTENT[slug];
  const url = `${BASE}${industry.path}`;
  const description = `${meta.description}. ${planSummary(industry.plan)}.`.replace("..", ".");
  const images = meta.ogImage
    ? [{ url: `${BASE}${meta.ogImage}`, width: 1200, height: 630, alt: meta.title.replace(" | SimpleBookMe", "") }]
    : undefined;

  return {
    title: meta.title,
    description,
    keywords: meta.keywords,
    alternates: { canonical: url, ...languages(url, SPANISH[slug]?.landing, "home") },
    openGraph: {
      title: meta.title,
      description: meta.ogDescription,
      url,
      siteName: "SimpleBookMe",
      type: "website",
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.ogDescription,
      ...(images ? { images: images.map((i) => i.url) } : {}),
    },
    robots: { index: true, follow: true },
  };
}

export function industryPricingMetadata(slug: IndustrySlug): Metadata {
  const industry = INDUSTRIES[slug];
  const url = `${BASE}${industry.path}/pricing`;
  const who = industry.shortName;
  const title = `Pricing for ${who[0].toUpperCase()}${who.slice(1)} | SimpleBookMe`;
  const description =
    slug === "pet-grooming"
      ? `Dog grooming software: first 100 grooms free, no card. Then from $4.99/month. Online booking, reminders, pet profiles, payments, route planning, offline mode.`
      : `SimpleBookMe for ${who}: ${planSummary(
          industry.plan
        )}. Booking page, reminders, reviews and more. No contract, no commission, cancel anytime.`;

  return {
    title,
    description,
    alternates: { canonical: url, ...languages(url, SPANISH[slug]?.pricing, "pricing") },
    openGraph: {
      title,
      description,
      url,
      siteName: "SimpleBookMe",
      type: "website",
    },
    twitter: { card: "summary", title, description },
    robots: { index: true, follow: true },
  };
}
