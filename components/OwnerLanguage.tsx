"use client";

import { Fragment, createContext, useContext, type ReactNode } from "react";

import { ownerText, type OwnerLanguage, type TextVars } from "@/app/lib/i18n/owner";

/*
 * The groomer's language for shared components (setup and editor panels).
 * Setup wraps its page in <OwnerLanguageProvider lang="fr">; anywhere
 * without a provider is English, exactly as before.
 *
 *   const t = useT();
 *   <h3>{t("Rebook reminders")}</h3>
 *   <p>{rich(t("Mark deposits as paid in **Clients**."))}</p>
 */

const OwnerLanguageContext = createContext<OwnerLanguage>("en");

export function OwnerLanguageProvider({ lang, children }: { lang: OwnerLanguage; children: ReactNode }) {
  return <OwnerLanguageContext.Provider value={lang}>{children}</OwnerLanguageContext.Provider>;
}

export const useOwnerLanguage = () => useContext(OwnerLanguageContext);

export function useT() {
  const lang = useContext(OwnerLanguageContext);
  return (en: string, vars?: TextVars) => ownerText(lang, en, vars);
}

/* "Tap **Save**" -> Tap <strong>Save</strong>. */
export function rich(text: string): ReactNode {
  const parts = text.split("**");
  if (parts.length < 3) return text;
  return parts.map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : <Fragment key={i}>{p}</Fragment>));
}
