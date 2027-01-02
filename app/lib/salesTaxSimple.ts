import { PROVINCES, provinceOf } from "./canadaTax";

/*
 * Simple sales tax estimate (editor -> 💰 Earnings -> Sales tax). The groomer
 * only chooses where they're based; the tax is worked out from their
 * earnings and expenses with that place's rates, which are shown and can be
 * changed (rates change). Pure, safe in the browser.
 *
 * - Canada: by province (GST/HST, QST, PST; app/lib/canadaTax.ts).
 * - Elsewhere: a country preset (UK, Ireland, Australia, New Zealand, South
 *   Africa: VAT/GST; United States: sales tax, set your own rate), or
 *   "Somewhere else" with a rate of your own.
 * - Sales: services, travel fees and shop items (tips and amounts added by
 *   hand aren't taxed). "My prices include tax": the tax is the part already
 *   inside the price.
 * - Tax in expenses: estimated from expenses in taxable categories (not
 *   insurance or bank fees), for taxes you can claim back (not PST or US
 *   sales tax). Expenses are entered taxes included.
 * It's an estimate to plan with, not a tax return.
 */

export type SimpleRate = { name: string; rate: number; recoverable: boolean };

export type TaxRegion = "canada" | "english" | "latam" | "europe" | "other";

export type TaxPlace = {
  code: string; // "CA-QC", "GB", "MX", "FR", "OTHER"...
  name: string; // English; the editor translates it
  region?: TaxRegion; // groups the list (Canada provinces: "canada")
  rates: SimpleRate[];
  note?: string; // registration threshold and the like
  includeTax?: boolean; // prices usually include tax there
};

const CA_NOTE = "You only charge GST/HST once you're registered (required above $30,000 in sales over four quarters).";

export const CANADA_PLACES: TaxPlace[] = PROVINCES.map((p) => ({
  code: `CA-${p.code}`,
  name: p.name,
  rates: p.taxes.map((t) => ({ name: t.name, rate: t.rate, recoverable: t.kind !== "PST" })),
  note: p.code === "QC" ? `${CA_NOTE} QST registration follows the same $30,000 rule.` : CA_NOTE,
}));

export const COUNTRY_PLACES: TaxPlace[] = [
  { code: "GB", name: "United Kingdom", rates: [{ name: "VAT", rate: 20, recoverable: true }], includeTax: true, note: "You only charge VAT once you're VAT-registered (required above £90,000 in taxable sales a year)." },
  { code: "IE", name: "Ireland", rates: [{ name: "VAT", rate: 23, recoverable: true }], includeTax: true, note: "You only charge VAT once you're registered (required above the services threshold)." },
  { code: "AU", name: "Australia", rates: [{ name: "GST", rate: 10, recoverable: true }], includeTax: true, note: "You only charge GST once you're registered (required above $75,000 in turnover a year)." },
  { code: "NZ", name: "New Zealand", rates: [{ name: "GST", rate: 15, recoverable: true }], includeTax: true, note: "You only charge GST once you're registered (required above $60,000 in sales a year)." },
  { code: "ZA", name: "South Africa", rates: [{ name: "VAT", rate: 15, recoverable: true }], includeTax: true, note: "You only charge VAT once you're a registered vendor (required above R1 million in sales a year)." },
  { code: "US", name: "United States", rates: [{ name: "Sales tax", rate: 0, recoverable: false }], note: "Pet grooming is taxed in only some states and cities. If you charge sales tax, enter your state + local rate." },

  // Latin America and Spain (the Spanish site). Consumer prices usually include IVA.
  { code: "MX", name: "Mexico", region: "latam", rates: [{ name: "IVA", rate: 16, recoverable: true }], includeTax: true, note: "In the northern and southern border regions the IVA rate can be 8%: change it here if that's you." },
  { code: "PR", name: "Puerto Rico", region: "latam", rates: [{ name: "IVU", rate: 11.5, recoverable: false }], note: "IVU: 10.5% state + 1% municipal, usually added on top of the price." },
  { code: "CO", name: "Colombia", region: "latam", rates: [{ name: "IVA", rate: 19, recoverable: true }], includeTax: true, note: "You only charge IVA if you're responsible for IVA (small businesses under the threshold usually aren't)." },
  { code: "CL", name: "Chile", region: "latam", rates: [{ name: "IVA", rate: 19, recoverable: true }], includeTax: true },
  { code: "CR", name: "Costa Rica", region: "latam", rates: [{ name: "IVA", rate: 13, recoverable: true }], includeTax: true },
  { code: "PA", name: "Panama", region: "latam", rates: [{ name: "ITBMS", rate: 7, recoverable: true }], includeTax: true },
  { code: "PE", name: "Peru", region: "latam", rates: [{ name: "IGV", rate: 18, recoverable: true }], includeTax: true },
  { code: "DO", name: "Dominican Republic", region: "latam", rates: [{ name: "ITBIS", rate: 18, recoverable: true }], includeTax: true },
  { code: "AR", name: "Argentina", region: "latam", rates: [{ name: "IVA", rate: 21, recoverable: true }], includeTax: true, note: "Monotributo taxpayers don't charge IVA: set the rate to 0% if that's you." },
  { code: "EC", name: "Ecuador", region: "latam", rates: [{ name: "IVA", rate: 15, recoverable: true }], includeTax: true },
  { code: "GT", name: "Guatemala", region: "latam", rates: [{ name: "IVA", rate: 12, recoverable: true }], includeTax: true },
  { code: "UY", name: "Uruguay", region: "latam", rates: [{ name: "IVA", rate: 22, recoverable: true }], includeTax: true },
  { code: "ES", name: "Spain", region: "europe", rates: [{ name: "VAT", rate: 21, recoverable: true }], includeTax: true },

  // France (the French site, with Quebec above).
  { code: "FR", name: "France", region: "europe", rates: [{ name: "VAT", rate: 20, recoverable: true }], includeTax: true, note: "Under the VAT exemption for small businesses (franchise en base), you don't charge VAT: set the rate to 0%." },

  { code: "OTHER", name: "Somewhere else", region: "other", rates: [{ name: "Sales tax", rate: 0, recoverable: true }], note: "Enter the sales tax or VAT rate you charge, if any." },
];

export const placeOf = (code: unknown): TaxPlace | null =>
  [...CANADA_PLACES, ...COUNTRY_PLACES].find((p) => p.code === code) ?? null;

export const regionOf = (p: TaxPlace): TaxRegion => p.region ?? (p.code.startsWith("CA-") ? "canada" : "english");

/* List groups, in the order that suits the groomer's language. */
export function placeGroups(lang: string): { region: TaxRegion; label: string; places: TaxPlace[] }[] {
  const label: Record<TaxRegion, string> = {
    canada: "Canada",
    english: "English-speaking countries",
    latam: "Latin America",
    europe: "Europe",
    other: "Other",
  };
  const order: TaxRegion[] =
    lang === "es" ? ["latam", "europe", "canada", "english", "other"] : lang === "fr" ? ["canada", "europe", "english", "latam", "other"] : ["canada", "english", "europe", "latam", "other"];
  const all = [...CANADA_PLACES, ...COUNTRY_PLACES];
  return order.map((region) => ({ region, label: label[region], places: all.filter((p) => regionOf(p) === region) })).filter((g) => g.places.length);
}

/* Expense categories that usually include sales tax (insurance and bank fees don't). */
export const TAXABLE_EXPENSE_CATEGORIES = ["products", "fuel", "vehicle", "rent", "equipment", "software", "marketing", "other"];

const SIGNUP_TO_PLACE: Record<string, string> = {
  GB: "GB", UK: "GB", IE: "IE", AU: "AU", NZ: "NZ", ZA: "ZA", US: "US",
  MX: "MX", PR: "PR", CO: "CO", CL: "CL", CR: "CR", PA: "PA", PE: "PE", DO: "DO", AR: "AR", EC: "EC", GT: "GT", UY: "UY", ES: "ES", FR: "FR",
};

/* Typed by hand in Contact info: "Québec", "QC", "B.C.", "united kingdom"... */
const norm = (v: unknown) =>
  (typeof v === "string" ? v : "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\./g, "")
    .replace(/[^a-z ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const COUNTRY_WORDS: [RegExp, string][] = [
  [/^(uk|gb|united kingdom|great britain|britain|england|scotland|wales|northern ireland)$/, "GB"],
  [/^(ie|ireland|republic of ireland|eire)$/, "IE"],
  [/^(au|aus|australia)$/, "AU"],
  [/^(nz|new zealand|aotearoa)$/, "NZ"],
  [/^(za|south africa)$/, "ZA"],
  [/^(us|usa|united states|united states of america|america|estados unidos|eeuu|eua|etats unis)$/, "US"],
  [/^(mx|mex|mexico|estados unidos mexicanos|mexique)$/, "MX"],
  [/^(pr|puerto rico|porto rico)$/, "PR"],
  [/^(co|colombia|colombie)$/, "CO"],
  [/^(cl|chile|chili)$/, "CL"],
  [/^(cr|costa rica)$/, "CR"],
  [/^(pa|panama)$/, "PA"],
  [/^(pe|peru|perou)$/, "PE"],
  [/^(do|dominican republic|republica dominicana|rep dominicana|rd|republique dominicaine)$/, "DO"],
  [/^(ar|argentina|argentine)$/, "AR"],
  [/^(ec|ecuador|equateur)$/, "EC"],
  [/^(gt|guatemala)$/, "GT"],
  [/^(uy|uruguay)$/, "UY"],
  [/^(es|spain|espana|espagne)$/, "ES"],
  [/^(fr|france|francia)$/, "FR"],
];

/* A Canadian province from what was typed ("Québec", "qc", "British Columbia"). */
export function provinceFromText(v: unknown): string | null {
  const s = norm(v);
  if (!s) return null;
  const p = PROVINCES.find((x) => x.code.toLowerCase() === s || norm(x.name) === s || (s.length > 4 && norm(x.name).startsWith(s)));
  return p ? p.code : null;
}

/* The place from Contact info (country and province), or null. */
export function placeFromContact(contact: { country?: string; province?: string } | undefined): string | null {
  const country = norm(contact?.country);
  const province = provinceFromText(contact?.province);
  const isCanada = /^(ca|can|canada|canda)$/.test(country);
  if (isCanada || (!country && province)) return province ? `CA-${province}` : null;
  for (const [re, code] of COUNTRY_WORDS) if (re.test(country)) return code;
  return null;
}

/*
 * A suggestion when Contact info gives no place (manual mode, for the
 * groomer to confirm): the invoice report's province, else where they
 * signed up (IP country and province), else Quebec for French editors.
 */
export function suggestedPlaceCode(
  a: { province?: string } | undefined,
  opts: { canada: boolean; ownerLanguage: string; signupCountry?: string; signupRegion?: string }
): string | null {
  if (provinceOf(a?.province)) return `CA-${a!.province}`;
  const country = opts.signupCountry?.toUpperCase() ?? "";
  if (country === "CA" && provinceOf(opts.signupRegion?.toUpperCase())) return `CA-${opts.signupRegion!.toUpperCase()}`;
  if (opts.canada) return opts.ownerLanguage === "fr" ? "CA-QC" : null;
  return SIGNUP_TO_PLACE[country] ?? null;
}

export type TaxPlaceChoice = {
  place: string | null; // the place used (null: choose one)
  auto: boolean; // automatic: from Contact info, with the place's rates
  autoAvailable: boolean; // Contact info gives a place
  suggested: boolean; // manual, not chosen yet: place is only a suggestion
};

/*
 * Automatic (default): the place from Contact info. Manual: when the
 * groomer switched to it, or Contact info gives no place (they choose, with
 * a suggestion to confirm).
 */
export function choosePlace(
  a: { taxPlace?: string; taxManual?: boolean; province?: string } | undefined,
  opts: { canada: boolean; ownerLanguage: string; signupCountry?: string; signupRegion?: string; contact?: { country?: string; province?: string } }
): TaxPlaceChoice {
  const fromContact = placeFromContact(opts.contact);
  if (fromContact && a?.taxManual !== true) return { place: fromContact, auto: true, autoAvailable: true, suggested: false };
  if (placeOf(a?.taxPlace)) return { place: a!.taxPlace!, auto: false, autoAvailable: Boolean(fromContact), suggested: false };
  const guess = suggestedPlaceCode(a, opts);
  return { place: guess, auto: false, autoAvailable: Boolean(fromContact), suggested: Boolean(guess) };
}

export function cleanRates(v: unknown): SimpleRate[] | null {
  if (!Array.isArray(v)) return null;
  const out: SimpleRate[] = [];
  for (const r of v.slice(0, 3)) {
    const name = String((r as SimpleRate)?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 20);
    const rate = Math.round(Number((r as SimpleRate)?.rate) * 1000) / 1000;
    if (name && Number.isFinite(rate) && rate >= 0 && rate <= 30) out.push({ name, rate, recoverable: (r as SimpleRate)?.recoverable !== false });
  }
  return out.length ? out : null;
}

/* The rates in use: the groomer's own, else the place's. */
export const ratesFor = (place: TaxPlace | null, custom: SimpleRate[] | null | undefined): SimpleRate[] => (custom?.length ? custom : place?.rates ?? []);

/* Inputs for one month (or a group of months). */
export type SimpleTaxInput = { sales: number; taxableExpenses: number };

export type SimpleTaxLine = { name: string; rate: number; recoverable: boolean; onSales: number; inExpenses: number; net: number };

export type SimpleTaxResult = { salesBeforeTax: number; lines: SimpleTaxLine[]; net: number };

const round2 = (n: number) => Math.round(n * 100) / 100;

export function simpleTax(input: SimpleTaxInput, rates: SimpleRate[], pricesIncludeTax: boolean): SimpleTaxResult {
  const total = rates.reduce((n, r) => n + r.rate, 0);
  const lines = rates.map((r) => {
    const onSales = pricesIncludeTax ? (input.sales * r.rate) / (100 + total) : (input.sales * r.rate) / 100;
    const inExpenses = r.recoverable ? (input.taxableExpenses * r.rate) / (100 + total) : 0;
    return { name: r.name, rate: r.rate, recoverable: r.recoverable, onSales: round2(onSales), inExpenses: round2(inExpenses), net: round2(onSales - inExpenses) };
  });
  return {
    salesBeforeTax: round2(pricesIncludeTax ? (input.sales * 100) / (100 + total) : input.sales),
    lines,
    net: round2(lines.reduce((n, l) => n + l.net, 0)),
  };
}
