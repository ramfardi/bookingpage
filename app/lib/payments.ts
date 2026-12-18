import "server-only";

import Stripe from "stripe";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { signToken, verifyToken } from "@/app/lib/bookingTokens";
import { servicePrice } from "@/app/lib/servicePrice";

/*
 * Card payments for groomers, through Stripe Connect (Standard accounts):
 * each groomer connects their OWN Stripe account; payments, refunds and
 * disputes live there. SimpleBookMe takes no cut (PLATFORM_FEE_PERCENT,
 * default 0, can change later).
 *
 *  - Payment request: a pay link / QR for an appointment. The client
 *    picks a tip and pays on Stripe Checkout (on the groomer's account).
 *  - Card on file: after requesting a booking, the client can save a card
 *    (Checkout "setup" mode); the groomer can then charge a no-show fee.
 *
 * Tables: site_payment_accounts, appointment_payments, client_cards
 * (supabase/phase4.sql).
 */

export const PAYMENT_KIND = "appointment-payment";
export const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");

let client: Stripe | null = null;
export function stripe(): Stripe {
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY!);
  return client;
}

/* SimpleBookMe's cut, in cents (0 unless PLATFORM_FEE_PERCENT is set). */
export function platformFeeCents(amountCents: number): number {
  const pct = Number(process.env.PLATFORM_FEE_PERCENT ?? 0);
  if (!Number.isFinite(pct) || pct <= 0) return 0;
  return Math.round((amountCents * Math.min(pct, 20)) / 100);
}
const feeParams = (amountCents: number) => {
  const fee = platformFeeCents(amountCents);
  return fee > 0 ? { application_fee_amount: fee } : {};
};

/* ---------------- connected account ---------------- */

export type PaymentAccount = {
  site_id: string;
  stripe_account_id: string;
  charges_enabled: boolean;
  details_submitted: boolean;
  currency: string | null;
};

export async function getPaymentAccount(siteId: string): Promise<PaymentAccount | null> {
  const { data, error } = await getSupabase().from("site_payment_accounts").select("*").eq("site_id", siteId).maybeSingle();
  if (error) throw new Error(`site_payment_accounts: ${error.message}`);
  return (data as PaymentAccount | null) ?? null;
}

/* Start (or resume) Stripe onboarding; returns the Stripe URL to open. */
export async function connectLink(siteId: string, email?: string | null): Promise<string> {
  let account = await getPaymentAccount(siteId);
  if (!account) {
    const created = await stripe().accounts.create({ type: "standard", ...(email ? { email } : {}), metadata: { siteId } });
    const row = { site_id: siteId, stripe_account_id: created.id, charges_enabled: false, details_submitted: false, currency: null };
    const { error } = await getSupabase().from("site_payment_accounts").insert(row);
    if (error) throw new Error(`site_payment_accounts: ${error.message}`);
    account = row;
  }
  const link = await stripe().accountLinks.create({
    account: account.stripe_account_id,
    type: "account_onboarding",
    // Expired link: the owner starts again from the editor (needs the edit link).
    refresh_url: `${BASE_URL}/billing/done?status=connect-expired`,
    return_url: `${BASE_URL}/billing/done?status=connected&site=${encodeURIComponent(siteId)}`,
  });
  return link.url;
}

/* Re-read the account from Stripe (can it take payments yet?). */
export async function refreshAccount(siteId: string): Promise<PaymentAccount | null> {
  const account = await getPaymentAccount(siteId);
  if (!account) return null;
  const a = await stripe().accounts.retrieve(account.stripe_account_id);
  const next = {
    charges_enabled: Boolean(a.charges_enabled),
    details_submitted: Boolean(a.details_submitted),
    currency: a.default_currency ?? null,
  };
  await getSupabase().from("site_payment_accounts").update({ ...next, updated_at: new Date().toISOString() }).eq("site_id", siteId);
  return { ...account, ...next };
}

/* ---------------- payment requests (pay link + tips) ---------------- */

export type AppointmentPayment = {
  id: string;
  site_id: string;
  event_uid: string;
  kind: "service" | "no_show";
  amount_cents: number;
  tip_cents: number;
  currency: string;
  status: "pending" | "paid" | "failed";
  checkout_session_id: string | null;
  payment_intent_id: string | null;
  paid_at: string | null;
};

export const TIP_PERCENTS = [0, 10, 15, 20];

/* What the visit costs: listed price + travel fee (cents), or null. */
export function visitAmountCents(customer: CustomerConfig, row: { service?: string | null; travel_fee?: unknown }): number | null {
  const price = servicePrice(customer, row.service ?? "").amount;
  if (price === null) return null;
  const fee = Number(row.travel_fee);
  return Math.round((price + (row.travel_fee != null && Number.isFinite(fee) ? fee : 0)) * 100);
}

export async function createPaymentRequest(siteId: string, eventUID: string, amountCents: number, currency: string) {
  if (!Number.isInteger(amountCents) || amountCents < 100 || amountCents > 500_000) {
    throw new Error("Enter an amount between 1 and 5,000.");
  }
  const id = crypto.randomUUID();
  const { error } = await getSupabase().from("appointment_payments").insert({
    id,
    site_id: siteId,
    event_uid: eventUID,
    kind: "service",
    amount_cents: amountCents,
    tip_cents: 0,
    currency,
    status: "pending",
  });
  if (error) throw new Error(`appointment_payments: ${error.message}`);
  const token = signToken({ action: "pay", siteId, paymentId: id, eventUID });
  return { id, url: `${BASE_URL}/pay/${encodeURIComponent(token)}` };
}

export function readPayToken(token: string): { siteId: string; paymentId: string; eventUID: string } | null {
  try {
    const t = verifyToken(token) as { action?: string; siteId?: string; paymentId?: string; eventUID?: string };
    return t?.action === "pay" && t.siteId && t.paymentId && t.eventUID
      ? { siteId: t.siteId, paymentId: t.paymentId, eventUID: t.eventUID }
      : null;
  } catch {
    return null;
  }
}

export async function getPayment(siteId: string, id: string): Promise<AppointmentPayment | null> {
  const { data } = await getSupabase().from("appointment_payments").select("*").eq("site_id", siteId).eq("id", id).maybeSingle();
  return (data as AppointmentPayment | null) ?? null;
}

/* Stripe Checkout on the groomer's account: service + optional tip. */
export async function checkoutForPayment(token: string, tipCents: number) {
  const t = readPayToken(token);
  if (!t) throw new Error("This payment link is invalid.");
  const payment = await getPayment(t.siteId, t.paymentId);
  if (!payment) throw new Error("This payment link is invalid.");
  if (payment.status === "paid") throw new Error("This has already been paid. Thank you!");
  const account = await getPaymentAccount(t.siteId);
  if (!account?.charges_enabled) throw new Error("Online payment isn't available right now. Please pay the business directly.");

  const tip = Math.max(0, Math.min(Math.round(tipCents), payment.amount_cents)); // tip up to 100%
  const { data: appt } = await getSupabase()
    .from("booking_appointments")
    .select("service, pet_name")
    .eq("site_id", t.siteId)
    .eq("event_uid", t.eventUID)
    .maybeSingle();
  const name = [appt?.service || "Grooming", appt?.pet_name ? `for ${appt.pet_name}` : ""].filter(Boolean).join(" ");

  const session = await stripe().checkout.sessions.create(
    {
      mode: "payment",
      line_items: [
        { quantity: 1, price_data: { currency: payment.currency, unit_amount: payment.amount_cents, product_data: { name } } },
        ...(tip > 0 ? [{ quantity: 1, price_data: { currency: payment.currency, unit_amount: tip, product_data: { name: "Tip" } } }] : []),
      ],
      payment_intent_data: { ...feeParams(payment.amount_cents + tip), metadata: { kind: PAYMENT_KIND, paymentId: payment.id, siteId: t.siteId } },
      metadata: { kind: PAYMENT_KIND, paymentId: payment.id, siteId: t.siteId, tipCents: String(tip) },
      success_url: `${BASE_URL}/pay/${encodeURIComponent(token)}?paid={CHECKOUT_SESSION_ID}`,
      cancel_url: `${BASE_URL}/pay/${encodeURIComponent(token)}`,
    },
    { stripeAccount: account.stripe_account_id }
  );
  await getSupabase().from("appointment_payments").update({ checkout_session_id: session.id }).eq("id", payment.id);
  return session.url!;
}

/* Mark paid from a completed Checkout Session (success page or Connect webhook). */
export async function markPaidFromSession(session: Stripe.Checkout.Session) {
  if (session.metadata?.kind !== PAYMENT_KIND || session.payment_status !== "paid") return false;
  const paymentId = session.metadata.paymentId;
  const tip = Math.max(0, Math.round(Number(session.metadata.tipCents) || 0));
  await getSupabase()
    .from("appointment_payments")
    .update({
      status: "paid",
      tip_cents: tip,
      payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null,
      paid_at: new Date().toISOString(),
    })
    .eq("id", paymentId)
    .neq("status", "paid");
  return true;
}

export async function confirmPaidSession(token: string, sessionId: string) {
  const t = readPayToken(token);
  const account = t ? await getPaymentAccount(t.siteId) : null;
  if (!t || !account) return false;
  const session = await stripe().checkout.sessions.retrieve(sessionId, { stripeAccount: account.stripe_account_id });
  if (session.metadata?.paymentId !== t.paymentId) return false;
  return markPaidFromSession(session);
}

/* ---------------- card on file + no-show fee ---------------- */

export type ClientCard = {
  site_id: string;
  client_email: string;
  stripe_customer_id: string;
  payment_method_id: string;
  brand: string | null;
  last4: string | null;
};

export async function saveCardCheckout(siteId: string, email: string, name?: string | null) {
  const account = await getPaymentAccount(siteId);
  if (!account?.charges_enabled) throw new Error("Saving a card isn't available for this business.");
  const opts = { stripeAccount: account.stripe_account_id };
  const existing = await stripe().customers.list({ email, limit: 1 }, opts);
  const customer = existing.data[0] ?? (await stripe().customers.create({ email, ...(name ? { name } : {}) }, opts));
  const token = signToken({ action: "card", siteId, email });
  const session = await stripe().checkout.sessions.create(
    {
      mode: "setup",
      customer: customer.id,
      currency: account.currency ?? "usd",
      payment_method_types: ["card"],
      metadata: { kind: "card-on-file", siteId, email },
      success_url: `${BASE_URL}/pay/card/${encodeURIComponent(token)}?session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${BASE_URL}/pay/card/${encodeURIComponent(token)}?cancelled=1`,
    },
    opts
  );
  return session.url!;
}

export async function completeSaveCard(token: string, sessionId: string): Promise<ClientCard | null> {
  let t: { action?: string; siteId?: string; email?: string };
  try {
    t = verifyToken(token) as typeof t;
  } catch {
    return null;
  }
  if (t.action !== "card" || !t.siteId || !t.email) return null;
  const account = await getPaymentAccount(t.siteId);
  if (!account) return null;
  const opts = { stripeAccount: account.stripe_account_id };
  const session = await stripe().checkout.sessions.retrieve(sessionId, { expand: ["setup_intent.payment_method"] }, opts);
  const si = session.setup_intent as Stripe.SetupIntent | null;
  const pm = si?.payment_method as Stripe.PaymentMethod | null;
  if (session.status !== "complete" || !si || !pm || typeof session.customer !== "string") return null;
  const card: ClientCard = {
    site_id: t.siteId,
    client_email: t.email.toLowerCase(),
    stripe_customer_id: session.customer,
    payment_method_id: pm.id,
    brand: pm.card?.brand ?? null,
    last4: pm.card?.last4 ?? null,
  };
  await getSupabase().from("client_cards").upsert({ ...card, updated_at: new Date().toISOString() }, { onConflict: "site_id,client_email" });
  return card;
}

export async function getClientCard(siteId: string, email: string): Promise<ClientCard | null> {
  const { data } = await getSupabase()
    .from("client_cards")
    .select("*")
    .eq("site_id", siteId)
    .eq("client_email", email.trim().toLowerCase())
    .maybeSingle();
  return (data as ClientCard | null) ?? null;
}

/* Charge the saved card a no-show fee (off-session). */
export async function chargeNoShow(siteId: string, eventUID: string, clientEmail: string, amountCents: number) {
  const account = await getPaymentAccount(siteId);
  if (!account?.charges_enabled) throw new Error("Connect Stripe in Billing first.");
  const card = await getClientCard(siteId, clientEmail);
  if (!card) throw new Error("This client hasn't saved a card.");
  if (!Number.isInteger(amountCents) || amountCents < 100) throw new Error("Set your no-show fee first.");
  const currency = account.currency ?? "usd";
  const id = crypto.randomUUID();
  try {
    const pi = await stripe().paymentIntents.create(
      {
        amount: amountCents,
        currency,
        customer: card.stripe_customer_id,
        payment_method: card.payment_method_id,
        off_session: true,
        confirm: true,
        description: "No-show fee",
        ...feeParams(amountCents),
        metadata: { kind: "no-show", siteId, eventUID },
      },
      { stripeAccount: account.stripe_account_id, idempotencyKey: `no-show/${siteId}/${eventUID}` }
    );
    await getSupabase().from("appointment_payments").insert({
      id,
      site_id: siteId,
      event_uid: eventUID,
      kind: "no_show",
      amount_cents: amountCents,
      tip_cents: 0,
      currency,
      status: pi.status === "succeeded" ? "paid" : "failed",
      payment_intent_id: pi.id,
      paid_at: pi.status === "succeeded" ? new Date().toISOString() : null,
    });
    if (pi.status !== "succeeded") throw new Error("The bank asked the client to approve this charge. Send them a payment link instead.");
    return { amountCents, currency, card: `${card.brand ?? "card"} •••• ${card.last4 ?? ""}`.trim() };
  } catch (error) {
    const e = error as { code?: string; message?: string };
    if (e.code === "authentication_required" || e.code === "card_declined") {
      throw new Error(
        e.code === "card_declined"
          ? "The card was declined. Send the client a payment link instead."
          : "The bank asked the client to approve this charge. Send them a payment link instead."
      );
    }
    throw error;
  }
}

/* Paid amounts per visit, for Clients / Upcoming. Missing table = none. */
export async function paymentsForVisits(siteId: string, eventUIDs: string[]) {
  if (!eventUIDs.length) return new Map<string, AppointmentPayment[]>();
  const { data, error } = await getSupabase()
    .from("appointment_payments")
    .select("*")
    .eq("site_id", siteId)
    .in("event_uid", eventUIDs)
    .eq("status", "paid");
  const map = new Map<string, AppointmentPayment[]>();
  if (error) return map;
  for (const p of (data ?? []) as AppointmentPayment[]) map.set(p.event_uid, [...(map.get(p.event_uid) ?? []), p]);
  return map;
}
