/*
 * Pet grooming features for booking websites (templateId "pet"):
 *
 * - Rebook reminders: an email to the pet owner a week before their
 *   pet is due for the next groom (scheduled in rebookReminders.ts).
 * - Grooming estimate: a price calculator on the website, by size,
 *   service, coat condition and add-ons (components/pet/PetQuoteModal).
 *
 * Both are stored in the site's CustomerConfig and can be turned on or
 * off by the business in setup and in the editor.
 */

export type RebookReminderConfig = {
  enabled: boolean;
  weeks: number; // usual time between grooms
};

export type PetQuoteSize = { id: string; label: string; price: number };
export type PetQuoteService = { id: string; name: string; percent: number };
export type PetQuoteCoat = { id: string; label: string; surcharge: number };
export type PetQuoteAddon = { id: string; label: string; price: number };

export type PetQuoteConfig = {
  enabled: boolean;
  currency: string;
  /* Full-groom price for each size. */
  sizes: PetQuoteSize[];
  /* Each service is a % of the full-groom price for the chosen size. */
  services: PetQuoteService[];
  coats: PetQuoteCoat[];
  addons: PetQuoteAddon[];
};

export const REBOOK_WEEK_OPTIONS = [3, 4, 5, 6, 7, 8, 10, 12] as const;

export const DEFAULT_REBOOK_REMINDER: RebookReminderConfig = {
  enabled: true,
  weeks: 6,
};

export const DEFAULT_PET_QUOTE: PetQuoteConfig = {
  enabled: true,
  currency: "USD",
  sizes: [
    { id: "small", label: "Small (up to 25 lb)", price: 115 },
    { id: "medium", label: "Medium (26–50 lb)", price: 135 },
    { id: "large", label: "Large (51–90 lb)", price: 155 },
    { id: "xl", label: "Extra large (90+ lb)", price: 185 },
  ],
  services: [
    { id: "full", name: "Full groom", percent: 100 },
    { id: "bath", name: "Bath & tidy", percent: 70 },
    { id: "puppy", name: "Puppy's first groom", percent: 60 },
  ],
  coats: [
    { id: "good", label: "Normal / brushed", surcharge: 0 },
    { id: "tangles", label: "Some tangles", surcharge: 15 },
    { id: "matted", label: "Matted", surcharge: 35 },
    { id: "doodle", label: "Doodle / curly coat", surcharge: 20 },
  ],
  addons: [
    { id: "deshed", label: "De-shedding", price: 35 },
    { id: "teeth", label: "Teeth brushing", price: 15 },
    { id: "facial", label: "Blueberry facial", price: 12 },
    { id: "balm", label: "Paw balm", price: 8 },
  ],
};

export function clampRebookWeeks(weeks: unknown): number {
  const value = Math.round(Number(weeks));
  if (!Number.isFinite(value)) return DEFAULT_REBOOK_REMINDER.weeks;
  return Math.min(16, Math.max(2, value));
}

function amount(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export type PetQuoteSelection = {
  sizeId: string;
  serviceId: string;
  coatId: string;
  addonIds: string[];
};

export function calculatePetEstimate(
  quote: PetQuoteConfig,
  selection: PetQuoteSelection
) {
  const size = quote.sizes.find((s) => s.id === selection.sizeId);
  const service = quote.services.find((s) => s.id === selection.serviceId);
  const coat = quote.coats.find((c) => c.id === selection.coatId);
  const addons = quote.addons.filter((a) => selection.addonIds.includes(a.id));

  const base = Math.round((amount(size?.price) * amount(service?.percent)) / 100);
  const coatSurcharge = amount(coat?.surcharge);
  const addonTotal = addons.reduce((sum, a) => sum + amount(a.price), 0);

  return {
    size,
    service,
    coat,
    addons,
    base,
    coatSurcharge,
    addonTotal,
    total: base + coatSurcharge + addonTotal,
  };
}

export function formatMoney(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      // Whole amounts without decimals. Others keep the currency's own
      // decimals (2, or 3 for KWD / BHD / OMR).
      ...(Number.isInteger(value) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}),
    }).format(value);
  } catch {
    return `${currency && currency !== "USD" ? `${currency} ` : "$"}${value.toFixed(2)}`;
  }
}

/* Estimate currency menu. Arabic sites get the Arab world's currencies. */
export const DEFAULT_CURRENCIES = ["USD", "CAD", "GBP", "EUR", "AUD", "NZD"];
export const ARAB_CURRENCIES: [code: string, name: string][] = [
  ["AED", "UAE dirham"],
  ["SAR", "Saudi riyal"],
  ["QAR", "Qatari riyal"],
  ["KWD", "Kuwaiti dinar"],
  ["BHD", "Bahraini dinar"],
  ["OMR", "Omani rial"],
  ["EGP", "Egyptian pound"],
  ["JOD", "Jordanian dinar"],
  ["MAD", "Moroccan dirham"],
  ["USD", "US dollar"],
];

const TZ_CURRENCY: Record<string, string> = {
  "Asia/Dubai": "AED", "Asia/Riyadh": "SAR", "Asia/Qatar": "QAR", "Asia/Kuwait": "KWD",
  "Asia/Bahrain": "BHD", "Asia/Muscat": "OMR", "Africa/Cairo": "EGP", "Asia/Amman": "JOD",
  "Africa/Casablanca": "MAD",
};

/* The local currency for an Arab-country time zone ("Asia/Dubai" -> "AED"). */
export const currencyForTimeZone = (timeZone?: string | null): string | undefined =>
  timeZone ? TZ_CURRENCY[timeZone] : undefined;

export function newOptionId(): string {
  return Math.random().toString(36).slice(2, 10);
}
