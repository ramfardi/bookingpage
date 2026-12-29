import { trackEmailUsage } from "@/app/lib/emailUsage";
import { allowsCardOnline, allowsOwnLink, howToPay as howToPayEn } from "@/app/lib/payMethods";
import { clientLanguage, pick } from "@/app/lib/i18n";
import { emails } from "@/app/lib/i18n/text/emails";

/* "How to pay" in the client's language (pet grooming sites can choose one). */
const howToPay = (customer: CustomerConfig) => {
  const lang = clientLanguage(customer);
  return howToPayEn(customer, lang === "en" ? undefined : pick(emails, lang));
};
import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { signToken, verifyToken } from "@/app/lib/bookingTokens";
import { servicePrice, parsePrice } from "@/app/lib/servicePrice";
import { splitCombo } from "@/app/lib/serviceCombo";
import { activeDeposit, isHttpsUrl } from "@/app/lib/deposit";
import { createPaymentRequest, getPayment, refreshAccount } from "@/app/lib/payments";
import { invoiceEmail } from "@/app/lib/email/appointmentEmails";
import { applyTaxes, cleanTaxes } from "@/app/lib/taxes";
import { cleanLines } from "@/app/lib/shop";

/*
 * Invoices after a visit (supabase/phase5.sql).
 *
 * 1. When the appointment ends, the owner gets "review the invoice" with a
 *    private link (signed, one appointment) - see appointmentEmailScheduler.
 * 2. On /invoice/{token} the owner edits line items (add / remove / adjust)
 *    and a note, then sends it.
 * 3. The client gets an itemized invoice with a Pay button:
 *    - Stripe connected (Phase 4): our pay page, exact total + tips,
 *      marked paid automatically;
 *    - otherwise: the owner's own payment link (PayPal.me gets the exact
 *      amount) and/or their instructions (e.g. Interac e-Transfer);
 *      the owner marks it paid.
 */

// kind: "tax" lines are worked out from the owner's taxes; "payment" (a
// deposit already paid) comes off after tax (app/lib/taxes.ts).
export type InvoiceItem = { label: string; cents: number; kind?: "tax" | "payment" };

export type Invoice = {
  id: string;
  site_id: string;
  event_uid: string;
  items: InvoiceItem[];
  note: string | null;
  currency: string;
  total_cents: number;
  status: "draft" | "sent" | "paid";
  method: "stripe" | "link" | null;
  payment_id: string | null;
  sent_at: string | null;
  paid_at: string | null;
};

export const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");
const MAX_ITEMS = 20;

/* ---------- owner link ---------- */

export function invoiceUrl(siteId: string, eventUID: string) {
  return `${BASE_URL}/invoice/${encodeURIComponent(signToken({ action: "invoice", siteId, eventUID }))}`;
}

export function readInvoiceToken(token: string): { siteId: string; eventUID: string } | null {
  try {
    const t = verifyToken(token) as { action?: string; siteId?: string; eventUID?: string };
    return t?.action === "invoice" && t.siteId && t.eventUID ? { siteId: t.siteId, eventUID: t.eventUID } : null;
  } catch {
    return null;
  }
}

/* ---------- items ---------- */

export function cleanItems(value: unknown): InvoiceItem[] {
  if (!Array.isArray(value)) return [];
  return value
    // Tax lines are recalculated, never taken from the browser.
    .filter((v) => (v as InvoiceItem)?.kind !== "tax")
    .map((v) => ({
      label: String((v as InvoiceItem)?.label ?? "").replace(/\s+/g, " ").trim().slice(0, 80),
      cents: Math.round(Number((v as InvoiceItem)?.cents)),
      ...((v as InvoiceItem)?.kind === "payment" ? { kind: "payment" as const } : {}),
    }))
    .filter((i) => i.label && Number.isFinite(i.cents) && Math.abs(i.cents) <= 1_000_000)
    .slice(0, MAX_ITEMS);
}

export const totalOf = (items: InvoiceItem[]) => items.reduce((s, i) => s + i.cents, 0);

/* Starting point: service price, travel fee, and a paid deposit taken off. */
export function defaultItems(customer: CustomerConfig, row: Record<string, unknown>): InvoiceItem[] {
  const service = String(row.service ?? "Grooming");
  const pet = row.pet_name ? ` for ${row.pet_name}` : "";
  // Several services booked together: one line each.
  const parts = splitCombo(customer, service);
  const items: InvoiceItem[] = parts.length > 1
    ? parts.map((part, i) => ({ label: i === 0 ? `${part}${pet}` : part, cents: Math.round((servicePrice(customer, part).amount ?? 0) * 100) }))
    : [{ label: `${service}${pet}`, cents: Math.round((servicePrice(customer, service).amount ?? 0) * 100) }];
  const fee = Number(row.travel_fee);
  if (row.travel_fee != null && Number.isFinite(fee) && fee > 0) items.push({ label: "Travel fee", cents: Math.round(fee * 100) });
  // Shop items brought to the visit.
  for (const l of cleanLines(row.shop_items)) {
    items.push({ label: `${l.qty > 1 ? `${l.qty} × ` : ""}${l.name}`.slice(0, 80), cents: Math.round(l.total * 100) });
  }
  const deposit = activeDeposit(customer);
  const depositAmount = deposit ? parsePrice(deposit.label) : null;
  if (row.deposit_paid && depositAmount) items.push({ label: "Deposit already paid", cents: -Math.round(depositAmount * 100), kind: "payment" });
  return applyTaxes(items, cleanTaxes(customer.payments?.taxes)) as InvoiceItem[];
}

/* PayPal.me links can carry the amount; other links can't. */
export function ownLinkFor(link: string | null | undefined, cents: number): string | null {
  if (!link || !isHttpsUrl(link)) return null;
  const url = link.trim().replace(/\/+$/, "");
  if (/^https:\/\/(www\.)?paypal\.me\/[^/]+$/i.test(url)) return `${url}/${(cents / 100).toFixed(2)}`;
  return url;
}

/* The owner's own link: the invoice link if set, else their deposit link. */
export function ownerPaymentLink(customer: CustomerConfig): string | null {
  const own = customer.payments?.invoiceLink?.trim() || customer.deposit?.stripePaymentLink?.trim() || "";
  return isHttpsUrl(own) ? own : null;
}

/* ---------- storage ---------- */

export async function getInvoice(siteId: string, eventUID: string): Promise<Invoice | null> {
  const { data, error } = await getSupabase().from("invoices").select("*").eq("site_id", siteId).eq("event_uid", eventUID).maybeSingle();
  if (error) throw new Error(`invoices: ${error.message}`);
  const inv = data as Invoice | null;
  if (inv?.status === "sent" && inv.method === "stripe" && inv.payment_id) {
    // Paid through the pay page? Reflect it.
    const p = await getPayment(siteId, inv.payment_id).catch(() => null);
    if (p?.status === "paid") {
      await getSupabase().from("invoices").update({ status: "paid", paid_at: p.paid_at }).eq("id", inv.id);
      return { ...inv, status: "paid", paid_at: p.paid_at };
    }
  }
  return inv;
}

async function loadVisit(siteId: string, eventUID: string) {
  const supabase = getSupabase();
  const [{ data: site }, { data: row }] = await Promise.all([
    supabase.from("sites").select("data").eq("site_id", siteId).maybeSingle(),
    supabase.from("booking_appointments").select("*").eq("site_id", siteId).eq("event_uid", eventUID).maybeSingle(),
  ]);
  if (!site || !row) throw new Error("This visit wasn't found. It may have been cancelled.");
  return { customer: site.data as CustomerConfig, row: row as Record<string, unknown> };
}

export async function loadInvoicePage(token: string) {
  const t = readInvoiceToken(token);
  if (!t) return null;
  const { customer, row } = await loadVisit(t.siteId, t.eventUID);
  const invoice = await getInvoice(t.siteId, t.eventUID).catch(() => null);
  const account = await refreshAccount(t.siteId).catch(() => null);
  return {
    customer,
    row,
    invoice,
    items: invoice?.items?.length ? invoice.items : defaultItems(customer, row),
    // Only the payment methods the groomer chose (app/lib/payMethods.ts).
    stripe: allowsCardOnline(customer) && Boolean(account?.charges_enabled),
    currency: account?.currency ?? "usd",
    taxes: cleanTaxes(customer.payments?.taxes),
    ownLink: allowsOwnLink(customer) ? ownerPaymentLink(customer) : null,
    instructions: howToPay(customer),
  };
}

/* Save the owner's edits; optionally send to the client. */
export async function saveInvoice(token: string, input: { items: unknown; note: unknown; send: boolean }) {
  const t = readInvoiceToken(token);
  if (!t) throw new Error("This invoice link isn't valid.");
  const { customer, row } = await loadVisit(t.siteId, t.eventUID);
  // The owner's lines, plus tax worked out here (never trusted from the browser).
  const items = applyTaxes(cleanItems(input.items), cleanTaxes(customer.payments?.taxes)) as InvoiceItem[];
  if (!items.length) throw new Error("Add at least one item.");
  const total = totalOf(items);
  if (total < 0) throw new Error("The total can't be negative.");
  const note = String(input.note ?? "").trim().slice(0, 1000) || null;

  const existing = await getInvoice(t.siteId, t.eventUID);
  if (existing?.status === "paid") throw new Error("This invoice is already paid.");
  const account = await refreshAccount(t.siteId).catch(() => null);
  const currency = account?.currency ?? existing?.currency ?? "usd";

  const base = {
    site_id: t.siteId,
    event_uid: t.eventUID,
    items,
    note,
    currency,
    total_cents: total,
    updated_at: new Date().toISOString(),
  };
  const id = existing?.id ?? crypto.randomUUID();
  const supabase = getSupabase();
  const { error } = existing
    ? await supabase.from("invoices").update(base).eq("id", id)
    : await supabase.from("invoices").insert({ id, ...base, status: "draft" });
  if (error) throw new Error(`invoices: ${error.message}`);
  if (!input.send) return { id, status: existing?.status ?? "draft", total };

  // ---- send ----
  let payUrl: string | null = null;
  let method: Invoice["method"] = null;
  let paymentId: string | null = null;
  // A Pay link only for the online methods the groomer chose: Stripe with
  // "Card online", their own link with "My own payment link". Cash, card
  // reader and e-Transfer are written out as "How to pay" instead.
  if (allowsCardOnline(customer) && account?.charges_enabled && total >= 100) {
    const req = await createPaymentRequest(t.siteId, t.eventUID, total, currency);
    payUrl = req.url;
    paymentId = req.id;
    method = "stripe";
  } else if (allowsOwnLink(customer)) {
    payUrl = ownLinkFor(ownerPaymentLink(customer), total);
    method = payUrl ? "link" : null;
  }
  const instructions = howToPay(customer);
  if (!payUrl && !instructions && total > 0) {
    throw new Error("Choose how you get paid (Booking & payments → How you get paid) first.");
  }

  const email = invoiceEmail({
    customer,
    clientName: row.customer_name as string | null,
    petName: row.pet_name as string | null,
    service: String(row.service ?? "Grooming"),
    items,
    totalCents: total,
    currency,
    note,
    payUrl,
    instructions,
    exactAmountInLink: method === "stripe" || Boolean(payUrl && /paypal\.me/i.test(payUrl)),
  });
  const sender = (customer.businessName || "Your groomer").replace(/[\r\n"<>]/g, " ").trim().slice(0, 60) || "Your groomer";
  const replyTo = customer.email?.replyTo?.trim() || customer.contact?.email?.trim() || customer.email?.bookingNotifications?.trim();
  const { error: sendError } = await new Resend(process.env.RESEND_API_KEY!).emails.send(
    {
      from: `${sender} <booking@simplebookme.com>`,
      to: String(row.customer_email),
      ...(replyTo ? { replyTo } : {}),
      subject: email.subject,
      html: email.html,
      text: email.text,
      tags: [{ name: "category", value: "invoice" }],
    },
    { idempotencyKey: `invoice/${id}/${total}/${Date.now() - (Date.now() % 60_000)}` }
  );
  if (sendError) throw new Error("Couldn't send the email. Please try again.");
  await trackEmailUsage(t.siteId);

  await supabase
    .from("invoices")
    .update({ status: "sent", method, payment_id: paymentId, sent_at: new Date().toISOString() })
    .eq("id", id);
  return { id, status: "sent" as const, total, method };
}

export async function markInvoicePaid(token: string) {
  const t = readInvoiceToken(token);
  if (!t) throw new Error("This invoice link isn't valid.");
  const inv = await getInvoice(t.siteId, t.eventUID);
  if (!inv) throw new Error("Save the invoice first.");
  await getSupabase().from("invoices").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", inv.id);
}
