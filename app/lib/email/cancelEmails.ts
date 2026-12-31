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
 * Cancellation emails:
 * - appointmentCancelledEmail: to the client, when an appointment is cancelled
 * - cancelRequestToOwnerEmail: to the groomer, when a client asks to cancel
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

export function appointmentCancelledEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  petName?: string | null;
  service: string;
  date: string;
  time: string;
  byClient: boolean; // the client asked for it
  message?: string | null; // a note from the groomer
  bookUrl?: string | null;
}): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.YourGroomer;
  const pet = isPetSite(customer) ? info.petName?.trim() ?? "" : "";
  const when = t.at(formatDate(info.date, lang), formatTime(info.time, lang));

  const e = new EmailBuilder(themeFor(customer), t.cancelPreheader(info.service, shortDay(info.date, lang)));
  e.heading(t.cancelHeading);
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(info.byClient ? t.cancelTextAsked(business, pet, info.service, when) : t.cancelText(business, pet, info.service, when)));
  e.details([
    [t.rowPet, pet || undefined],
    [t.rowService, info.service],
    [t.rowWasOn, when],
  ]);
  if (info.message?.trim()) e.callout(info.message.trim(), "info", t.messageFrom(business));
  e.paragraph(t.reminderStopped);
  if (info.bookUrl) e.button(t.bookNewTime, info.bookUrl);
  const c = contact(customer, t.or);
  if (c) e.small(join(t.questionsReach, c, t.orReplyShort));

  const branded = !customer.entitlements?.removeBranding;
  return {
    subject: clean(t.cancelSubject(info.service, shortDay(info.date, lang), business)),
    ...e.build({
      footer: [businessContactLine(customer), t.footHad(business), branded ? poweredBy(lang) : null].filter(Boolean) as Rich[],
      lang,
    }),
  };
}

export function cancelRequestToOwnerEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  clientEmail: string;
  petName?: string | null;
  service: string;
  date: string;
  time: string;
  reason?: string | null;
  cancelUrl: string; // owner's one-tap cancel page
  depositPaid?: boolean;
}): Email {
  const { customer } = info;
  // In the groomer's language (app/lib/i18n/owner.ts).
  const lang = ownerLanguage(customer);
  const ot = (en: string, vars?: Record<string, string | number>) => ownerText(lang, en, vars);
  const who = info.clientName?.trim() || info.clientEmail;
  const when = ot("{date} at {time}", { date: formatDate(info.date, lang), time: formatTime(info.time, lang) });
  const day = shortDay(info.date, lang);

  const e = new EmailBuilder(themeFor(customer), ot("{who} would like to cancel {service} on {date}.", { who, service: info.service, date: day }));
  e.heading(ot("Cancellation request"));
  e.paragraph(bold(ot("**{who}** would like to cancel their appointment.", { who })));
  e.details([
    [ot("Client"), info.clientName],
    [ot("Email"), info.clientEmail],
    [ot("Pet"), info.petName],
    [ot("Service"), info.service],
    [ot("When"), when],
    [ot("Deposit"), info.depositPaid ? ot("Paid") : undefined],
  ]);
  if (info.reason?.trim()) e.callout(info.reason.trim(), "info", ot("Their reason"));
  e.button(ot("Review and cancel"), info.cancelUrl);
  e.small(
    ot("Cancelling frees the time on your booking page, stops the client's reminders and emails them that it's cancelled. Until you do, the appointment stays on your calendar. You can also cancel it from Upcoming in your editor.")
  );
  if (info.depositPaid) e.small(ot("They paid a deposit: refund it (or not) following your policy."));

  return {
    subject: clean(ot("Cancellation request: {service} – {who} – {date}", { service: info.service, who, date: day })),
    ...e.build({ lang, footer: [ot("You're receiving this because a client used the link in their appointment email."), POWERED_BY] }),
  };
}
