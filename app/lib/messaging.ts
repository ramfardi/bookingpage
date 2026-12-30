import type { CustomerConfig } from "./customerConfig";
import { businessInCanada } from "./canada";
import { cleanPhone } from "./phone";

/*
 * How a pet grooming site talks to clients and to the owner
 * (customer.messaging). Pure, safe in the browser and on the server.
 *
 * - channel: how CLIENTS hear from the groomer
 *     "email" (default, every plan) / "sms" (text only) / "both".
 *   Texts are Pro Plus, Canada only, and need the platform's Twilio set up;
 *   without them it's always "email".
 * - texts: which client messages go by text (when the channel allows):
 *   confirmation, reminder (= sms.autoReminders, the day-before text),
 *   changes (time moved / cancelled), review (after the visit).
 * - ownerAlerts: how the OWNER gets new booking requests: "email" (default)
 *   / "sms" / "both" (texts to the owner's own phone, contact.phone).
 * - forwardReplies: a client's text reply is also forwarded to the
 *   owner's phone (it's always saved in the 💬 Texts inbox).
 * - ownerEmails: the owner's own copies (confirmation copy, "time to
 *   leave", invoice reminder). Default on.
 *
 * Existing sites keep working as before: channel "email", or "both" when
 * they already had automatic reminder texts.
 */

/*
 * Switched off for now (the code stays, flip to bring them back):
 * - texts to the owner (new requests, forwarded replies): the owner gets
 *   everything by email;
 * - the after-visit review text.
 */
export const OWNER_TEXTS_ENABLED = false;
export const REVIEW_TEXTS_ENABLED = false;
/* Clients' text replies forwarded to the owner's private cell (messaging.ownerCell). */
export const FORWARD_REPLIES_ENABLED = true;

export type ClientChannel = "email" | "sms" | "both";
export type OwnerAlerts = "email" | "sms" | "both";
export type TextKind = "confirmation" | "reminder" | "changes" | "review";

export type MessagingConfig = {
  channel?: ClientChannel;
  ownerAlerts?: OwnerAlerts;
  texts?: Partial<Record<Exclude<TextKind, "reminder">, boolean>>;
  forwardReplies?: boolean;
  ownerEmails?: boolean;
  // The owner's own cell, private (never on the website; stripped by
  // toPublicConfig). Clients' text replies are forwarded to it.
  ownerCell?: string;
  // Put the cell (not the public business phone) in texts to clients, so
  // they text the owner directly. Off by default.
  cellInTexts?: boolean;
};

type Cfg = Pick<CustomerConfig, "templateId" | "messaging" | "sms" | "entitlements" | "contact"> & Partial<Pick<CustomerConfig, "timeZone">> | null | undefined;

/* Texts are possible for this site: Pro Plus, Canada. (Twilio set up: checked where texts are sent.) */
export function textsAllowed(customer: Cfg): boolean {
  if (!customer || customer.templateId !== "pet") return false;
  if (customer.entitlements && customer.entitlements.autoTexts !== true) return false;
  return businessInCanada(customer as CustomerConfig);
}

export function clientChannel(customer: Cfg): ClientChannel {
  if (!textsAllowed(customer)) return "email";
  const c = customer?.messaging?.channel;
  if (c === "sms" || c === "both" || c === "email") return c;
  return customer?.sms?.autoReminders === true ? "both" : "email";
}

/* Clients get emails (the channel isn't text only). */
export const emailsToClients = (customer: Cfg) => clientChannel(customer) !== "sms";

/* Text only: clients book with a phone number, no email. */
export const textOnly = (customer: Cfg) => clientChannel(customer) === "sms";

/* Defaults per channel: text only sends everything but the review by text; both sends the reminder. */
function textDefault(kind: TextKind, channel: ClientChannel): boolean {
  if (channel === "sms") return kind !== "review";
  return kind === "reminder";
}

/* Does this client message go by text? */
export function textOn(customer: Cfg, kind: TextKind): boolean {
  if (kind === "review" && !REVIEW_TEXTS_ENABLED) return false;
  const channel = clientChannel(customer);
  if (channel === "email") return false;
  if (kind === "reminder") {
    const set = customer?.sms?.autoReminders;
    return set === undefined ? textDefault(kind, channel) : set === true;
  }
  const set = customer?.messaging?.texts?.[kind];
  return set === undefined ? textDefault(kind, channel) : set === true;
}

export function ownerAlerts(customer: Cfg): OwnerAlerts {
  if (!OWNER_TEXTS_ENABLED) return "email";
  const a = customer?.messaging?.ownerAlerts;
  if (!textsAllowed(customer) || !ownerCell(customer)) return "email";
  return a === "sms" || a === "both" ? a : "email";
}

/* The owner's private cell, else (older sites) the business phone. */
export const ownerCell = (customer: Cfg): string | null =>
  cleanPhone(customer?.messaging?.ownerCell) ?? cleanPhone(customer?.contact?.phone) ?? null;

/* Forward clients' replies to the owner's cell: on once a private cell is set (they can switch it off). */
export const forwardReplies = (customer: Cfg) =>
  FORWARD_REPLIES_ENABLED &&
  textsAllowed(customer) &&
  Boolean(cleanPhone(customer?.messaging?.ownerCell)) &&
  customer?.messaging?.forwardReplies !== false;

/* The number texts to clients give for "call / text": the cell when the owner chose that, else the business phone. */
export const textContactPhone = (customer: Cfg): string | null =>
  (customer?.messaging?.cellInTexts ? cleanPhone(customer?.messaging?.ownerCell) : null) ?? cleanPhone(customer?.contact?.phone) ?? null;

export const ownerEmailsOn = (customer: Cfg) => customer?.messaging?.ownerEmails !== false;

/* Clients can book online (off: only the owner adds appointments; the site says "call or text to book"). */
export const onlineBooking = (customer: Pick<CustomerConfig, "booking"> | null | undefined) =>
  (customer?.booking as { online?: boolean } | undefined)?.online !== false;
