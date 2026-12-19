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
 * "Optimize my route" emails:
 * - routeProposalEmail: asks a client to accept a new time (or keep theirs)
 * - routeMovedClientEmail: the new time is confirmed
 * - routeKeptClientEmail: they said yes, but their original time stays
 * - routeOwnerUpdateEmail: short update for the groomer as answers come in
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

function footer(customer: CustomerConfig, reason: string): Rich[] {
  const branded = !customer.entitlements?.removeBranding;
  return [businessContactLine(customer), reason, branded ? POWERED_BY : null].filter(Boolean) as Rich[];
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
  const business = customer.businessName || "Your groomer";
  const pet = info.petName?.trim();
  const newT = formatTime(info.newTime);
  const oldT = formatTime(info.oldTime);

  const e = new EmailBuilder(
    themeFor(customer),
    `Would ${newT} work instead of ${oldT} on ${shortDay(info.date)}? One tap to answer.`
  );
  e.heading("Could we adjust your appointment time?");
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    bold(
      `We're planning our route for **${formatDate(info.date)}** so we spend less time on the road and more time ${
        isPetSite(customer) ? "grooming" : "with our clients"
      }. Would **${newT}** work for ${whose(customer, pet)} ${info.service} instead of **${oldT}**?`
    )
  );
  e.details([
    ["Pet", isPetSite(customer) ? pet : undefined],
    ["Service", info.service],
    ["Date", formatDate(info.date)],
    ["Current time", oldT],
    ["Suggested time", newT],
  ]);
  e.buttons([
    { label: `Yes, move it to ${newT}`, href: info.acceptUrl },
    { label: `Keep ${oldT}`, href: info.keepUrl },
  ]);
  e.callout(
    `Nothing changes unless you say yes. If we don't hear from you by ${formatDate(info.deadline.date)} at ${formatTime(
      info.deadline.time
    )}, your appointment simply stays at ${oldT}.`,
    "info",
    "No pressure"
  );
  const c = contact(customer);
  if (c) e.small(join("Questions? Reach us at ", c, ", or reply to this email."));

  return {
    subject: clean(`Could we move your ${shortDay(info.date)} appointment to ${newT}? – ${business}`),
    ...e.build({ footer: footer(customer, `You're receiving this because you have an appointment with ${business}.`) }),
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
  const business = customer.businessName || "Your groomer";
  const newT = formatTime(info.newTime);
  const e = new EmailBuilder(themeFor(customer), `Your new time is ${newT} on ${shortDay(info.date)}. Thank you!`);
  e.heading("Your new time is confirmed");
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    bold(`Thank you for being flexible! ${whose(customer, info.petName).replace(/^y/, "Y")} ${info.service} is now at **${newT}** on **${formatDate(info.date)}**.`)
  );
  e.details([
    ["Pet", isPetSite(customer) ? info.petName : undefined],
    ["Service", info.service],
    ["Date", formatDate(info.date)],
    ["New time", newT],
    ["Was", formatTime(info.oldTime)],
  ]);
  e.callout(
    "Your reminder has been updated to the new time. The calendar file attached to this email adds the new time to your calendar.",
    "success",
    "All set"
  );
  const c = contact(customer);
  if (c) e.small(join("Need to change something? Reach us at ", c, "."));
  return {
    subject: clean(`New time confirmed: ${shortDay(info.date)} at ${newT} – ${business}`),
    ...e.build({ footer: footer(customer, `You're receiving this because you have an appointment with ${business}.`) }),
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
  const business = customer.businessName || "Your groomer";
  const oldT = formatTime(info.oldTime);
  const e = new EmailBuilder(themeFor(customer), `Your appointment stays at ${oldT} on ${shortDay(info.date)}.`);
  e.heading(`Your appointment stays at ${oldT}`);
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    bold(
      info.why === "cancelled"
        ? `Thanks for saying yes to a new time! We've kept our original plan after all, so ${whose(customer, info.petName)} ${info.service} stays at **${oldT}** on **${formatDate(info.date)}**.`
        : `Thanks for saying yes to a new time! Another appointment couldn't move, so ${whose(customer, info.petName)} ${info.service} stays at its original time: **${oldT}** on **${formatDate(info.date)}**.`
    )
  );
  e.paragraph("There's nothing you need to do. Your reminder stays as it was.");
  const c = contact(customer);
  if (c) e.small(join("Questions? Reach us at ", c, "."));
  return {
    subject: clean(`Your appointment stays at ${oldT} on ${shortDay(info.date)} – ${business}`),
    ...e.build({ footer: footer(customer, `You're receiving this because you have an appointment with ${business}.`) }),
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
  const who = (p: RouteOwnerLine["p"]) => [p.petName, p.clientName].filter(Boolean).join(" · ") || "A client";
  const LABEL = { moved: "Moved", declined: "Kept their time", expired: "No answer", failed: "Couldn't move" };
  const text = (l: RouteOwnerLine) =>
    l.kind === "moved"
      ? `${who(l.p)}: now ${formatTime(l.p.newTime)} (was ${formatTime(l.p.oldTime)})`
      : l.kind === "failed"
      ? `${who(l.p)}: said yes, but ${formatTime(l.p.newTime)} wasn't free. Stays at ${formatTime(l.p.oldTime)}`
      : `${who(l.p)}: stays at ${formatTime(l.p.oldTime)}`;

  const moved = info.lines.filter((l) => l.kind === "moved");
  const e = new EmailBuilder(themeFor(customer), `${info.answered} of ${info.total} clients have answered.`);
  e.heading(`Route update for ${shortDay(info.date)}`);
  e.paragraph(`${info.answered} of ${info.total} clients have answered your new times.`);
  e.details(info.lines.map((l) => [LABEL[l.kind], text(l)] as [string, string]));
  if (moved.length) {
    e.callout(
      "Moved appointments are updated in Upcoming and Route, with their reminders and texts. Open the attached calendar file to update your own calendar. Travel fees stay as booked.",
      "success",
      "Already done for you"
    );
  }
  e.small("See every answer in Edit website → Route → Optimize my route.");
  return {
    subject: clean(
      moved.length === 1 && info.lines.length === 1
        ? `${who(moved[0].p)} moved to ${formatTime(moved[0].p.newTime)} on ${shortDay(info.date)}`
        : `Route update for ${shortDay(info.date)}: ${info.answered} of ${info.total} answered`
    ),
    ...e.build({ footer: ["SimpleBookMe · Optimize my route"] }),
  };
}

