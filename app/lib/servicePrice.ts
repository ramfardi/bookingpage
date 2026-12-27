import type { CustomerConfig, PricingItem } from "./customerConfig";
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

type Price = {
  amount: number | null;
  text: string | null;
  approximate: boolean;
  // On sale (a single service only): the price before the sale.
  originalText?: string | null;
  salePercent?: number;
};

type PriceConfig = Pick<CustomerConfig, "pricing"> & Partial<Pick<CustomerConfig, "entitlements">>;

/* Sales are Pro. Configs without plan details (server-side) honour them. */
export function salesAllowed(config: PriceConfig | null | undefined) {
  return !config?.entitlements || config.entitlements.tier === "pro";
}

const roundMoney = (n: number) => Math.round(n * 100) / 100;
const showMoney = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

/* The sale percent of a price-list item (0 = no sale). */
export function salePercent(
  config: PriceConfig | null | undefined,
  item?: Pick<PricingItem, "discountPercent" | "price"> | null
) {
  const p = Math.round(Number(item?.discountPercent ?? 0));
  if (!(p >= 1 && p <= 90) || !salesAllowed(config) || parsePrice(item?.price) === null) return 0;
  return p;
}

/* The sale choices offered to owners. */
export const SALE_OPTIONS = [5, 10, 15, 20, 25, 30, 35, 40, 50];

/* "From $115" at 20% off -> "From $92"; every amount in a range is reduced. */
export function salePriceText(text: string, percent: number) {
  return text.replace(/\d[\d,]*(?:\.\d+)?/g, (m) => {
    const n = Number(m.replace(/,/g, ""));
    return Number.isFinite(n) ? showMoney(roundMoney((n * (100 - percent)) / 100)) : m;
  });
}

export function servicePrice(
  config: PriceConfig | null | undefined,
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
  config: PriceConfig | null | undefined,
  service: string | null | undefined
): Price {
  const item = config?.pricing?.items?.find((i) => sameName(i.label, service));
  const row = item ? null : config?.pricing?.rows?.find((r) => sameName(r.name, service));
  const text = (item?.price ?? row?.price ?? "").trim() || null;
  const amount = parsePrice(text);
  // "From $80", "$60–$90", "$80+": the real price may be higher.
  // "From $115"; also the starter prices of pet sites in other client languages.
  const approximate = Boolean(text && /from|\+|–|-|to\b|starting|desde|a partir|\bab\b|à partir|dès/i.test(text));
  const sale = salePercent(config, item);
  if (sale && text && amount !== null) {
    return {
      amount: roundMoney((amount * (100 - sale)) / 100),
      text: salePriceText(text, sale),
      approximate,
      originalText: text,
      salePercent: sale,
    };
  }
  return { amount, text, approximate };
}

/*
 * Currency codes and Arabic abbreviations typed in prices ("AED 150",
 * "150 ر.س"): Gulf and Arab currencies plus the usual codes.
 */
const CURRENCY_WORD = /\b(AED|SAR|QAR|OMR|KWD|BHD|EGP|JOD|MAD|TND|IQD|USD|CAD|EUR|GBP)\b|د\.إ|ر\.س|ر\.ق|ر\.ع|د\.ك|د\.ب|ج\.م|د\.أ/;

/* A symbol that ends in a letter ("AED", "ر.س") gets a space before the amount: "AED 300". */
const spaced = (s: string) => (/[A-Za-z؀-ۿ]$/.test(s) ? `${s} ` : s);

/* Currency symbol: the mobile settings', else the first symbol in the price list, else "$". */
export function currencySymbol(config?: Pick<CustomerConfig, "pricing" | "mobile"> | null): string {
  const chosen = config?.pricing?.currency?.trim();
  if (chosen) return spaced(chosen.slice(0, 4));
  const mobile = config?.mobile?.currency?.trim();
  if (mobile) return spaced(mobile.slice(0, 4));
  const prices = [
    ...(config?.pricing?.items ?? []).map((i) => i.price),
    ...(config?.pricing?.rows ?? []).map((r) => r.price),
  ];
  for (const p of prices) {
    const m = /[$€£¥₹]/.exec(p ?? "");
    if (m) return m[0];
    const w = CURRENCY_WORD.exec(p ?? "");
    if (w) return spaced(w[0]);
  }
  return "$";
}

/* ---------------- switching the site's currency (Arabic sites) ---------------- */

const CURRENCY_TOKEN = /[$€£]|(?<![A-Za-z])(?:AED|SAR|QAR|OMR|KWD|BHD|EGP|JOD|MAD|TND|IQD|USD|CAD|EUR|GBP|AUD|NZD)(?![A-Za-z])|د\.إ|ر\.س|ر\.ق|ر\.ع|د\.ك|د\.ب|ج\.م|د\.أ/g;

/*
 * "From $115" -> "From AED 115", "$60–$90" -> "AED 60–AED 90", "150 ر.س"
 * -> "150 SAR", a bare "120" -> "AED 120". Text without a number ("Ask
 * us") stays as it is. Only the currency changes, never the amount.
 */
export function withCurrency(price: string | null | undefined, code: string): string {
  const text = String(price ?? "");
  if (!/\d/.test(text)) return text;
  if (text.match(CURRENCY_TOKEN)) {
    // A space between the code and the amount, on whichever side it is.
    return text.replace(CURRENCY_TOKEN, (_m, at: number, all: string) => {
      const before = at > 0 && /\d/.test(all[at - 1]) ? " " : "";
      const after = /\s*\d/.test(all.slice(at + _m.length, at + _m.length + 1)) ? " " : "";
      return `${before}${code}${after}`;
    }).replace(/ {2,}/g, " ");
  }
  return text.replace(/\d/, (d) => `${code} ${d}`);
}

/* The site's currency code, when its prices use one of `codes` ("AED 120" -> "AED"). */
export function siteCurrencyCode(config: Pick<CustomerConfig, "pricing" | "mobile"> | null | undefined, codes: string[]): string {
  const saved = config?.pricing?.currency;
  if (saved && codes.includes(saved)) return saved;
  const sym = currencySymbol(config).trim();
  return codes.includes(sym) ? sym : "";
}

/* One choice updates every price on the site: services, travel fee, estimate. */
export function applySiteCurrency<C extends Pick<CustomerConfig, "pricing" | "mobile" | "petQuote">>(config: C, code: string): C {
  return {
    ...config,
    pricing: {
      ...config.pricing,
      currency: code,
      items: config.pricing?.items?.map((i) => ({ ...i, price: withCurrency(i.price, code) })),
      rows: config.pricing?.rows?.map((r) => ({ ...r, price: withCurrency(r.price, code) })),
    },
    ...(config.mobile ? { mobile: { ...config.mobile, currency: code } } : {}),
    ...(config.petQuote ? { petQuote: { ...config.petQuote, currency: code } } : {}),
  } as C;
}
