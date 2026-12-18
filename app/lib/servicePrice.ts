import type { CustomerConfig } from "./customerConfig";
import { splitCombo } from "./serviceCombo";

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

type Price = { amount: number | null; text: string | null; approximate: boolean };

export function servicePrice(
  config: Pick<CustomerConfig, "pricing"> | null | undefined,
  service: string | null | undefined
): Price {
  // Several services booked together: their prices add up. A part
  // without a price makes the total approximate.
  const parts = splitCombo(config, service);
  if (parts.length > 1) {
    const prices = parts.map((p) => singlePrice(config, p));
    const known = prices.filter((p) => p.amount !== null);
    if (!known.length) return { amount: null, text: null, approximate: false };
    const amount = Math.round(known.reduce((s, p) => s + (p.amount ?? 0), 0) * 100) / 100;
    const approximate = known.length < prices.length || prices.some((p) => p.approximate);
    const sym = currencySymbol(config as Pick<CustomerConfig, "pricing" | "mobile">);
    const shown = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
    return { amount, text: `${approximate ? "From " : ""}${sym}${shown}`, approximate };
  }
  return singlePrice(config, service);
}

function singlePrice(
  config: Pick<CustomerConfig, "pricing"> | null | undefined,
  service: string | null | undefined
): Price {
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
