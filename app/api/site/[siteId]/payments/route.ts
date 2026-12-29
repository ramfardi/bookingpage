export const runtime = "nodejs";

import { allowsCardOnline } from "@/app/lib/payMethods";
import { trackEmailUsage } from "@/app/lib/emailUsage";
import { NextResponse } from "next/server";
import { SafeResend as Resend } from "@/app/lib/safeResend";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro, withEntitlements } from "@/app/lib/plan";
import { getSupabase } from "@/app/lib/supabase";
import { paymentRequestEmail } from "@/app/lib/email/appointmentEmails";
import {
  chargeNoShow,
  connectLink,
  createPaymentRequest,
  getClientCard,
  paymentsForVisits,
  refreshAccount,
  visitAmountCents,
} from "@/app/lib/payments";
import { invoiceUrl } from "@/app/lib/invoices";

/*
 * POST /api/site/{siteId}/payments  (edit token + owner session + Pro)
 *   { action: "connect" }                         -> { url } Stripe onboarding
 *   { action: "status" }                          -> connected account status
 *   { action: "visit", eventUID }                 -> payments + saved card for a visit
 *   { action: "request", eventUID, amountCents?, email?: boolean } -> { url }
 *   { action: "no_show", eventUID }               -> charge the saved card
 */

const noStore = { "Cache-Control": "no-store" };
const money = (cents: number, currency: string) =>
  `${currency.toLowerCase() === "eur" ? "€" : currency.toLowerCase() === "gbp" ? "£" : "$"}${(cents / 100).toFixed(2)}`;

export async function POST(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });

  const notPro = await requirePro(siteId, site.data, "clients");
  if (notPro) return NextResponse.json(notPro, { status: 402, headers: noStore });

  const body = await request.json().catch(() => null);
  const action = String(body?.action ?? "");

  // Connecting Stripe / checking status only needs the edit link.
  // Money actions also need the emailed-code owner session.
  if (!["connect", "status"].includes(action)) {
    let verified = false;
    try {
      verified = await ownerCanAccess(siteId);
    } catch (error) {
      console.error("Owner session check failed:", error);
    }
    if (!verified) {
      return NextResponse.json(
        { error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" },
        { status: 401, headers: noStore }
      );
    }
  }

  try {
    if (action === "connect") {
      const url = await connectLink(siteId, site.data.email?.bookingNotifications ?? null);
      return NextResponse.json({ url }, { headers: noStore });
    }

    if (action === "status") {
      const a = await refreshAccount(siteId);
      return NextResponse.json(
        { connected: Boolean(a), chargesEnabled: Boolean(a?.charges_enabled), detailsSubmitted: Boolean(a?.details_submitted), currency: a?.currency ?? null },
        { headers: noStore }
      );
    }

    const eventUID = String(body?.eventUID ?? "").trim();
    const { data: row } = await getSupabase()
      .from("booking_appointments")
      .select("*")
      .eq("site_id", siteId)
      .eq("event_uid", eventUID)
      .maybeSingle();
    if (!row) return NextResponse.json({ error: "Appointment not found." }, { status: 404, headers: noStore });

    const customer = await withEntitlements(siteId, site.data);

    if (action === "visit") {
      const [payments, card, account] = await Promise.all([
        paymentsForVisits(siteId, [eventUID]),
        getClientCard(siteId, row.customer_email).catch(() => null),
        refreshAccount(siteId).catch(() => null),
      ]);
      return NextResponse.json(
        {
          // Pay link / QR only if the groomer takes card payments online.
          chargesEnabled: allowsCardOnline(customer) && Boolean(account?.charges_enabled),
          currency: account?.currency ?? "usd",
          suggestedCents: visitAmountCents(customer, row),
          payments: payments.get(eventUID) ?? [],
          card: card ? { brand: card.brand, last4: card.last4 } : null,
          noShowFee: Number(customer.payments?.noShowFee) || null,
          invoiceUrl: invoiceUrl(siteId, eventUID),
        },
        { headers: noStore }
      );
    }

    if (action === "request") {
      if (!allowsCardOnline(customer)) {
        return NextResponse.json(
          { error: "Turn on \"Card online with SimpleBookMe\" in Booking & payments → How you get paid first." },
          { status: 400, headers: noStore }
        );
      }
      const account = await refreshAccount(siteId);
      if (!account?.charges_enabled) {
        return NextResponse.json({ error: "Connect your Stripe account in Billing first." }, { status: 400, headers: noStore });
      }
      const currency = account.currency ?? "usd";
      const amountCents = Math.round(Number(body?.amountCents ?? visitAmountCents(customer, row) ?? 0));
      const req = await createPaymentRequest(siteId, eventUID, amountCents, currency);

      if (body?.email === true) {
        const email = paymentRequestEmail({
          customer,
          clientName: row.customer_name,
          petName: row.pet_name,
          service: String(row.service ?? "appointment"),
          amountText: money(amountCents, currency),
          payUrl: req.url,
        });
        const sender = (customer.businessName || "Your groomer").replace(/[\r\n"<>]/g, " ").trim().slice(0, 60) || "Your groomer";
        const replyTo = customer.email?.replyTo?.trim() || customer.contact?.email?.trim() || customer.email?.bookingNotifications?.trim();
        const { error } = await new Resend(process.env.RESEND_API_KEY!).emails.send(
          {
            from: `${sender} <booking@simplebookme.com>`,
            to: row.customer_email,
            ...(replyTo ? { replyTo } : {}),
            subject: email.subject,
            html: email.html,
            text: email.text,
            tags: [{ name: "category", value: "payment_request" }],
          },
          { idempotencyKey: `pay-request/${req.id}` }
        );
        if (error) {
          console.error("Payment request email failed:", error);
          return NextResponse.json({ url: req.url, amountCents, emailed: false, error: "The link was created but the email failed. Show the QR code instead." }, { headers: noStore });
        }
      }
      if (body?.email === true) await trackEmailUsage(siteId);
      return NextResponse.json({ url: req.url, amountCents, currency, emailed: body?.email === true }, { headers: noStore });
    }

    if (action === "no_show") {
      const fee = Math.round((Number(customer.payments?.noShowFee) || 0) * 100);
      const r = await chargeNoShow(siteId, eventUID, row.customer_email, fee);
      return NextResponse.json({ ok: true, charged: money(r.amountCents, r.currency), card: r.card }, { headers: noStore });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Payments action failed:", action, message);
    const missing = /site_payment_accounts|appointment_payments|client_cards|does not exist/i.test(message);
    const connectOff = /signed up for Connect|connect/i.test(message) && /platform|Connect/.test(message) && action === "connect";
    const friendly = /^(Enter an amount|Connect Stripe|This client|Set your no-show|The card|The bank)/.test(message);
    return NextResponse.json(
      {
        error: friendly
          ? message
          : missing
            ? "Payments aren't set up yet (run supabase/phase4.sql)."
            : connectOff
              ? "Stripe Connect isn't turned on for SimpleBookMe yet."
              : "Something went wrong. Please try again.",
      },
      { status: friendly ? 400 : 500, headers: noStore }
    );
  }
}
