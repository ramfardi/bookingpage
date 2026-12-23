import type { Metadata } from "next";

import { loadInvoicePage } from "@/app/lib/invoices";
import InvoiceEditor from "./InvoiceEditor";

/*
 * /invoice/{token}: the owner reviews the invoice for one visit (link in
 * the "review the invoice" email at the end of the appointment, or from
 * the editor), edits items and sends it to the client.
 */

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function InvoicePage({ params }: { params: Promise<{ token: string }> }) {
  const { token: raw } = await params;
  const token = decodeURIComponent(raw);
  let data: Awaited<ReturnType<typeof loadInvoicePage>> = null;
  let error = "";
  try {
    data = await loadInvoicePage(token);
  } catch (e) {
    error = e instanceof Error ? e.message : "Couldn't load this invoice.";
  }

  if (!data) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-gray-50 px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border bg-white p-7 text-gray-700 shadow-sm">
          {error || "This invoice link isn't valid."}
        </div>
      </main>
    );
  }

  const { customer, row, invoice, items, stripe, currency, ownLink, instructions, taxes } = data;
  const when = new Date(String(row.appointment_at)).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...(customer.timeZone ? { timeZone: customer.timeZone } : {}),
  });

  return (
    <main className="min-h-[80vh] bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">{customer.businessName}</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">Invoice</h1>
        <p className="mt-1 text-gray-600">
          {String(row.customer_name || row.customer_email)}
          {row.pet_name ? ` · ${String(row.pet_name)}` : ""} · {String(row.service)} · {when}
        </p>

        <InvoiceEditor
          token={token}
          initialItems={items}
          taxes={taxes}
          initialNote={invoice?.note ?? ""}
          status={invoice?.status ?? "draft"}
          currency={currency}
          clientEmail={String(row.customer_email)}
          payWith={
            stripe
              ? "A Pay button to your Stripe pay page: exact total, tips, marked paid automatically."
              : ownLink
                ? `A Pay button to your payment link (${ownLink.replace(/^https:\/\//, "")})${/paypal\.me/i.test(ownLink) ? " with the exact amount" : "; the email asks the client to enter the total"}.`
                : instructions
                  ? "No payment link (you didn't choose an online method). The invoice tells them how to pay:"
                  : null
          }
          instructions={instructions}
        />
      </div>
    </main>
  );
}
