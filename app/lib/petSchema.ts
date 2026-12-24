import { FREE_BOOKINGS, PET_PLANS, proPlusOffered, type PetPlanKey } from "./petPlans";
import { PET_FEATURE_PAGES, featureHref } from "./petFeaturePages";

/*
 * Structured data (JSON-LD) for the pet grooming pages, so Google can
 * show them as software with prices and as part of the site's
 * breadcrumb trail. Rendered with components/JsonLd.tsx.
 */

const BASE = "https://simplebookme.com";

/* /pet-grooming: SimpleBookMe as dog grooming software, with its monthly plans. */
export function petSoftwareSchema() {
  const keys: PetPlanKey[] = proPlusOffered() ? ["basic", "pro", "proplus"] : ["basic", "pro"];
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${BASE}/pet-grooming#software`,
    name: "SimpleBookMe for Dog Groomers",
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Dog grooming software",
    operatingSystem: "Web, iOS, Android (browser)",
    url: `${BASE}/pet-grooming`,
    image: `${BASE}/images/pet/og-pet-grooming.jpg`,
    description:
      "Dog grooming software for mobile and home-based groomers: online booking, rebook reminders, client and pet profiles, payments, invoices, a shop, route optimization to save fuel, and an offline mode that keeps the day on the groomer's phone without signal.",
    featureList: PET_FEATURE_PAGES.map((f) => f.title),
    offers: keys.map((key) => {
      const plan = PET_PLANS[key];
      return {
        "@type": "Offer",
        name: `${plan.name} plan`,
        price: plan.monthlyPrice.toFixed(2),
        priceCurrency: "USD",
        url: `${BASE}/pet-grooming/pricing`,
        description: `First ${FREE_BOOKINGS} grooms free, then ${plan.monthlyPrice.toFixed(2)} USD per month. ${plan.tagline}`,
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: plan.monthlyPrice.toFixed(2),
          priceCurrency: "USD",
          billingDuration: "P1M",
          unitText: "MONTH",
        },
      };
    }),
    publisher: { "@id": `${BASE}/#organization` },
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${BASE}${item.path}`,
    })),
  };
}

export const petBreadcrumb = () =>
  breadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Dog grooming software", path: "/pet-grooming" },
  ]);

export const featureBreadcrumb = (slug: string, title: string) =>
  breadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Dog grooming software", path: "/pet-grooming" },
    { name: title, path: featureHref(slug) },
  ]);
