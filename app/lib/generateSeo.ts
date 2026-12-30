import type { CustomerConfig } from "./customerConfig";
import { clientLanguage } from "@/app/lib/i18n";
import { seo as seoText } from "@/app/lib/i18n/text/seo";
import { mobileEnabled } from "@/app/lib/mobileService";
import { petsGroomed } from "@/app/lib/petKinds";

/*
 * Search title, description and keywords for a customer's homepage
 * ({sub}.simplebookme.com). Worked out from the site every time the page
 * is shown (app/page.tsx), so improvements here reach every site without
 * the owner saving again. Also saved with the site by setup and the editor.
 *
 * - Pet sites use what people search for: "Dog Grooming in Vancouver, BC",
 *   or "Mobile Dog Grooming" when the groomer travels to clients, in the
 *   site's client language.
 * - Titles fit in ~60 characters without cutting a word: the province, then
 *   the business name, are dropped first when too long.
 * - The description always mentions the location: the owner's About text,
 *   led by "Dog Grooming in Vancouver, BC." when it doesn't name the city,
 *   cut at a word to 160 characters.
 */

const TITLE_MAX = 60;
const DESCRIPTION_MAX = 160;

/* Cut at a word boundary, with "…" when shortened. */
export function clipText(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1).replace(/[\s,;:.–-]+\S*$/, "");
  return `${cut || clean.slice(0, max - 1)}…`;
}

const categoryMap: Record<string, string> = {
  hairsalon: "Hair Salon",
  cleaning: "Cleaning Service",
  beauty: "Beauty Salon",
  fitness: "Personal Trainer",
  home: "Home Services",
  accounting: "Accounting Services",
  pet: "Dog Grooming",
  auto: "Automotive Services",
  photo: "Photography Services",
};

/* Service names from the price list, else the older services list. */
function serviceList(config: CustomerConfig): string[] {
  const names = [
    ...(config.pricing?.items ?? []).map((i) => i.label),
    ...(config.pricing?.rows ?? []).map((r) => r.name),
    ...(config.services ?? []),
  ]
    .map((n) => n?.trim())
    .filter((n): n is string => Boolean(n));
  return names.filter((n, i) => names.findIndex((m) => m.toLowerCase() === n.toLowerCase()) === i);
}

export function generateSeo(config: CustomerConfig) {
  const businessName = config.businessName?.trim() || "Business";
  const city = config.contact?.city?.trim() || "";
  const province = config.contact?.province?.trim() || "";
  const location = [city, province].filter(Boolean).join(", ");
  const services = serviceList(config);
  const serviceText = services.slice(0, 4).join(", ");

  const isPet = config.templateId === "pet";
  const lang = clientLanguage(config);
  const text = isPet ? seoText[lang] : null;
  // Cats only: "Cat Grooming" (app/lib/petKinds.ts).
  const cats = petsGroomed(config) === "cats";
  const category = text
    ? mobileEnabled(config)
      ? cats
        ? text.mobileCatCategory
        : text.mobileCategory
      : cats
        ? text.catCategory
        : text.category
    : categoryMap[config.templateId] || "Professional Services";
  const categoryIn = (where: string) => (text ? text.categoryIn(category, where) : `${category} in ${where}`);

  // Longest version that fits, without cutting words.
  const titles = [
    location && `${categoryIn(location)} | ${businessName}`,
    city && province && `${categoryIn(city)} | ${businessName}`,
    location && `${businessName} | ${categoryIn(city || province)}`,
    `${category} | ${businessName}`,
    location && categoryIn(city || province),
  ].filter((t): t is string => Boolean(t));
  const title = titles.find((t) => t.length <= TITLE_MAX) ?? clipText(titles[0], TITLE_MAX);

  // The owner's About text, led by the location when it doesn't mention it.
  const about = config.about?.description?.replace(/\s+/g, " ").trim() || "";
  const named = (where: string) => Boolean(where) && about.toLowerCase().includes(where.toLowerCase());
  const generated = text
    ? text.homeDescription(businessName, serviceText, location)
    : `${businessName} offers ${serviceText || category.toLowerCase()}${location ? ` in ${location}` : ""}. Book online today.`;
  const description = clipText(
    about ? (location && !named(city || province) ? `${categoryIn(location)}. ${about}` : about) : generated,
    DESCRIPTION_MAX
  );

  // Google ignores the keywords tag; kept for other search engines.
  const keywords = [
    businessName,
    category,
    city,
    province,
    ...services.slice(0, 10),
    ...(city ? services.slice(0, 5).map((s) => `${s} ${city}`) : []),
    city && `${category} ${city}`,
  ].filter((k): k is string => Boolean(k));

  return { title, description, keywords };
}
