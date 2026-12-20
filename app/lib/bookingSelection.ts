/*
 * Pet grooming: the client's picked services and shop items, shared by
 * the Services page and the booking page (sessionStorage, per tab).
 *
 * Removing something on the booking page also has to remove it on the
 * Services page, even when the client goes back with the browser's back
 * button to an older link (?service=...&items=...). So we remember what
 * was removed, and the Services page leaves it out until the client
 * picks it again.
 */

export const SERVICES_STORE = "sbm-selected-services";
export const SHOP_STORE = "sbm-shop-items";
const REMOVED_STORE = "sbm-removed";

type Removed = { services: string[]; items: string[] };
type Kind = keyof Removed;

function read(): Removed {
  try {
    const v = JSON.parse(sessionStorage.getItem(REMOVED_STORE) || "null");
    return {
      services: Array.isArray(v?.services) ? v.services.map(String) : [],
      items: Array.isArray(v?.items) ? v.items.map(String) : [],
    };
  } catch {
    return { services: [], items: [] };
  }
}

function write(r: Removed) {
  try {
    if (!r.services.length && !r.items.length) sessionStorage.removeItem(REMOVED_STORE);
    else sessionStorage.setItem(REMOVED_STORE, JSON.stringify(r));
  } catch {
    // storage blocked
  }
}

export function noteRemoved(kind: Kind, key: string) {
  const r = read();
  if (!r[kind].includes(key)) r[kind].push(key);
  write(r);
}

/* Picked again: no longer removed. */
export function unnoteRemoved(kind: Kind, keys: string[]) {
  if (!keys.length) return;
  const r = read();
  const next = r[kind].filter((k) => !keys.includes(k));
  if (next.length === r[kind].length) return;
  write({ ...r, [kind]: next });
}

export function removedKeys(kind: Kind): Set<string> {
  return new Set(read()[kind]);
}

export function saveSelection(services: string, items: string) {
  try {
    sessionStorage.setItem(SERVICES_STORE, services);
    sessionStorage.setItem(SHOP_STORE, items);
  } catch {
    // storage blocked
  }
}
