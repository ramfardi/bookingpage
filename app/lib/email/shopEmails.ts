import type { CustomerConfig } from "@/app/lib/customerConfig";
import { ownerLanguage, ownerText } from "@/app/lib/i18n/owner";
import { linesTotal, type ShopLine } from "@/app/lib/shop";
import { currencySymbol } from "@/app/lib/servicePrice";
import { EmailBuilder, bold, businessContactLine, formatDate, formatTime, poweredBy, themeFor, type Rich } from "./template";
import { clientLanguage, pick } from "@/app/lib/i18n";
import { emails, type EmailText } from "@/app/lib/i18n/text/emails";

/*
 * Shop emails:
 * - shopConfirmEmail: client confirms adding items to their next groom
 * - shopAddedOwnerEmail: the groomer learns what to bring
 */

type Email = { subject: string; html: string; text: string };
const clean = (s: string) => s.replace(/[\r\n]+/g, " ").trim().slice(0, 150);

function itemRows(customer: CustomerConfig, items: ShopLine[], t: EmailText = emails.en): [string, string][] {
  const sym = currencySymbol(customer);
  const fmt = (n: number) => `${sym}${Number.isInteger(n) ? n : n.toFixed(2)}`;
  return [
    ...items.map((l) => [`${l.qty > 1 ? `${l.qty} × ` : ""}${l.name}`, fmt(l.total)] as [string, string]),
    [t.rowTotal, fmt(linesTotal(items))],
  ];
}

export function shopConfirmEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  date: string;
  time: string;
  service: string;
  items: ShopLine[];
  confirmUrl: string;
}): Email {
  const { customer } = info;
  const lang = clientLanguage(customer);
  const t = pick(emails, lang);
  const business = customer.businessName || t.YourGroomer;
  const date = formatDate(info.date, lang);
  const e = new EmailBuilder(themeFor(customer), t.shopPreheader(date));
  e.heading(t.shopHeading);
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(t.shopText(info.service, date, formatTime(info.time, lang), business)));
  e.details(itemRows(customer, info.items, t));
  e.button(t.shopYes, info.confirmUrl);
  e.small(t.shopIgnore);
  const branded = !customer.entitlements?.removeBranding;
  return {
    subject: clean(t.shopSubject(date, business)),
    ...e.build({ footer: [businessContactLine(customer), branded ? poweredBy(lang) : null].filter(Boolean) as Rich[], lang }),
  };
}

export function shopAddedOwnerEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  clientEmail: string;
  petName?: string | null;
  date: string;
  time: string;
  added: ShopLine[];
  all: ShopLine[];
}): Email {
  const { customer } = info;
  // In the groomer's language (app/lib/i18n/owner.ts).
  const lang = ownerLanguage(customer);
  const ot = (en: string, vars?: Record<string, string | number>) => ownerText(lang, en, vars);
  const who = info.clientName?.trim() || info.clientEmail;
  const date = formatDate(info.date, lang);
  const e = new EmailBuilder(themeFor(customer), ot("{who} added items to their {date} visit.", { who, date }));
  e.heading(ot("🛍 Bring to this visit"));
  e.paragraph(
    bold(
      info.petName
        ? ot("**{who}** ({pet}) added items from your shop to their visit on **{date} at {time}**.", { who, pet: info.petName, date, time: formatTime(info.time, lang) })
        : ot("**{who}** added items from your shop to their visit on **{date} at {time}**.", { who, date, time: formatTime(info.time, lang) })
    )
  );
  e.details(itemRows(customer, info.all, pick(emails, lang)));
  e.small(ot("They're on the appointment in Upcoming and Route, and they'll be on the invoice."));
  return {
    subject: clean(ot("Bring to {date}: {items} – {who}", { date, items: info.added.map((l) => l.name).join(", "), who })),
    ...e.build({ lang, footer: [ot("SimpleBookMe · Shop")] }),
  };
}
