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

/* English text -> its French and Spanish. */
export type OwnerDict = Record<string, { fr: string; es: string }>;

const DICT: OwnerDict = { ...SETUP_TEXT, ...SETUP_TEXT_2, ...WELCOME_EMAIL_TEXT };

export type TextVars = Record<string, string | number>;

/* The text in the owner's language (English if not translated yet), with {vars} filled in. */
export function ownerText(lang: OwnerLanguage, en: string, vars?: TextVars): string {
  const s = lang === "en" ? en : DICT[en]?.[lang] ?? en;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;
}

/* A translate function bound to one language: const t = ownerT("fr"); t("Next →"). */
export const ownerT = (lang: OwnerLanguage) => (en: string, vars?: TextVars) => ownerText(lang, en, vars);
export type OwnerT = ReturnType<typeof ownerT>;
