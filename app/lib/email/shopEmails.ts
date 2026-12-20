import type { CustomerConfig } from "@/app/lib/customerConfig";
import { linesTotal, type ShopLine } from "@/app/lib/shop";
import { currencySymbol } from "@/app/lib/servicePrice";
import { EmailBuilder, POWERED_BY, bold, businessContactLine, formatDate, formatTime, themeFor, type Rich } from "./template";

/*
 * Shop emails:
 * - shopConfirmEmail: client confirms adding items to their next groom
 * - shopAddedOwnerEmail: the groomer learns what to bring
 */

type Email = { subject: string; html: string; text: string };
const clean = (s: string) => s.replace(/[\r\n]+/g, " ").trim().slice(0, 150);

function itemRows(customer: CustomerConfig, items: ShopLine[]): [string, string][] {
  const sym = currencySymbol(customer);
  const fmt = (n: number) => `${sym}${Number.isInteger(n) ? n : n.toFixed(2)}`;
  return [
    ...items.map((l) => [`${l.qty > 1 ? `${l.qty} × ` : ""}${l.name}`, fmt(l.total)] as [string, string]),
    ["Total", fmt(linesTotal(items))],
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
  const business = customer.businessName || "Your groomer";
  const e = new EmailBuilder(themeFor(customer), `Confirm the items for your ${formatDate(info.date)} appointment.`);
  e.heading("Add these items to your next groom?");
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    bold(`Tap the button to add these items to your **${info.service}** on **${formatDate(info.date)} at ${formatTime(info.time)}**. ${business} will bring them, and you pay for them with your groom.`)
  );
  e.details(itemRows(customer, info.items));
  e.button("Yes, add them to my appointment", info.confirmUrl);
  e.small("Didn't ask for this? Just ignore this email and nothing is added.");
  const branded = !customer.entitlements?.removeBranding;
  return {
    subject: clean(`Confirm your items for ${formatDate(info.date)} – ${business}`),
    ...e.build({ footer: [businessContactLine(customer), branded ? POWERED_BY : null].filter(Boolean) as Rich[] }),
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
  const who = info.clientName?.trim() || info.clientEmail;
  const e = new EmailBuilder(themeFor(customer), `${who} added items to their ${formatDate(info.date)} visit.`);
  e.heading("🛍 Bring to this visit");
  e.paragraph(
    bold(`**${who}**${info.petName ? ` (${info.petName})` : ""} added items from your shop to their visit on **${formatDate(info.date)} at ${formatTime(info.time)}**.`)
  );
  e.details(itemRows(customer, info.all));
  e.small("They're on the appointment in Upcoming and Route, and they'll be on the invoice.");
  return {
    subject: clean(`Bring to ${formatDate(info.date)}: ${info.added.map((l) => l.name).join(", ")} – ${who}`),
    ...e.build({ footer: ["SimpleBookMe · Shop"] }),
  };
}
