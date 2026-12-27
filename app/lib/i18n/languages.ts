/*
 * Languages a pet grooming site can show its CLIENTS (the website, booking
 * page, client emails and pages). The editor and everything the groomer
 * reads stays in English. Pure, safe in the browser.
 *
 * To add a language:
 *   1. add its code to CLIENT_LANGUAGES and an entry to LANGUAGE_INFO below;
 *   2. add a block for it in every file in app/lib/i18n/text/ (TypeScript
 *      lists each place that's missing it);
 *   3. add its sample texts in app/lib/i18n/text/setupDefaults.ts.
 * English is the default and stays exactly as before: every English text
 * in app/lib/i18n/text/ is the original wording.
 */

export const CLIENT_LANGUAGES = ["en", "es", "pt", "de", "fr", "ar"] as const;
export type ClientLanguage = (typeof CLIENT_LANGUAGES)[number];

export const LANGUAGE_INFO: Record<
  ClientLanguage,
  { name: string; native: string; locale: string; ogLocale: string; flag: string; note: string; rtl?: boolean }
> = {
  en: { name: "English", native: "English", locale: "en-US", ogLocale: "en_US", flag: "🇺🇸", note: "" },
  es: { name: "Spanish", native: "Español", locale: "es", ogLocale: "es_ES", flag: "🇪🇸", note: "Spain, Mexico and Latin America" },
  pt: { name: "Portuguese", native: "Português", locale: "pt-BR", ogLocale: "pt_BR", flag: "🇧🇷", note: "Brazil and Portugal" },
  de: { name: "German", native: "Deutsch", locale: "de-DE", ogLocale: "de_DE", flag: "🇩🇪", note: "Germany, Austria and Switzerland" },
  fr: { name: "French", native: "Français", locale: "fr-FR", ogLocale: "fr_FR", flag: "🇫🇷", note: "France, Quebec and Belgium" },
  // Modern Standard Arabic, for every Arab country; Western digits (-u-nu-latn), as most Gulf businesses use.
  ar: { name: "Arabic", native: "العربية", locale: "ar-u-ca-gregory-nu-latn", ogLocale: "ar_AR", flag: "🌍", note: "UAE, Saudi Arabia, Qatar, Oman and the Arab world", rtl: true },
};

export const isClientLanguage = (v: unknown): v is ClientLanguage =>
  typeof v === "string" && (CLIENT_LANGUAGES as readonly string[]).includes(v);

/*
 * The language a site's clients see. Only pet grooming sites can choose one
 * (customer.clientLanguage); every other site, and every unset or unknown
 * value, is English.
 */
export function clientLanguage(customer?: { templateId?: string; clientLanguage?: unknown } | null): ClientLanguage {
  if (customer?.templateId !== "pet") return "en";
  return isClientLanguage(customer.clientLanguage) ? customer.clientLanguage : "en";
}

/* The Intl locale for dates and numbers ("en-US" for English, as before). */
export const intlLocale = (lang: ClientLanguage) => LANGUAGE_INFO[lang].locale;

/* "rtl" for right-to-left languages (Arabic), else "ltr": for <html dir> and client pages and emails. */
export const langDir = (lang: ClientLanguage): "rtl" | "ltr" => (LANGUAGE_INFO[lang].rtl ? "rtl" : "ltr");
