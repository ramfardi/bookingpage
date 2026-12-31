import type { CustomerConfig } from "@/app/lib/customerConfig";
import { ownerLanguage, ownerText } from "@/app/lib/i18n/owner";
import { clientLanguage, intlLocale, pick, type ClientLanguage } from "@/app/lib/i18n";
import { emails } from "@/app/lib/i18n/text/emails";
import {
  EmailBuilder,
  POWERED_BY,
  poweredBy,
  bold,
  businessContactLine,
  formatDate,
  formatTime,
  isPetSite,
  join,
  link,
  themeFor,
  type Rich,
} from "./template";

/*
 * "Optimize my route" emails:
 * - routeProposalEmail: asks a client to accept a new time (or keep theirs)
 * - routeMovedClientEmail: the new time is confirmed
 * - routeKeptClientEmail: they said yes, but their original time stays
 * - routeOwnerUpdateEmail: short update for the groomer as answers come in
 */

type Email = { subject: string; html: string; text: string };

const clean = (s: string) => s.replace(/[\r\n]+/g, " ").trim().slice(0, 150);

const shortDay = (date: string, lang: ClientLanguage = "en") => {
  const d = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString(intlLocale(lang), { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
};

/* A client email's language and wording (English for groomers and non-pet sites). */
const clientText = (customer: CustomerConfig) => {
  const lang = clientLanguage(customer);
  return { lang, t: pick(emails, lang) };
};

function contact(customer: CustomerConfig, or = " or "): Rich | null {
  const email = customer.contact?.email?.trim();
  const phone = customer.contact?.phone?.trim();
  const parts: Rich[] = [];
  if (phone) parts.push(link(phone, `tel:${phone.replace(/[^\d+]/g, "")}`));
  if (email) parts.push(link(email, `mailto:${email}`));
  if (!parts.length) return null;
  return parts.length === 2 ? join(parts[0], or, parts[1]) : parts[0];
}

function footer(customer: CustomerConfig, reason: string): Rich[] {
  const branded = !customer.entitlements?.removeBranding;
  return [businessContactLine(customer), reason, branded ? poweredBy(clientLanguage(customer)) : null].filter(Boolean) as Rich[];
}

const whose = (customer: CustomerConfig, pet?: string | null) =>
  isPetSite(customer) && pet?.trim() ? `${pet.trim()}'s` : "your";

export function routeProposalEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  petName?: string | null;
  service: string;
  date: string;
  oldTime: string;
  newTime: string;
  deadline: { date: string; time: string };
  acceptUrl: string;
  keepUrl: string;
}): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.YourGroomer;
  const pet = info.petName?.trim();
  const newT = formatTime(info.newTime, lang);
  const oldT = formatTime(info.oldTime, lang);
  const day = shortDay(info.date, lang);
  const petName = isPetSite(customer) ? pet ?? "" : "";

  const e = new EmailBuilder(themeFor(customer), t.routePreheader(newT, oldT, day));
  e.heading(t.routeHeading);
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(
    bold(
      isPetSite(customer)
        ? t.routeText(formatDate(info.date, lang), newT, petName, info.service, oldT)
        : `We're planning our route for **${formatDate(info.date)}** so we spend less time on the road and more time with our clients. Would **${newT}** work for ${whose(customer, pet)} ${info.service} instead of **${oldT}**?`
    )
  );
  e.details([
    [t.rowPet, isPetSite(customer) ? pet : undefined],
    [t.rowService, info.service],
    [t.rowDate, formatDate(info.date, lang)],
    [t.rowCurrentTime, oldT],
    [t.rowSuggestedTime, newT],
  ]);
  e.buttons([
    { label: t.routeYes(newT), href: info.acceptUrl },
    { label: t.routeKeep(oldT), href: info.keepUrl },
  ]);
  e.callout(t.routeNoChange(t.at(formatDate(info.deadline.date, lang), formatTime(info.deadline.time, lang)), oldT), "info", t.noPressure);
  const c = contact(customer, t.or);
  if (c) e.small(join(t.questionsReach, c, t.orReplyShort));

  return {
    subject: clean(t.routeSubject(day, newT, business)),
    ...e.build({ footer: footer(customer, t.footHave(business)), lang }),
  };
}

export function routeMovedClientEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  petName?: string | null;
  service: string;
  date: string;
  oldTime: string;
  newTime: string;
}): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.YourGroomer;
  const newT = formatTime(info.newTime, lang);
  const day = shortDay(info.date, lang);
  const petName = isPetSite(customer) ? info.petName?.trim() ?? "" : "";
  const e = new EmailBuilder(themeFor(customer), t.movedPreheader(newT, day));
  e.heading(t.movedHeading);
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(t.movedText(petName, info.service, newT, formatDate(info.date, lang))));
  e.details([
    [t.rowPet, isPetSite(customer) ? info.petName : undefined],
    [t.rowService, info.service],
    [t.rowDate, formatDate(info.date, lang)],
    [t.rowNewTime, newT],
    [t.rowWas, formatTime(info.oldTime, lang)],
  ]);
  e.callout(t.movedUpdated, "success", t.allSet);
  const c = contact(customer, t.or);
  if (c) e.small(join(t.needChangeReach, c, "."));
  return {
    subject: clean(t.movedSubject(day, newT, business)),
    ...e.build({ footer: footer(customer, t.footHave(business)), lang }),
  };
}

export function routeKeptClientEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  petName?: string | null;
  service: string;
  date: string;
  oldTime: string;
  why: "failed" | "cancelled";
}): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.YourGroomer;
  const oldT = formatTime(info.oldTime, lang);
  const day = shortDay(info.date, lang);
  const petName = isPetSite(customer) ? info.petName?.trim() ?? "" : "";
  const date = formatDate(info.date, lang);
  const e = new EmailBuilder(themeFor(customer), t.keptPreheader(oldT, day));
  e.heading(t.keptHeading(oldT));
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(info.why === "cancelled" ? t.keptCancelled(petName, info.service, oldT, date) : t.keptFailed(petName, info.service, oldT, date)));
  e.paragraph(t.keptNothing);
  const c = contact(customer, t.or);
  if (c) e.small(join(t.questionsReach, c, "."));
  return {
    subject: clean(t.keptSubject(oldT, day, business)),
    ...e.build({ footer: footer(customer, t.footHave(business)), lang }),
  };
}

export type RouteOwnerLine = {
  kind: "moved" | "declined" | "expired" | "failed";
  p: { id: string; clientName: string | null; petName: string | null; oldTime: string; newTime: string };
};

export function routeOwnerUpdateEmail(info: {
  customer: CustomerConfig;
  date: string;
  lines: RouteOwnerLine[];
  answered: number;
  total: number;
}): Email {
  const { customer } = info;
  // In the groomer's language (app/lib/i18n/owner.ts).
  const lang = ownerLanguage(customer);
  const ot = (en: string, vars?: Record<string, string | number>) => ownerText(lang, en, vars);
  const tm = (time: string) => formatTime(time, lang);
  const day = shortDay(info.date, lang);
  const who = (p: RouteOwnerLine["p"]) => [p.petName, p.clientName].filter(Boolean).join(" · ") || ot("A client");
  const LABEL = { moved: ot("Moved"), declined: ot("Kept their time"), expired: ot("No answer"), failed: ot("Couldn't move") };
  const text = (l: RouteOwnerLine) =>
    l.kind === "moved"
      ? ot("{who}: now {new} (was {old})", { who: who(l.p), new: tm(l.p.newTime), old: tm(l.p.oldTime) })
      : l.kind === "failed"
      ? ot("{who}: said yes, but {new} wasn't free. Stays at {old}", { who: who(l.p), new: tm(l.p.newTime), old: tm(l.p.oldTime) })
      : ot("{who}: stays at {old}", { who: who(l.p), old: tm(l.p.oldTime) });

  const moved = info.lines.filter((l) => l.kind === "moved");
  const e = new EmailBuilder(themeFor(customer), ot("{answered} of {total} clients have answered.", { answered: info.answered, total: info.total }));
  e.heading(ot("Route update for {date}", { date: day }));
  e.paragraph(ot("{answered} of {total} clients have answered your new times.", { answered: info.answered, total: info.total }));
  e.details(info.lines.map((l) => [LABEL[l.kind], text(l)] as [string, string]));
  if (moved.length) {
    e.callout(
      ot("Moved appointments are updated in Upcoming and Route, with their reminders and texts. Open the attached calendar file to update your own calendar. Travel fees stay as booked."),
      "success",
      ot("Already done for you")
    );
  }
  e.small(ot("See every answer in Edit website → Route → Optimize my route."));
  return {
    subject: clean(
      moved.length === 1 && info.lines.length === 1
        ? ot("{who} moved to {time} on {date}", { who: who(moved[0].p), time: tm(moved[0].p.newTime), date: day })
        : ot("Route update for {date}: {answered} of {total} answered", { date: day, answered: info.answered, total: info.total })
    ),
    ...e.build({ lang, footer: [ot("SimpleBookMe · Optimize my route")] }),
  };
}

