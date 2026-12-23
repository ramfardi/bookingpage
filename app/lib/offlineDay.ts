/*
 * Offline Today screen: the day saved on the groomer's phone, encrypted.
 *
 * - The data key comes from the server (per phone, only to a verified owner
 *   session, only when "Save my day offline" is on). It is never stored as is.
 * - On the phone it's kept wrapped (AES-GCM) with a key made from the
 *   groomer's 4-digit PIN (PBKDF2, 310,000 rounds), so without the PIN the
 *   saved day can't be read. The PIN itself is never stored or sent.
 * - Wiped: wrong PIN 5 times, day over, "Stop saving" / "Lock", feature
 *   off, or the session/plan has ended (next time there's signal).
 *
 * Browser only.
 */

export type SavedDay = {
  v: 1;
  deviceId: string;
  salt: string; // base64
  wrapIv: string;
  wrapped: string; // the data key, encrypted with the PIN key
  dataIv?: string;
  data?: string; // the day, encrypted with the data key
  savedAt?: string; // ISO
  lastDate?: string; // last day covered (YYYY-MM-DD): wiped once it's over
  fails: number;
};

const storeKey = (siteId: string) => `sbm-day:${siteId}`;
export const MAX_FAILS = 5;

const toB64 = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
};
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export function newDeviceId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function readSaved(siteId: string): SavedDay | null {
  try {
    const raw = localStorage.getItem(storeKey(siteId));
    const v = raw ? (JSON.parse(raw) as SavedDay) : null;
    return v?.v === 1 && v.deviceId && v.wrapped ? v : null;
  } catch {
    return null;
  }
}

export function writeSaved(siteId: string, value: SavedDay) {
  localStorage.setItem(storeKey(siteId), JSON.stringify(value));
}

export async function wipeSaved(siteId: string) {
  localStorage.removeItem(storeKey(siteId));
  // The saved Today page and scripts too, and stop the offline helper.
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("sbm-today-")).map((k) => caches.delete(k)));
    const regs = await navigator.serviceWorker?.getRegistrations();
    await Promise.all((regs ?? []).filter((r) => r.scope.includes("/today/")).map((r) => r.unregister()));
  } catch {
    /* not supported: nothing saved there */
  }
}

async function pinKey(pin: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 310_000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

const importDataKey = (raw: Uint8Array) => crypto.subtle.importKey("raw", raw as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"]);

/* First time on this phone: wrap the server's key with the PIN. */
export async function createSaved(deviceId: string, serverKeyB64: string, pin: string): Promise<{ saved: SavedDay; key: CryptoKey }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const raw = fromB64(serverKeyB64);
  const wrapped = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await pinKey(pin, salt), raw as BufferSource);
  return {
    saved: { v: 1, deviceId, salt: toB64(salt), wrapIv: toB64(iv), wrapped: toB64(wrapped), fails: 0 },
    key: await importDataKey(raw),
  };
}

/* With signal: the server hands back this phone's key, no PIN needed. */
export const keyFromServer = (serverKeyB64: string) => importDataKey(fromB64(serverKeyB64));

/* Without signal: the PIN unlocks the key. Throws on a wrong PIN. */
export async function unlockWithPin(saved: SavedDay, pin: string): Promise<CryptoKey> {
  const raw = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(saved.wrapIv) as BufferSource },
    await pinKey(pin, fromB64(saved.salt)),
    fromB64(saved.wrapped) as BufferSource
  );
  return importDataKey(new Uint8Array(raw));
}

export async function sealDay(saved: SavedDay, key: CryptoKey, day: unknown, lastDate: string): Promise<SavedDay> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(day)));
  return { ...saved, dataIv: toB64(iv), data: toB64(data), savedAt: new Date().toISOString(), lastDate, fails: 0 };
}

export async function openDay<T>(saved: SavedDay, key: CryptoKey): Promise<T | null> {
  if (!saved.data || !saved.dataIv) return null;
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(saved.dataIv) as BufferSource }, key, fromB64(saved.data) as BufferSource);
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}

/* After the service worker is ready: save the Today page and the scripts it already loaded. */
export async function cacheTodayShell() {
  try {
    const cache = await caches.open("sbm-today-v1");
    const assets = performance
      .getEntriesByType("resource")
      .map((e) => new URL(e.name))
      .filter((u) => u.origin === location.origin && u.pathname.startsWith("/_next/static/"))
      .map((u) => u.pathname + u.search);
    await cache.addAll([location.pathname, ...new Set(assets)]);
  } catch {
    /* best effort: the next visit with signal saves it */
  }
}
