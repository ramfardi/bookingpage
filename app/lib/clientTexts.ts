import "server-only";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { cleanPhone, formatPhone } from "@/app/lib/phone";
import { textContactPhone, textOn } from "@/app/lib/messaging";
import { sendSiteText } from "@/app/lib/sms";
import { clientLanguage } from "@/app/lib/i18n";

/*
 * The texts clients and owners get (app/lib/messaging.ts decides which):
 * confirmation, cancellation, a suggested new time, the after-visit review
 * link, and the owner's "new booking request". Short; always say who it's
 * from. Client texts follow the site's client language for French (Quebec
 * and other French sites); other languages stay English for now. The
 * owner's own alert stays English (the editor is English).
 */

const fr = (c: CustomerConfig) => clientLanguage(c) === "fr";

/* "mar. 5 janv. à 10 h 00" in the business's time zone. */
function whenFr(customer: CustomerConfig, startMs: number): string {
  const tz = customer.timeZone?.trim() || "UTC";
  const at = new Date(startMs);
  try {
    return `${at.toLocaleDateString("fr-CA", { timeZone: tz, weekday: "short", month: "short", day: "numeric" })} à ${at.toLocaleTimeString("fr-CA", { timeZone: tz, hour: "numeric", minute: "2-digit" })}`;
  } catch {
    return at.toUTCString();
  }
}
/* "Toilettage complet pour Bella" / "Toilettage complet" */
const whatFr = (pet: string | null | undefined, service: string) =>
  pet?.trim() ? `${service.trim().slice(0, 60)} pour ${pet.trim()}` : service.trim().slice(0, 60);
const callLineFr = (c: CustomerConfig) => {
  const phone = textContactPhone(c);
  if (!phone) return "";
  return ` ou ${c.messaging?.cellInTexts ? "textez ou appelez le" : "appelez le"} ${formatPhone(phone) || phone}`;
};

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
  fr(c)
    ? `${business(c)} : confirmé, ${whatFr(pet, service)}, ${whenFr(c, startMs)}. Pour changer, répondez ici${callLineFr(c)}.`
    : `${business(c)}: ${what(pet, service)} is booked for ${whenText(c, startMs)}. Need to change it? Reply here${callLine(c)}.`;

export const cancelledText = (c: CustomerConfig, startMs: number, pet: string | null, service: string, reason?: string | null) =>
  fr(c)
    ? `${business(c)} : annulé, ${whatFr(pet, service)}, ${whenFr(c, startMs)}.${reason?.trim() ? ` ${reason.trim().slice(0, 200)}` : ""} Des questions ? Répondez ici${callLineFr(c)}.`
    : `${business(c)}: ${what(pet, service)} on ${whenText(c, startMs)} was cancelled.${reason?.trim() ? ` ${reason.trim().slice(0, 200)}` : ""} Questions? Reply here${callLine(c)}.`;

export const movedText = (c: CustomerConfig, startMs: number, pet: string | null, service: string) =>
  fr(c)
    ? `${business(c)} : nouvelle heure, ${whatFr(pet, service)}, ${whenFr(c, startMs)}. Ça ne convient pas ? Répondez ici${callLineFr(c)}.`
    : `${business(c)}: ${what(pet, service)} has moved to ${whenText(c, startMs)}. Doesn't work for you? Reply here${callLine(c)}.`;

export const newTimeText = (c: CustomerConfig, startMs: number, pet: string | null, service: string, acceptUrl: string) =>
  fr(c)
    ? `${business(c)} propose une nouvelle heure (${whatFr(pet, service)}) : ${whenFr(c, startMs)}. Touchez pour accepter ou choisir : ${acceptUrl}`
    : `${business(c)} suggests a new time for ${what(pet, service)}: ${whenText(c, startMs)}. Tap to accept or choose another: ${acceptUrl}`;

export const reviewText = (c: CustomerConfig, link: string) =>
  fr(c)
    ? `Merci de votre visite chez ${business(c)} ! 🐾 Si vous avez une minute, un avis Google nous aide beaucoup : ${link}`
    : `Thanks for visiting ${business(c)}! 🐾 If you have a minute, a quick Google review helps us a lot: ${link}`;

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
