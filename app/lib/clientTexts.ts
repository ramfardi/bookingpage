import "server-only";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { cleanPhone, formatPhone } from "@/app/lib/phone";
import { textContactPhone, textOn } from "@/app/lib/messaging";
import { sendSiteText } from "@/app/lib/sms";

/*
 * The texts clients and owners get (app/lib/messaging.ts decides which):
 * confirmation, cancellation, a suggested new time, the after-visit review
 * link, and the owner's "new booking request". Short, plain English
 * (texts are Canada only for now); always say who it's from.
 */

const business = (c: CustomerConfig) => (c.businessName || "Your groomer").replace(/\s+/g, " ").trim().slice(0, 40);
const what = (pet: string | null | undefined, service: string) => `${pet?.trim() ? `${pet.trim()}'s ` : "your "}${service.trim().slice(0, 60)}`;

/* "Tue, Jan 5 at 10:00 AM" in the business's time zone. */
export function whenText(customer: CustomerConfig, startMs: number): string {
  const tz = customer.timeZone?.trim() || "UTC";
  const at = new Date(startMs);
  try {
    return `${at.toLocaleDateString("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric" })} at ${at.toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" })}`;
  } catch {
    return at.toUTCString();
  }
}

/* " or call (604) 555-0100": the business phone, or the owner's cell when they chose to share it in texts ("text or call"). */
const callLine = (c: CustomerConfig) => {
  const phone = textContactPhone(c);
  if (!phone) return "";
  return ` or ${c.messaging?.cellInTexts ? "text or call" : "call"} ${formatPhone(phone) || phone}`;
};

export const confirmedText = (c: CustomerConfig, startMs: number, pet: string | null, service: string) =>
  `${business(c)}: ${what(pet, service)} is booked for ${whenText(c, startMs)}. Need to change it? Reply here${callLine(c)}.`;

export const cancelledText = (c: CustomerConfig, startMs: number, pet: string | null, service: string, reason?: string | null) =>
  `${business(c)}: ${what(pet, service)} on ${whenText(c, startMs)} was cancelled.${reason?.trim() ? ` ${reason.trim().slice(0, 200)}` : ""} Questions? Reply here${callLine(c)}.`;

export const movedText = (c: CustomerConfig, startMs: number, pet: string | null, service: string) =>
  `${business(c)}: ${what(pet, service)} has moved to ${whenText(c, startMs)}. Doesn't work for you? Reply here${callLine(c)}.`;

export const newTimeText = (c: CustomerConfig, startMs: number, pet: string | null, service: string, acceptUrl: string) =>
  `${business(c)} suggests a new time for ${what(pet, service)}: ${whenText(c, startMs)}. Tap to accept or choose another: ${acceptUrl}`;

export const reviewText = (c: CustomerConfig, link: string) =>
  `Thanks for visiting ${business(c)}! 🐾 If you have a minute, a quick Google review helps us a lot: ${link}`;

export const ownerAlertText = (
  c: CustomerConfig,
  info: { startMs: number; pet: string | null; service: string; client: string | null; phone: string | null; confirmUrl: string }
) =>
  `New booking request: ${info.pet?.trim() ? `${info.pet.trim()} · ` : ""}${info.service.slice(0, 50)} · ${whenText(c, info.startMs)}${
    info.client?.trim() ? ` · ${info.client.trim().slice(0, 40)}` : ""
  }${info.phone ? ` ${formatPhone(info.phone) || info.phone}` : ""}. Confirm: ${info.confirmUrl}`;

/*
 * After-visit review text: scheduled for 1 hour after the visit ends, when
 * the site sends it by text and has a Google review link. Cancelled with
 * the appointment (cancelSiteTexts).
 */
export async function scheduleReviewText(input: {
  siteId: string;
  customer: CustomerConfig;
  eventUID: string;
  phone: string | null | undefined;
  endMs: number;
}) {
  const link = input.customer.testimonials?.googleReviewLink?.trim();
  if (!input.phone || !link || !/^https:\/\//i.test(link) || !textOn(input.customer, "review")) return;
  const sendAt = new Date(input.endMs + 60 * 60 * 1000);
  if (sendAt.getTime() < Date.now()) return;
  const r = await sendSiteText({
    siteId: input.siteId,
    to: input.phone,
    body: reviewText(input.customer, link),
    kind: "review",
    eventUID: input.eventUID,
    sendAt,
  });
  if (!r.ok) console.warn("Review text not scheduled:", r.reason);
}
