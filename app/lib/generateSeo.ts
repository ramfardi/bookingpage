import type { CustomerConfig } from "./customerConfig";
import { clientLanguage } from "@/app/lib/i18n";
import { seo as seoText } from "@/app/lib/i18n/text/seo";

export function generateSeo(
  config: CustomerConfig
) {
  const businessName =
    config.businessName || "Business";

  const categoryMap: Record<string, string> = {
    hairsalon: "Hair Salon",
    cleaning: "Cleaning Service",
    beauty: "Beauty Salon",
    fitness: "Personal Trainer",
    home: "Home Services",
    accounting: "Accounting Services",
    pet: "Pet Services",
    auto: "Automotive Services",
    photo: "Photography Services",
  };

  const category =
    categoryMap[config.templateId] ||
    "Professional Services";

  const city =
    config.contact?.city || "";

  const province =
    config.contact?.province || "";

  const location =
    [city, province]
      .filter(Boolean)
      .join(", ");

  const services =
    config.services
      ?.slice(0, 5)
      .join(", ") || "";

  // Pet grooming sites in another client language: title and description in it.
  const lang = clientLanguage(config);
  const local = lang === "en" ? null : seoText[lang];

  const title = local
    ? location
      ? `${local.categoryIn(local.category, location)} | ${businessName}`
      : `${local.category} | ${businessName}`
    : location
    ? `${category} in ${location} | ${businessName}`
    : `${category} | ${businessName}`;

  const description =
    config.about?.description?.trim()
      ? config.about.description
      : local
      ? local.homeDescription(businessName, services, location)
      : `${businessName} provides ${services} services ${
          location
            ? `in ${location}`
            : ""
        }. Book online today.`;

  const keywords = [
    businessName,
    local ? local.category : category,
    city,
    province,

    ...config.services,

    ...config.services.map(
      (s) => `${s} ${city}`
    ),

    `${category} ${city}`,
    `${category} ${province}`,
  ].filter(Boolean);

  return {
    title: title.substring(0, 60),
    description:
      description.substring(0, 160),
    keywords,
  };
}