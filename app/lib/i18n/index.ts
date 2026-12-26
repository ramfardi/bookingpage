import { clientLanguage, intlLocale, type ClientLanguage } from "./languages";

/*
 * Client-language text for pet grooming sites.
 *
 * Each file in ./text/ holds one area (homepage, booking, emails...) with
 * the same keys in every language: Record<ClientLanguage, T>, so a missing
 * translation is a TypeScript error. Components import only the areas they
 * use and pick the site's language:
 *
 *   import { home } from "@/app/lib/i18n/text/home";
 *   const tx = pick(home, customer);   // English unless the site chose another
 *
 * English texts are the original wording, so English sites don't change.
 */

export * from "./languages";

type CustomerLike = { templateId?: string; clientLanguage?: unknown } | null | undefined;

export function pick<T>(area: Record<ClientLanguage, T>, customerOrLang: CustomerLike | ClientLanguage): T {
  const lang = typeof customerOrLang === "string" ? customerOrLang : clientLanguage(customerOrLang);
  return area[lang] ?? area.en;
}

/* "9 AM" / "5:30 PM" in English (as before); "9:30 ص" in Arabic; "9:00" / "17:30" elsewhere. */
export function clockText(minutes: number, lang: ClientLanguage): string {
  const h24 = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  if (lang === "en") {
    const h = h24 % 12 || 12;
    return `${h}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h24 < 12 ? "AM" : "PM"}`;
  }
  if (lang === "ar") return `${h24 % 12 || 12}:${String(m).padStart(2, "0")} ${h24 < 12 ? "ص" : "م"}`;
  return `${h24}:${String(m).padStart(2, "0")}`;
}

/* "14:30" (24 h, from "14:30") in the site's style: "2:30 PM" in English. */
export function timeText(hhmm: string, lang: ClientLanguage): string {
  const [h, m] = String(hhmm).slice(0, 5).split(":").map(Number);
  if (!Number.isFinite(h)) return hhmm;
  return clockText(h * 60 + (Number.isFinite(m) ? m : 0), lang);
}

const EN_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/* Short weekday, 0 = Monday: "Tue" in English (as before), "mar." / "Di." ... elsewhere. */
export function weekdayShort(mondayIndex: number, lang: ClientLanguage): string {
  if (lang === "en") return EN_DAYS[mondayIndex] ?? "";
  // 2024-01-01 was a Monday.
  const d = new Date(Date.UTC(2024, 0, 1 + mondayIndex, 12));
  return d.toLocaleDateString(intlLocale(lang), { weekday: "short", timeZone: "UTC" });
}

/* Long weekday, 0 = Monday. */
export function weekdayLong(mondayIndex: number, lang: ClientLanguage): string {
  const d = new Date(Date.UTC(2024, 0, 1 + mondayIndex, 12));
  return d.toLocaleDateString(intlLocale(lang), { weekday: "long", timeZone: "UTC" });
}

/* A "YYYY-MM-DD" date as "Tuesday, January 14, 2025" (English) or the local equivalent. */
export function dateLong(ymd: string, lang: ClientLanguage, withYear = true): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString(intlLocale(lang), {
    weekday: "long",
    month: "long",
    day: "numeric",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
}
