import type { Metadata } from "next";
import { INDUSTRIES, planSummary, type IndustrySlug } from "./industries";
import { INDUSTRY_LANDING_CONTENT } from "./industryLandingContent";

const BASE = "https://simplebookme.com";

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
    alternates: { canonical: url },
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
      ? `Dog grooming software from $4.99/month, 14 days free. Online booking, reminders, client and pet profiles, payments and invoices, a shop, route optimization and an offline mode for mobile groomers. No commission.`
      : `SimpleBookMe for ${who}: ${planSummary(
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
