import type { CustomerConfig, PricingItem } from "./customerConfig";

/*
 * Several services booked together ("Full Groom + Nail Trim").
 *
 * A booking's `service` is one text field everywhere (emails, calendar,
 * invoices, Upcoming...). When a client picks several services on the
 * Services page, their names are joined with " + ". Durations and
 * prices are then the sum of the parts (bookingSlots.ts, servicePrice.ts),
 * and the visit is mobile if any part is (mobileService.ts).
 *
 * Packages are ordinary price-list items with `includes` (the bundled
 * services): they have their own name, price and time, so they need
 * nothing special here. Pure, safe in the browser.
 */

export const COMBO_SEPARATOR = " + ";

const norm = (s?: string | null) => (s ?? "").trim().toLowerCase();

type NamesConfig = Pick<CustomerConfig, "pricing"> & Partial<Pick<CustomerConfig, "services">>;

/* Every service / package name the owner has. */
export function serviceNames(config: NamesConfig | null | undefined): string[] {
  const names = [
    ...(config?.pricing?.items ?? []).map((i) => i.label),
    ...(config?.pricing?.rows ?? []).map((r) => r.name),
    ...(config?.services ?? []),
  ];
  const seen = new Set<string>();
  return names.filter((n) => {
    const k = norm(n);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/* The owner's own name for a service, or null if it isn't on the list. */
export function knownName(config: NamesConfig | null | undefined, name: string): string | null {
  return serviceNames(config).find((n) => norm(n) === norm(name)) ?? null;
}

/*
 * The services in a booking: a single known name stays whole (even if it
 * contains " + "); otherwise it's split on " + ".
 */
export function splitCombo(config: NamesConfig | null | undefined, service: string | null | undefined): string[] {
  const s = (service ?? "").trim();
  if (!s) return [];
  if (!s.includes(COMBO_SEPARATOR.trim()) || knownName(config, s)) return [s];
  const tokens = s
    .split(COMBO_SEPARATOR)
    .map((p) => p.trim())
    .filter(Boolean);
  // Longest known name first, so "Bath + Brush + Nail Trim" is
  // ["Bath + Brush", "Nail Trim"] when "Bath + Brush" is one service.
  const parts: string[] = [];
  for (let i = 0; i < tokens.length; ) {
    let taken = 1;
    for (let j = tokens.length; j > i + 1; j--) {
      if (knownName(config, tokens.slice(i, j).join(COMBO_SEPARATOR))) {
        taken = j - i;
        break;
      }
    }
    parts.push(tokens.slice(i, i + taken).join(COMBO_SEPARATOR));
    i += taken;
  }
  return parts;
}

export const joinCombo = (names: string[]) => names.map((n) => n.trim()).filter(Boolean).join(COMBO_SEPARATOR);

/*
 * The services named in a booking link (?service=...), checked against
 * the owner's list: unknown names are dropped, duplicates kept once.
 */
export function selectedFromParam(config: NamesConfig | null | undefined, param: string | null | undefined): string[] {
  const out: string[] = [];
  for (const part of splitCombo(config, param)) {
    const name = knownName(config, part);
    if (name && !out.some((o) => norm(o) === norm(name))) out.push(name);
  }
  return out;
}

/* Packages: price-list items that bundle other services. */
export const isPackage = (item?: Pick<PricingItem, "includes"> | null) => Boolean(item?.includes?.length);

/* Built-in service photos (public/images/pet/services/), the setup
 * defaults. Shown on every plan; the owner's own uploaded photos are Pro. */
export function isBuiltInServiceIcon(url?: string | null) {
  return Boolean(url && url.startsWith("/images/pet/services/"));
}
