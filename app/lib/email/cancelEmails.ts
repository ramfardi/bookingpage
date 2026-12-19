import type { CustomerConfig } from "@/app/lib/customerConfig";
import {
  EmailBuilder,
  POWERED_BY,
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

const shortDay = (date: string) => {
  const d = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
};

function contact(customer: CustomerConfig): Rich | null {
  const email = customer.contact?.email?.trim();
  const phone = customer.contact?.phone?.trim();
  const parts: Rich[] = [];
  if (phone) parts.push(link(phone, `tel:${phone.replace(/[^\d+]/g, "")}`));
  if (email) parts.push(link(email, `mailto:${email}`));
  if (!parts.length) return null;
  return parts.length === 2 ? join(parts[0], " or ", parts[1]) : parts[0];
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
  const business = customer.businessName || "Your groomer";
  const pet = isPetSite(customer) ? info.petName?.trim() : "";
  const when = `${formatDate(info.date)} at ${formatTime(info.time)}`;

  const e = new EmailBuilder(themeFor(customer), `Your ${info.service} on ${shortDay(info.date)} is cancelled.`);
  e.heading("Your appointment is cancelled");
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    bold(
      info.byClient
        ? `As you asked, **${business}** has cancelled ${pet ? `${pet}'s` : "your"} ${info.service} on **${when}**.`
        : `**${business}** has cancelled ${pet ? `${pet}'s` : "your"} ${info.service} on **${when}**.`
    )
  );
  e.details([
    ["Pet", pet || undefined],
    ["Service", info.service],
    ["Was on", when],
  ]);
  if (info.message?.trim()) e.callout(info.message.trim(), "info", `Message from ${business}`);
  e.paragraph("Your reminder has been stopped, so you won't hear about this appointment again.");
  if (info.bookUrl) e.button("Book a new time", info.bookUrl);
  const c = contact(customer);
  if (c) e.small(join("Questions? Reach us at ", c, ", or reply to this email."));

  const branded = !customer.entitlements?.removeBranding;
  return {
    subject: clean(`Cancelled: ${info.service} on ${shortDay(info.date)} – ${business}`),
    ...e.build({
      footer: [businessContactLine(customer), `You're receiving this because you had an appointment with ${business}.`, branded ? POWERED_BY : null].filter(
        Boolean
      ) as Rich[],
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
  const who = info.clientName?.trim() || info.clientEmail;
  const when = `${formatDate(info.date)} at ${formatTime(info.time)}`;

  const e = new EmailBuilder(themeFor(customer), `${who} would like to cancel ${info.service} on ${shortDay(info.date)}.`);
  e.heading("Cancellation request");
  e.paragraph(bold(`**${who}** would like to cancel their appointment.`));
  e.details([
    ["Client", info.clientName],
    ["Email", info.clientEmail],
    ["Pet", info.petName],
    ["Service", info.service],
    ["When", when],
    ["Deposit", info.depositPaid ? "Paid" : undefined],
  ]);
  if (info.reason?.trim()) e.callout(info.reason.trim(), "info", "Their reason");
  e.button("Review and cancel", info.cancelUrl);
  e.small(
    "Cancelling frees the time on your booking page, stops the client's reminders and emails them that it's cancelled. Until you do, the appointment stays on your calendar. You can also cancel it from Upcoming in your editor."
  );
  if (info.depositPaid) e.small("They paid a deposit: refund it (or not) following your policy.");

  return {
    subject: clean(`Cancellation request: ${info.service} – ${who} – ${shortDay(info.date)}`),
    ...e.build({ footer: ["You're receiving this because a client used the link in their appointment email.", POWERED_BY] }),
  };
}
