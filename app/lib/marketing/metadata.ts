import type { Metadata } from "next";
import { absolute, localFeature, pageLanguages, siteAbout, siteFeature, siteHome, sitePricing, type MarketingSite } from "./index";

/* Metadata for the pages of a translated pet grooming site, with hreflang to every language. */

/* Share image in the site's language (landing.meta.ogImage). */
const ogImage = (site: MarketingSite) => site.landing.meta.ogImage || "/images/pet/og-pet-grooming.jpg";

function build(site: MarketingSite, path: string, title: string, description: string, languages: Record<string, string>, keywords?: string[], ogDescription?: string): Metadata {
  const url = absolute(path);
  const OG = ogImage(site);
  return {
    title,
    description,
    // Never the root layout's English keyword list.
    keywords: keywords ?? site.landing.meta.keywords,
    alternates: { canonical: url, languages },
    openGraph: {
      title,
      description: ogDescription ?? description,
      url,
      siteName: "SimpleBookMe",
      type: "website",
      locale: site.ogLocale,
      images: [{ url: absolute(OG), width: 1200, height: 630, alt: title.replace(" | SimpleBookMe", "") }],
    },
    twitter: { card: "summary_large_image", title, description: ogDescription ?? description, images: [absolute(OG)] },
    robots: { index: true, follow: true },
  };
}

export const localLandingMetadata = (site: MarketingSite) =>
  build(site, siteHome(site), site.landing.meta.title, site.landing.meta.description, pageLanguages("home"), site.landing.meta.keywords, site.landing.meta.ogDescription);

export const localPricingMetadata = (site: MarketingSite) =>
  build(site, sitePricing(site), site.ui.pricingTitle, site.ui.pricingDescription, pageLanguages("pricing"));

export const localAboutMetadata = (site: MarketingSite) =>
  build(site, siteAbout(site), site.about.title, site.about.description, pageLanguages("about"));

export function localFeatureMetadata(site: MarketingSite, slug: string): Metadata {
  const f = localFeature(site, slug);
  if (!f) return {};
  return build(site, siteFeature(site, f.slug), f.meta.title, f.meta.description, pageLanguages({ feature: f.key }));
}
