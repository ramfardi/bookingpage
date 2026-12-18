/*
 * Sales taxes on invoices (GST, PST, HST...), set by the owner in
 * Payments (customer.payments.taxes). They're added as their own invoice
 * lines, "GST (5%)", worked out from the services and fees, so totals,
 * emails, the pay page and Stripe all just add up the lines.
 * A deposit already paid is a payment, not a discount: it comes off
 * after tax. Pure, safe in the browser.
 */

export type Tax = { name: string; rate: number }; // rate in percent, e.g. 5
export type TaxedItem = { label: string; cents: number; kind?: "tax" | "payment" };

export const TAX_PRESETS: Tax[] = [
  { name: "GST", rate: 5 },
  { name: "PST", rate: 7 },
  { name: "HST", rate: 13 },
  { name: "QST", rate: 9.975 },
];

export function cleanTaxes(value: unknown): Tax[] {
  if (!Array.isArray(value)) return [];
  const out: Tax[] = [];
  for (const t of value) {
    const name = String((t as Tax)?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 20);
    const rate = Math.round(Number((t as Tax)?.rate) * 1000) / 1000;
    if (name && Number.isFinite(rate) && rate > 0 && rate <= 30) out.push({ name, rate });
    if (out.length >= 3) break;
  }
  return out;
}

export const isPaymentItem = (i: TaxedItem) => i.kind === "payment" || /^deposit already paid$/i.test(i.label.trim());

export const taxLabel = (t: Tax) => `${t.name} (${t.rate}%)`;

/* Charges, then one line per tax, then payments already made. */
export function applyTaxes<T extends TaxedItem>(items: T[], taxes: Tax[]): TaxedItem[] {
  const lines = items.filter((i) => i.kind !== "tax");
  const charges = lines.filter((i) => !isPaymentItem(i)).map((i) => ({ label: i.label, cents: i.cents }));
  const payments = lines.filter(isPaymentItem).map((i) => ({ label: i.label, cents: i.cents, kind: "payment" as const }));
  const taxable = Math.max(0, charges.reduce((s, i) => s + i.cents, 0));
  const taxLines = taxable
    ? taxes.map((t) => ({ label: taxLabel(t), cents: Math.round((taxable * t.rate) / 100), kind: "tax" as const }))
    : [];
  return [...charges, ...taxLines, ...payments];
}
