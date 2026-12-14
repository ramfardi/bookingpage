import type { Metadata } from "next";
import { INDUSTRIES, planSummary, type IndustrySlug } from "./industries";
import { INDUSTRY_LANDING_CONTENT } from "./industryLandingContent";

const BASE = "https://simplebookme.com";

export function industryLandingMetadata(slug: IndustrySlug): Metadata {
  const industry = INDUSTRIES[slug];
  const { meta } = INDUSTRY_LANDING_CONTENT[slug];
  const url = `${BASE}${industry.path}`;
  const description = `${meta.description} ${planSummary(industry.plan)}.`;

  return {
    title: meta.title,
    description,
    keywords: meta.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: meta.title,
      description: meta.ogDescription,
      url,
      siteName: "SimpleBookMe",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.ogDescription,
    },
    robots: { index: true, follow: true },
  };
}

export function industryPricingMetadata(slug: IndustrySlug): Metadata {
  const industry = INDUSTRIES[slug];
  const url = `${BASE}${industry.path}/pricing`;
  const who = industry.shortName;
  const title = `Pricing for ${who[0].toUpperCase()}${who.slice(1)} | SimpleBookMe`;
  const description = `SimpleBookMe for ${who}: ${planSummary(
    industry.plan
  )}. Booking page, reminders, reviews and more. No contract, no commission, cancel anytime.`;

  return {
    title,
    description,
    alternates: { canonical: url },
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
