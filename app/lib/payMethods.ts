/*
 * How a groomer gets paid (pet grooming): chosen at setup and in the editor
 * (payments.methods), one or more of:
 *
 *   cash         Cash at the visit
 *   card_reader  Card on the groomer's own machine (Square, Clover, Moneris...)
 *   card_online  Card online through SimpleBookMe (Stripe pay link / QR, tips)
 *   link         The groomer's own payment link (PayPal.me, Square, Stripe link)
 *   etransfer    Interac e-Transfer
 *
 * Only the online methods put a link in front of the client: the invoice's
 * Pay button uses Stripe only with card_online, and the groomer's own link
 * only with link. In-person methods are written out as "How to pay".
 * Sites that never chose (methods undefined) keep the old behaviour.
 *
 * Pure, safe in the browser.
 */

import type { CustomerConfig } from "./customerConfig";

export type PayMethod = "cash" | "card_reader" | "card_online" | "link" | "etransfer";

export const PAY_METHODS: { id: PayMethod; label: string; hint: string; emoji: string; online: boolean }[] = [
  { id: "cash", label: "Cash", hint: "Paid at the visit.", emoji: "💵", online: false },
  { id: "card_reader", label: "Card on my own machine", hint: "Your Square, Clover, Moneris or other card reader.", emoji: "💳", online: false },
  { id: "card_online", label: "Card online with SimpleBookMe", hint: "Pay link or QR code with tips, straight to your Stripe account (Pro).", emoji: "📱", online: true },
  { id: "link", label: "My own payment link", hint: "PayPal.me, a Square or Stripe payment link, etc.", emoji: "🔗", online: true },
  { id: "etransfer", label: "Interac e-Transfer", hint: "Clients send it to your email or phone.", emoji: "🔁", online: false },
];

const IDS = PAY_METHODS.map((m) => m.id);

export function cleanMethods(value: unknown): PayMethod[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return IDS.filter((id) => value.includes(id));
}

type Pay = Pick<CustomerConfig, "payments">;

/* null: never chosen (old sites, everything allowed as before). */
export const chosenMethods = (c: Pay): PayMethod[] | null => cleanMethods(c.payments?.methods) ?? null;

const allows = (c: Pay, m: PayMethod) => {
  const list = chosenMethods(c);
  return list === null || list.includes(m);
};

/* Stripe pay page / QR (when Stripe is connected). */
export const allowsCardOnline = (c: Pay) => allows(c, "card_online");
/* The groomer's own payment link. */
export const allowsOwnLink = (c: Pay) => allows(c, "link");

/* "Cash", "Card at the visit", "Interac e-Transfer to pay@x.ca": the in-person ways, for invoices and emails. */
/* Wording in a client's language (app/lib/i18n/text/emails.ts); English if omitted. */
export type PayTexts = { payCash: string; payCardReader: string; payTransfer: (to: string) => string; payOnline: string };

export function offlineWays(c: Pay, t?: PayTexts): string[] {
  const list = chosenMethods(c);
  if (!list) return [];
  const et = c.payments?.etransferTo?.trim();
  return [
    list.includes("cash") && (t ? t.payCash : "Cash"),
    list.includes("card_reader") && (t ? t.payCardReader : "Debit or credit card at the visit"),
    list.includes("etransfer") && (t ? t.payTransfer(et ?? "") : et ? `Interac e-Transfer to ${et}` : "Interac e-Transfer"),
  ].filter((x): x is string => Boolean(x));
}

/* Everything the client should read under "How to pay" (in-person ways + the groomer's own note). */
export function howToPay(c: Pay, t?: PayTexts): string | null {
  const ways = offlineWays(c, t);
  const extra = c.payments?.payInstructions?.trim();
  const text = [ways.length ? ways.join(" · ") : "", extra ?? ""].filter(Boolean).join("\n");
  return text || null;
}

/* One line for booking confirmations: "Cash · Card at the visit · or online from your invoice". */
export function paymentSummary(c: Pay, t?: PayTexts): string | null {
  const list = chosenMethods(c);
  if (!list?.length) return null;
  const ways = offlineWays(c, t);
  const online = list.includes("card_online") || list.includes("link");
  const text = [...ways, online ? (t ? t.payOnline : "online from the invoice you get after the visit") : ""].filter(Boolean).join(" · ");
  return text ? text[0].toUpperCase() + text.slice(1) : null;
}
