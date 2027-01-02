/*
 * The language the GROOMER reads (setup, and later the editor and the
 * emails we send them). Separate from clientLanguage (what their clients
 * see): a groomer in Montreal may want French setup with English clients.
 *
 * Pet grooming only, and only English, French and Spanish for now. Pure,
 * safe in the browser.
 *
 * How texts are translated: every owner-facing text is written in English
 * in the code and wrapped, t("Basic information"). The English text is
 * the key into the dictionaries in app/lib/i18n/owner/; a text that isn't
 * translated yet simply shows in English. Variables: t("{n} grooms", { n }).
 * Bold in a sentence: **like this** (see rich() in components/OwnerLanguage.tsx
 * and bold() in app/lib/email/template.ts).
 */

import { SETUP_TEXT } from "./owner/setupText";
import { SETUP_TEXT_2 } from "./owner/setupText2";
import { WELCOME_EMAIL_TEXT } from "./owner/welcomeEmailText";
import { EDITOR_TEXT } from "./owner/editorText";
import { PANELS_TEXT } from "./owner/panelsText";
import { OWNER_EMAILS_TEXT } from "./owner/ownerEmailsText";
import { SETTINGS_TEXT } from "./owner/settingsText";
import { CLIENTS_TEXT } from "./owner/clientsText";
import { ROUTE_MARKETING_TEXT } from "./owner/routeMarketingText";
import { OWNER_EMAILS_TEXT_2 } from "./owner/ownerEmailsText2";
import { TOOLS_TODAY_TEXT } from "./owner/toolsTodayText";
import { ACCOUNTING_TEXT } from "./owner/accountingText";

export const OWNER_LANGUAGES = ["en", "fr", "es"] as const;
export type OwnerLanguage = (typeof OWNER_LANGUAGES)[number];

export const isOwnerLanguage = (v: unknown): v is OwnerLanguage =>
  typeof v === "string" && (OWNER_LANGUAGES as readonly string[]).includes(v);

/* Name of each language in itself, for the switch. */
export const OWNER_LANGUAGE_NAMES: Record<OwnerLanguage, string> = { en: "English", fr: "Français", es: "Español" };

/* The language a site's owner reads. Only pet grooming sites; anything else is English. */
export function ownerLanguage(customer?: { templateId?: string; ownerLanguage?: unknown } | null): OwnerLanguage {
  if (customer?.templateId !== "pet") return "en";
  return isOwnerLanguage(customer.ownerLanguage) ? customer.ownerLanguage : "en";
}

/* Dates for the groomer: "Tuesday, March 3" / "mardi 3 mars" / "martes, 3 de marzo". */
export const ownerLocale = (lang: OwnerLanguage) => (lang === "fr" ? "fr-CA" : lang === "es" ? "es-MX" : "en-US");

/* "14:30" -> "2:30 PM" (en), "14 h 30" (fr), "2:30 p. m." (es). short: "2:30p" / "14h30" / "2:30p" for tight spots. */
export function ownerTime(time: string, lang: OwnerLanguage, short = false): string {
  const h = Number(time.slice(0, 2));
  const m = time.slice(3, 5);
  if (!Number.isFinite(h) || time.length < 5) return time;
  if (lang === "fr") return short ? `${h}h${m === "00" ? "" : m}` : `${h} h ${m}`;
  const h12 = ((h + 11) % 12) + 1;
  if (short) return `${h12}${m === "00" ? "" : `:${m}`}${h >= 12 ? "p" : "a"}`;
  return lang === "es" ? `${h12}:${m} ${h >= 12 ? "p. m." : "a. m."}` : `${h12}:${m} ${h >= 12 ? "PM" : "AM"}`;
}

/* Calendar hour labels: "2 PM" / "14 h" / "2 p. m.". */
export function ownerHour(h: number, lang: OwnerLanguage): string {
  if (lang === "fr") return `${h % 24} h`;
  const h12 = ((h + 11) % 12) + 1;
  return lang === "es" ? `${h12} ${h % 24 >= 12 ? "p. m." : "a. m."}` : `${h12} ${h % 24 >= 12 ? "PM" : "AM"}`;
}

/* "2 years" / "2 ans" / "2 años": how long someone has been a client. */
export function ownerClientFor(firstVisit: string, lang: OwnerLanguage): string {
  const days = Math.floor((Date.now() - new Date(firstVisit).getTime()) / 86_400_000);
  const t = (en: string, n?: number) => ownerText(lang, en, n === undefined ? undefined : { n });
  if (days >= 730) return t("{n} years", Math.floor(days / 365));
  if (days >= 365) return t("1 year");
  if (days >= 60) return t("{n} months", Math.floor(days / 30));
  if (days >= 14) return t("{n} weeks", Math.floor(days / 7));
  return days <= 1 ? t("1 day") : t("{n} days", days);
}

/* "Mar 2025" / "mars 2025" / "mar 2025". */
export function ownerMonthYear(iso: string | null, lang: OwnerLanguage): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(ownerLocale(lang), { month: "short", year: "numeric", timeZone: "UTC" });
}

/* English text -> its French and Spanish. */
export type OwnerDict = Record<string, { fr: string; es: string }>;

const DICT: OwnerDict = { ...ACCOUNTING_TEXT, ...SETUP_TEXT, ...SETUP_TEXT_2, ...WELCOME_EMAIL_TEXT, ...EDITOR_TEXT, ...PANELS_TEXT, ...OWNER_EMAILS_TEXT, ...SETTINGS_TEXT, ...CLIENTS_TEXT, ...ROUTE_MARKETING_TEXT, ...OWNER_EMAILS_TEXT_2, ...TOOLS_TODAY_TEXT };

export type TextVars = Record<string, string | number>;

/* The text in the owner's language (English if not translated yet), with {vars} filled in. */
export function ownerText(lang: OwnerLanguage, en: string, vars?: TextVars): string {
  const s = lang === "en" ? en : DICT[en]?.[lang] ?? en;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;
}

/* A translate function bound to one language: const t = ownerT("fr"); t("Next →"). */
export const ownerT = (lang: OwnerLanguage) => (en: string, vars?: TextVars) => ownerText(lang, en, vars);
export type OwnerT = ReturnType<typeof ownerT>;
