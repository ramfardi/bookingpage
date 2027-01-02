/*
 * Canadian sales taxes for the sales tax report (editor -> 💰 Earnings,
 * Canada only). Pure, safe in the browser.
 *
 * - Province: chosen by the groomer (customer.accounting.province).
 *   Groomers using the editor in French default to Quebec (GST + QST).
 * - Tax collected comes from the tax lines on invoices ("GST (5%)"), so the
 *   report matches what clients were actually charged. Each line is sorted
 *   by its name: GST/TPS, HST/TVH, QST/TVQ, PST/RST/TVP.
 * - GST/HST and QST paid on expenses are input tax credits (ITCs / ITRs)
 *   that come off what you owe. PST can't be claimed back.
 * Rates as of 2026 (Nova Scotia HST 14% since April 2025).
 */

export type TaxKind = "GST" | "HST" | "QST" | "PST";

export type Province = { code: string; name: string; taxes: { kind: TaxKind; name: string; rate: number }[] };

export const PROVINCES: Province[] = [
  { code: "AB", name: "Alberta", taxes: [{ kind: "GST", name: "GST", rate: 5 }] },
  { code: "BC", name: "British Columbia", taxes: [{ kind: "GST", name: "GST", rate: 5 }, { kind: "PST", name: "PST", rate: 7 }] },
  { code: "MB", name: "Manitoba", taxes: [{ kind: "GST", name: "GST", rate: 5 }, { kind: "PST", name: "RST", rate: 7 }] },
  { code: "NB", name: "New Brunswick", taxes: [{ kind: "HST", name: "HST", rate: 15 }] },
  { code: "NL", name: "Newfoundland and Labrador", taxes: [{ kind: "HST", name: "HST", rate: 15 }] },
  { code: "NS", name: "Nova Scotia", taxes: [{ kind: "HST", name: "HST", rate: 14 }] },
  { code: "NT", name: "Northwest Territories", taxes: [{ kind: "GST", name: "GST", rate: 5 }] },
  { code: "NU", name: "Nunavut", taxes: [{ kind: "GST", name: "GST", rate: 5 }] },
  { code: "ON", name: "Ontario", taxes: [{ kind: "HST", name: "HST", rate: 13 }] },
  { code: "PE", name: "Prince Edward Island", taxes: [{ kind: "HST", name: "HST", rate: 15 }] },
  { code: "QC", name: "Quebec", taxes: [{ kind: "GST", name: "GST", rate: 5 }, { kind: "QST", name: "QST", rate: 9.975 }] },
  { code: "SK", name: "Saskatchewan", taxes: [{ kind: "GST", name: "GST", rate: 5 }, { kind: "PST", name: "PST", rate: 6 }] },
  { code: "YT", name: "Yukon", taxes: [{ kind: "GST", name: "GST", rate: 5 }] },
];

export const provinceOf = (code: unknown): Province | null => PROVINCES.find((p) => p.code === code) ?? null;

/* The kind of tax an invoice line is, from its name ("TPS (5%)" -> GST). */
export function taxKind(label: string): TaxKind | null {
  const s = label.toLowerCase();
  if (/\b(hst|tvh)\b/.test(s)) return "HST";
  if (/\b(qst|tvq)\b/.test(s)) return "QST";
  if (/\b(gst|tps)\b/.test(s)) return "GST";
  if (/\b(pst|rst|tvp)\b/.test(s)) return "PST";
  return null;
}

/* The province for the report: the groomer's choice, else Quebec for French editors, else none (they choose). */
export function reportProvince(accounting: { province?: string } | undefined, ownerLanguage: string): string | null {
  if (provinceOf(accounting?.province)) return accounting!.province!;
  return ownerLanguage === "fr" ? "QC" : null;
}

/* Does the province have this kind of tax? GST and HST share one federal return. */
export const federalKind = (p: Province): "GST" | "HST" => (p.taxes.some((t) => t.kind === "HST") ? "HST" : "GST");
