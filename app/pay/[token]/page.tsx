import type { Metadata } from "next";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { confirmPaidSession, getPayment, readPayToken } from "@/app/lib/payments";
import PayForm from "./PayForm";
import { clientLanguage, langDir, pick } from "@/app/lib/i18n";
import { pay as payText } from "@/app/lib/i18n/text/pay";

/*
 * /pay/{token}: the client pays for an appointment (pay link / QR from
 * the groomer), choosing a tip. Checkout runs on the groomer's own
 * Stripe account. ?paid={session} = back from Stripe.
 */

export const metadata: Metadata = { title: "Payment", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const money = (cents: number, currency: string) =>
  `${currency === "eur" ? "€" : currency === "gbp" ? "£" : "$"}${(cents / 100).toFixed(2)}`;

export default async function PayPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ paid?: string }>;
}) {
  const { token: raw } = await params;
  const { paid } = await searchParams;
  const token = decodeURIComponent(raw);
  const t = readPayToken(token);

  // Right to left once we know the site is in Arabic.
  let dir: "ltr" | "rtl" = "ltr";
  const shell = (children: React.ReactNode) => (
    <main dir={dir} className="flex min-h-[80vh] items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border bg-white p-7 shadow-sm">{children}</div>
    </main>
  );

  if (!t) return shell(<p className="text-gray-700">This payment link isn&apos;t valid.</p>);

  if (paid) await confirmPaidSession(token, paid).catch((e) => console.error("Confirm paid failed:", e));

  const [payment, siteRes, apptRes] = await Promise.all([
    getPayment(t.siteId, t.paymentId),
    getSupabase().from("sites").select("data").eq("site_id", t.siteId).maybeSingle(),
    getSupabase().from("booking_appointments").select("service, pet_name, customer_name").eq("site_id", t.siteId).eq("event_uid", t.eventUID).maybeSingle(),
  ]);
  const customer = siteRes.data?.data as CustomerConfig | undefined;
  if (!payment || !customer) return shell(<p className="text-gray-700">This payment link isn&apos;t valid.</p>);

  const lang = clientLanguage(customer);
  dir = langDir(lang);
  const tx = pick(payText, lang);
  const business = customer.businessName || tx.yourGroomer;
  // Sent as an itemized invoice? Show the items.
  const { data: invoice } = await getSupabase()
    .from("invoices")
    .select("items, note")
    .eq("site_id", t.siteId)
    .eq("payment_id", payment.id)
    .maybeSingle();
  const items = (invoice?.items ?? []) as { label: string; cents: number }[];
  const service = apptRes.data?.service || tx.grooming;
  const pet = apptRes.data?.pet_name;

  if (payment.status === "paid") {
    return shell(
      <div className="text-center">
        <p className="text-4xl">✓</p>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{tx.paidTitle}</h1>
        <p className="mt-2 text-gray-600">
          {tx.paidText(
            money(payment.amount_cents + payment.tip_cents, payment.currency),
            business,
            payment.tip_cents > 0 ? money(payment.tip_cents, payment.currency) : ""
          )}
        </p>
      </div>
    );
  }

  return shell(
    <>
      <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">{business}</p>
      <h1 className="mt-1 text-2xl font-bold text-gray-900">
        {tx.forPet(String(service), pet ? String(pet) : "")}
      </h1>
      {items.length > 0 ? (
        <div className="mt-3 rounded-xl border p-3 text-sm">
          {items.map((i, n) => (
            <div key={n} className="flex justify-between py-0.5 text-gray-700">
              <span>{i.label}</span>
              <span>{i.cents < 0 ? "−" : ""}{money(Math.abs(i.cents), payment.currency)}</span>
            </div>
          ))}
          <div className="mt-1 flex justify-between border-t pt-1.5 font-semibold text-gray-900">
            <span>{tx.total}</span>
            <span>{money(payment.amount_cents, payment.currency)}</span>
          </div>
        </div>
      ) : (
        <p className="mt-1 text-gray-600">
          {tx.amount} <strong className="text-gray-900">{money(payment.amount_cents, payment.currency)}</strong>
        </p>
      )}
      <PayForm token={token} amountCents={payment.amount_cents} currency={payment.currency} lang={lang} />
      <p className="mt-5 text-center text-xs text-gray-500">
        {tx.secure(business)}
      </p>
    </>
  );
}
