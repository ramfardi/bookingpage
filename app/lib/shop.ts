import type { CustomerConfig } from "./customerConfig";
import { parsePrice, salePercent, salePriceText, currencySymbol } from "./servicePrice";
import { splitCombo } from "./serviceCombo";

/*
 * Shop (pet grooming, Pro, optional): a few products the groomer sells,
 * e.g. shampoo, bandanas, brushes. Clients add them to a booking (Services
 * page) or to their next groom (Shop page), and the groomer brings them to
 * the visit; or they buy with the groomer's own payment link.
 * Pure, safe in the browser and on the server.
 */

export type ShopItem = {
  id: string;
  name: string;
  price: string; // "$18", like services
  description?: string;
  imageUrl?: string;
  discountPercent?: number; // sale, like services
  buyUrl?: string; // the groomer's own Stripe / Square / PayPal link
  suggestFor?: string[]; // service names: suggested in those clients' reminder email
};

export type ShopConfig = {
  enabled: boolean;
  title?: string;
  intro?: string;
  items: ShopItem[];
};

/* An item on an appointment (snapshot of name and price). */
export type ShopLine = { id: string; name: string; qty: number; unit: number; total: number };

export const MAX_SHOP_ITEMS = 12;
export const MAX_QTY = 10;

const round2 = (n: number) => Math.round(n * 100) / 100;

/* Items that can be sold: a name and a price. */
export function shopItems(config: Pick<CustomerConfig, "shop"> | null | undefined): ShopItem[] {
  return (config?.shop?.items ?? []).filter((i) => i?.id && i.name?.trim() && parsePrice(i.price) !== null).slice(0, MAX_SHOP_ITEMS);
}

/* The shop is on: pet site, switched on, has items, and Pro (or the trial). */
export function shopActive(config: Pick<CustomerConfig, "shop" | "templateId" | "entitlements"> | null | undefined): boolean {
  if (!config || config.templateId !== "pet" || !config.shop?.enabled) return false;
  if (config.entitlements && config.entitlements.tier !== "pro") return false;
  return shopItems(config).length > 0;
}

/* Price of one item, with its sale. */
export function itemPrice(config: Pick<CustomerConfig, "shop" | "entitlements" | "pricing">, item: ShopItem) {
  const base = parsePrice(item.price) ?? 0;
  const sale = salePercent({ pricing: config.pricing, entitlements: config.entitlements }, item);
  const unit = sale ? round2((base * (100 - sale)) / 100) : base;
  return {
    unit,
    text: sale ? salePriceText(item.price, sale) : item.price.trim(),
    originalText: sale ? item.price.trim() : null,
    salePercent: sale,
  };
}

/* "id:2,id2:1" <-> { id: 2, id2: 1 } (URLs, storage). */
export function parseSelection(raw: string | null | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  for (const part of String(raw ?? "").split(",")) {
    const [id, q] = part.split(":");
    const qty = Math.round(Number(q));
    if (id && /^[\w-]{1,64}$/.test(id) && qty >= 1) out[id] = Math.min(MAX_QTY, qty);
  }
  return out;
}

export function selectionParam(sel: Record<string, number>): string {
  return Object.entries(sel)
    .filter(([, q]) => q > 0)
    .map(([id, q]) => `${id}:${q}`)
    .join(",");
}

/* What was picked, checked against the shop (unknown items dropped). */
export function shopLines(config: CustomerConfig | null | undefined, sel: Record<string, number>): ShopLine[] {
  if (!config || !shopActive(config)) return [];
  return shopItems(config)
    .filter((i) => sel[i.id] > 0)
    .map((i) => {
      const qty = Math.min(MAX_QTY, Math.round(sel[i.id]));
      const unit = itemPrice(config, i).unit;
      return { id: i.id, name: i.name.trim().slice(0, 80), qty, unit, total: round2(unit * qty) };
    });
}

/* Lines read back from a signed link or the database. */
export function cleanLines(value: unknown): ShopLine[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => {
      const l = v as Partial<ShopLine>;
      const qty = Math.min(MAX_QTY, Math.round(Number(l?.qty)));
      const unit = Number(l?.unit);
      return {
        id: String(l?.id ?? "").slice(0, 64),
        name: String(l?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80),
        qty,
        unit: Number.isFinite(unit) && unit >= 0 ? round2(unit) : 0,
        total: Number.isFinite(unit) && unit >= 0 ? round2(unit * qty) : 0,
      };
    })
    .filter((l) => l.id && l.name && l.qty >= 1)
    .slice(0, MAX_SHOP_ITEMS);
}

/* Add items to the ones already on an appointment (same item: quantities add up). */
export function mergeLines(current: ShopLine[], added: ShopLine[]): ShopLine[] {
  const out = current.map((l) => ({ ...l }));
  for (const a of added) {
    const same = out.find((l) => l.id === a.id);
    if (same) {
      same.qty = Math.min(MAX_QTY, same.qty + a.qty);
      same.total = round2(same.unit * same.qty);
    } else out.push({ ...a });
  }
  return out.slice(0, MAX_SHOP_ITEMS);
}

/*
 * Products the groomer suggests with the booked service(s), for the
 * reminder email: not already on the appointment, at most `max`.
 */
export function suggestedItems(
  config: CustomerConfig | null | undefined,
  service: string | null | undefined,
  existing: ShopLine[] = [],
  max = 3
): ShopItem[] {
  if (!config || !shopActive(config)) return [];
  const booked = new Set(splitCombo(config, service).map((s) => s.trim().toLowerCase()));
  if (!booked.size) return [];
  const have = new Set(existing.map((l) => l.id));
  return shopItems(config)
    .filter((i) => !have.has(i.id) && (i.suggestFor ?? []).some((s) => booked.has(s.trim().toLowerCase())))
    .slice(0, max);
}

export const linesTotal = (lines: ShopLine[]) => round2(lines.reduce((s, l) => s + l.total, 0));
export const linesCount = (lines: ShopLine[]) => lines.reduce((s, l) => s + l.qty, 0);

const money = (n: number, sym: string) => `${sym}${Number.isInteger(n) ? n : n.toFixed(2)}`;

/* "2× Oatmeal shampoo ($36), Bandana ($12)" */
export function linesText(lines: ShopLine[], sym = "$"): string {
  return lines.map((l) => `${l.qty > 1 ? `${l.qty}× ` : ""}${l.name} (${money(l.total, sym)})`).join(", ");
}

export function shopCurrency(config: Pick<CustomerConfig, "pricing" | "mobile"> | null | undefined) {
  return currencySymbol(config);
}
