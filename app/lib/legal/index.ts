import { en } from "./en";
import { fr } from "./fr";
import { es } from "./es";

/*
 * Terms, Privacy Policy and Responsible disclosure, in English, French
 * (Canada) and Spanish. Pages: app/terms, app/privacy, app/security and
 * their /fr and /es versions; footers link here (legalLinks).
 *
 * DRAFTS: written to describe how SimpleBookMe actually works (what we
 * store, who processes it, deletion after 7 days...). Have a lawyer review
 * them before relying on them, and update LEGAL_UPDATED when they change.
 */

export type LegalLang = "en" | "fr" | "es";
export type LegalKind = "terms" | "privacy" | "security";

export type LegalSection = { h: string; p?: string[]; list?: string[] };
export type LegalDoc = {
  title: string;
  description: string; // meta description
  intro: string[];
  sections: LegalSection[];
};

export const LEGAL_UPDATED = "2026-12-25";
export const CONTACT_EMAIL = "support@simplebookme.com";

export const LEGAL_PATHS: Record<LegalLang, Record<LegalKind, string>> = {
  en: { terms: "/terms", privacy: "/privacy", security: "/security" },
  fr: { terms: "/fr/conditions", privacy: "/fr/confidentialite", security: "/fr/securite" },
  es: { terms: "/es/terminos", privacy: "/es/privacidad", security: "/es/seguridad" },
};

export const LEGAL_LABELS: Record<LegalLang, Record<LegalKind | "updated" | "otherLangs", string>> = {
  en: { terms: "Terms of Service", privacy: "Privacy Policy", security: "Responsible disclosure", updated: "Last updated", otherLangs: "Also in" },
  fr: { terms: "Conditions d'utilisation", privacy: "Politique de confidentialité", security: "Divulgation responsable", updated: "Dernière mise à jour", otherLangs: "Aussi en" },
  es: { terms: "Términos de servicio", privacy: "Política de privacidad", security: "Divulgación responsable", updated: "Última actualización", otherLangs: "También en" },
};

export const LANG_NAMES: Record<LegalLang, string> = { en: "English", fr: "Français", es: "Español" };

export const LEGAL: Record<LegalLang, Record<LegalKind, LegalDoc>> = { en, fr, es };

/* Footer links for a language. */
export const legalLinks = (lang: LegalLang) =>
  (["terms", "privacy", "security"] as LegalKind[]).map((k) => ({ href: LEGAL_PATHS[lang][k], label: LEGAL_LABELS[lang][k] }));

/* The footer language for a path (/fr/... French, /es/... Spanish, else English). */
export const legalLangForPath = (pathname: string): LegalLang =>
  /^\/fr(\/|$)/.test(pathname) ? "fr" : /^\/es(\/|$)|^\/pet-grooming\/es(\/|$)/.test(pathname) ? "es" : "en";
