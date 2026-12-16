import type { CustomerConfig } from "./customerConfig";

/*
 * A service's price as a number, from the owner's price list
 * (pricing.items / pricing.rows). Prices are free text: "$85",
 * "From $80", "$60–$90", "85". We take the first amount; "From $80"
 * and ranges count as their lowest price. Pure, safe in the browser.
 */

const sameName = (a?: string | null, b?: string | null) =>
  (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

export function parsePrice(text?: string | null): number | null {
  const m = /(\d[\d,]*(?:\.\d+)?)/.exec(text ?? "");
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function servicePrice(
  config: Pick<CustomerConfig, "pricing"> | null | undefined,
  service: string | null | undefined
): { amount: number | null; text: string | null; approximate: boolean } {
  const item = config?.pricing?.items?.find((i) => sameName(i.label, service));
  const row = item ? null : config?.pricing?.rows?.find((r) => sameName(r.name, service));
  const text = (item?.price ?? row?.price ?? "").trim() || null;
  const amount = parsePrice(text);
  // "From $80", "$60–$90", "$80+": the real price may be higher.
  const approximate = Boolean(text && /from|\+|–|-|to\b|starting/i.test(text));
  return { amount, text, approximate };
}

/* Currency symbol: the mobile settings', else the first symbol in the price list, else "$". */
export function currencySymbol(config?: Pick<CustomerConfig, "pricing" | "mobile"> | null): string {
  const mobile = config?.mobile?.currency?.trim();
  if (mobile) return mobile.slice(0, 4);
  const prices = [
    ...(config?.pricing?.items ?? []).map((i) => i.price),
    ...(config?.pricing?.rows ?? []).map((r) => r.price),
  ];
  for (const p of prices) {
    const m = /[$€£¥₹]/.exec(p ?? "");
    if (m) return m[0];
  }
  return "$";
}
