import type { CustomerConfig } from "./customerConfig";

/*
 * Settings that decide WHERE bookings, client texts, calls and payments go.
 * Changing any of them from the editor needs the emailed 6-digit code
 * (owner session, app/lib/ownerSession.ts) on top of the edit link, so a
 * leaked edit link can't quietly redirect clients' details or money.
 * Everyday website editing (text, photos, services, prices, hours) stays
 * one tap. Checked by PUT /api/site/[siteId].
 */

type Cfg = CustomerConfig & {
  messaging?: { ownerCell?: string };
  payments?: { invoiceLink?: string; etransferTo?: string; payInstructions?: string };
};

const text = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : "");
const digits = (v: unknown) => (typeof v === "string" ? v.replace(/[^0-9]/g, "") : "");

const FIELDS: { label: string; get: (c: Cfg) => string }[] = [
  { label: "booking notification email", get: (c) => text(c.email?.bookingNotifications) },
  { label: "reply-to email", get: (c) => text(c.email?.replyTo) },
  { label: "second email for your website links", get: (c) => text(c.email?.onboardingCc) },
  // Private cell: off for now (owner setting up sites for clients). To protect it again, uncomment:
  // { label: "your private cell for client texts", get: (c) => digits(c.messaging?.ownerCell) },
  // Business phone: off for now (owner setting up sites for clients). To protect it again, uncomment:
  // { label: "business phone number", get: (c) => digits(c.contact?.phone) },
  { label: "business email", get: (c) => text(c.contact?.email) },
  { label: "deposit payment link", get: (c) => text(c.deposit?.stripePaymentLink) },
  { label: "invoice payment link", get: (c) => text(c.payments?.invoiceLink) },
  { label: "e-Transfer email or phone", get: (c) => text(c.payments?.etransferTo) },
  { label: "how clients pay you", get: (c) => text(c.payments?.payInstructions) },
  { label: "external booking link", get: (c) => text(c.booking?.bookingLink) },
];

/* Labels of the protected settings that differ between the saved site and the new data. */
export function changedSensitiveFields(before: CustomerConfig, after: CustomerConfig): string[] {
  const b = before as Cfg;
  const a = after as Cfg;
  const changed = FIELDS.filter((f) => f.get(b) !== f.get(a)).map((f) => f.label);

  // Groomers: their cell (client texts) and My day email (the day's clients).
  // Off for now (owner setting up sites for clients). To protect them again, set to true.
  const CHECK_GROOMERS = false;
  if (!CHECK_GROOMERS) return changed;
  const old = new Map((b.staff?.members ?? []).map((m) => [m.id, m]));
  for (const m of a.staff?.members ?? []) {
    const was = old.get(m.id);
    if (digits(m.cell) !== digits(was?.cell)) changed.push(`${m.name?.trim() || "a groomer"}'s cell`);
    if (text(m.email) !== text(was?.email)) changed.push(`${m.name?.trim() || "a groomer"}'s My day email`);
  }
  return changed;
}
