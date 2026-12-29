import { cleanPhone } from "./phone";
import { NO_EMAIL_DOMAIN } from "./csvImport";

/*
 * Clients without an email (booked by text only, or added by the owner
 * with just a phone number). Client and pet profiles, appointments and
 * history are keyed by email everywhere, so such a client gets a stable
 * placeholder built from their phone number:
 *
 *   +1 604 555 0100  ->  "phone-16045550100@no-email.invalid"
 *
 * (the same stand-in the client import uses, app/lib/csvImport.ts, so
 * imported phone-only clients are the same people). ".invalid" is a reserved domain that can never receive mail, and
 * SafeResend (app/lib/safeResend.ts) never sends to it. The same phone
 * always gives the same placeholder, so the same client and pet profiles
 * are updated. Pure, safe in the browser.
 */

export const PHONE_EMAIL_DOMAIN = NO_EMAIL_DOMAIN.slice(1); // "no-email.invalid"

/* The placeholder for a phone number, or null when it isn't a valid number. */
export function phoneEmail(phone: string | null | undefined): string | null {
  const clean = cleanPhone(phone ?? "");
  if (!clean) return null;
  const digits = clean.replace(/\D/g, "");
  return digits.length >= 7 ? `phone-${digits}${NO_EMAIL_DOMAIN}` : null;
}

/* A placeholder, not a real address: never email it, never show it. */
export function isPhoneEmail(email: string | null | undefined): boolean {
  return Boolean(email) && String(email).trim().toLowerCase().endsWith(NO_EMAIL_DOMAIN);
}

/* An address we may send to. */
export function deliverableEmail(email: string | null | undefined): boolean {
  const e = String(email ?? "").trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && !isPhoneEmail(e);
}

/* The email to show people: "" for a placeholder. */
export function shownEmail(email: string | null | undefined): string {
  return isPhoneEmail(email) ? "" : String(email ?? "");
}
