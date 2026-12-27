import "server-only";

import { getSupabase } from "@/app/lib/supabase";
import { pinnedPoint } from "@/app/lib/mobileService";

/*
 * Address / postal code -> coordinates, using OpenStreetMap Nominatim
 * (free, no key). Its usage policy: at most 1 request per second, a
 * real User-Agent, cache results, no autocomplete-as-you-type. So:
 *   - lookups only happen when the client finishes typing (on blur) and
 *     on submit, never per keystroke;
 *   - results are cached in public.geocode_cache (supabase/mobile_services.sql)
 *     and in memory;
 *   - requests from one server instance are spaced >= 1.1 s apart.
 * The booking form shows "© OpenStreetMap contributors".
 */

export type GeoPoint = { lat: number; lon: number; label: string };

export type GeocodeResult =
  | { ok: true; point: GeoPoint }
  | { ok: false; reason: "not_found" | "unavailable" };

const ENDPOINT = "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "SimpleBookMe/1.0 (+https://simplebookme.com)";
const MIN_GAP_MS = 1100;
const TIMEOUT_MS = 6000;
const CACHE_DAYS = 90;

const memory = new Map<string, GeoPoint | null>();
let queue: Promise<unknown> = Promise.resolve();
let lastRequestAt = 0;

export const normalizeQuery = (q: string) => q.replace(/\s+/g, " ").trim().slice(0, 200);

/* Canadian postal code: "V6B 1A1" / "V6B1A1" / just "V6B". */
const CA_POSTAL = /^([A-Za-z]\d[A-Za-z])\s?(\d[A-Za-z]\d)?$/;
/* US ZIP: "98101" / "98101-1234". */
const US_ZIP = /^(\d{5})(?:-\d{4})?$/;

type Attempt = Record<string, string>;

function attemptsFor(query: string): Attempt[] {
  const ca = CA_POSTAL.exec(query);
  if (ca) {
    const full = ca[2] ? `${ca[1]} ${ca[2]}`.toUpperCase() : ca[1].toUpperCase();
    const list: Attempt[] = [{ postalcode: full, countrycodes: "ca" }];
    // OpenStreetMap often only knows the first half (the area).
    if (ca[2]) list.push({ postalcode: ca[1].toUpperCase(), countrycodes: "ca" });
    list.push({ q: full });
    return list;
  }
  const us = US_ZIP.exec(query);
  if (us) return [{ postalcode: us[1], countrycodes: "us" }, { q: query }];
  return [{ q: query }];
}

function spaced<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastRequestAt + MIN_GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastRequestAt = Date.now();
    return task();
  });
  queue = run.catch(() => undefined);
  return run;
}

/*
 * Only search around `near` (the owner's base). Without this, short
 * inputs match anything worldwide: "V6B" alone matched a building in
 * Romania. 2.5 degrees is roughly 180-280 km, more than any mobile
 * service area; anything further is "not found".
 */
function viewbox(near?: { lat: number; lon: number } | null): Attempt {
  if (!near) return {};
  const d = 2.5;
  return {
    viewbox: [near.lon - d, near.lat + d, near.lon + d, near.lat - d].join(","),
    bounded: "1",
  };
}

/* "V6B 1A1", "V6B", "98101": OpenStreetMap doesn't know every postal code. */
export function looksLikePostalCode(query: string): boolean {
  const q = normalizeQuery(query);
  return CA_POSTAL.test(q) || US_ZIP.test(q);
}

async function fetchOnce(params: Attempt): Promise<GeoPoint | null> {
  const url = new URL(ENDPOINT);
  for (const [k, v] of Object.entries({ format: "jsonv2", limit: "1", addressdetails: "0", ...params })) {
    url.searchParams.set(k, v);
  }

  const res = await spaced(() =>
    fetch(url, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "en" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    })
  );
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);

  const list = (await res.json()) as { lat?: string; lon?: string; display_name?: string }[];
  const hit = list?.[0];
  const lat = Number(hit?.lat);
  const lon = Number(hit?.lon);
  if (!hit || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return { lat, lon, label: String(hit.display_name ?? "").slice(0, 200) };
}

/*
 * Fallback: Photon (photon.komoot.io), also OpenStreetMap data, free,
 * no key, fair use. Limited to the area around the owner's base.
 */
const PHOTON = "https://photon.komoot.io/api/";

async function fetchPhoton(query: string, near?: { lat: number; lon: number } | null): Promise<GeoPoint | null> {
  const url = new URL(PHOTON);
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "1");
  url.searchParams.set("lang", "en");
  if (near) {
    const d = 2.5;
    url.searchParams.set("lat", String(near.lat));
    url.searchParams.set("lon", String(near.lon));
    url.searchParams.set("bbox", [near.lon - d, near.lat - d, near.lon + d, near.lat + d].join(","));
  }

  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Photon ${res.status}`);

  const json = (await res.json()) as {
    features?: { geometry?: { coordinates?: [number, number] }; properties?: Record<string, string> }[];
  };
  const f = json.features?.[0];
  const [lon, lat] = f?.geometry?.coordinates ?? [];
  if (!f || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const p = f.properties ?? {};
  const label = [p.name, p.street, p.district, p.city, p.state, p.country]
    .filter((v, i, all) => v && all.indexOf(v) === i)
    .join(", ")
    .slice(0, 200);
  return { lat: lat as number, lon: lon as number, label };
}

async function readCache(key: string): Promise<GeoPoint | null | undefined> {
  try {
    const { data, error } = await getSupabase()
      .from("geocode_cache")
      .select("lat, lon, label, created_at")
      .eq("query", key)
      .maybeSingle();
    if (error || !data) return undefined;
    if (Date.now() - new Date(data.created_at).getTime() > CACHE_DAYS * 86400000) return undefined;
    if (data.lat === null || data.lon === null) return null; // cached "not found"
    return { lat: Number(data.lat), lon: Number(data.lon), label: String(data.label ?? "") };
  } catch {
    return undefined;
  }
}

async function writeCache(key: string, point: GeoPoint | null) {
  try {
    await getSupabase()
      .from("geocode_cache")
      .upsert(
        {
          query: key,
          lat: point?.lat ?? null,
          lon: point?.lon ?? null,
          label: point?.label ?? null,
          created_at: new Date().toISOString(),
        },
        { onConflict: "query" }
      );
  } catch {
    // Cache is optional.
  }
}

export async function geocode(
  rawQuery: string,
  near?: { lat: number; lon: number } | null
): Promise<GeocodeResult> {
  const query = normalizeQuery(rawQuery);
  if (query.length < 3) return { ok: false, reason: "not_found" };

  // Picked on the booking form's map: the exact point, no lookup.
  const pin = pinnedPoint(query);
  if (pin) return { ok: true, point: { lat: pin.lat, lon: pin.lon, label: pin.label || query } };

  // Results near different bases can differ, so the base is part of the key.
  // "v2": Photon fallback added, so older cached "not found" results are ignored.
  const key = `v2|${query.toLowerCase()}|${near ? `${near.lat.toFixed(1)},${near.lon.toFixed(1)}` : "-"}`;

  if (memory.has(key)) {
    const hit = memory.get(key)!;
    return hit ? { ok: true, point: hit } : { ok: false, reason: "not_found" };
  }

  const cached = await readCache(key);
  if (cached !== undefined) {
    memory.set(key, cached);
    return cached ? { ok: true, point: cached } : { ok: false, reason: "not_found" };
  }

  let point: GeoPoint | null = null;
  let nominatimDown = false;
  try {
    for (const attempt of attemptsFor(query)) {
      point = await fetchOnce({ ...attempt, ...viewbox(near) });
      if (point) break;
    }
  } catch (error) {
    console.error("Nominatim lookup failed, trying Photon:", error);
    nominatimDown = true;
  }

  // Photon knows partial postal codes ("V6B") and many places Nominatim
  // misses, and answers when Nominatim is busy or blocks the server.
  if (!point) {
    try {
      point = await fetchPhoton(query, near);
    } catch (error) {
      console.error("Photon lookup failed:", error);
      if (nominatimDown) return { ok: false, reason: "unavailable" };
    }
  }

  try {
    memory.set(key, point);
    if (memory.size > 2000) memory.delete(memory.keys().next().value as string);
    await writeCache(key, point);
    return point ? { ok: true, point } : { ok: false, reason: "not_found" };
  } catch (error) {
    console.error("Geocoding failed:", error);
    return { ok: false, reason: "unavailable" };
  }
}

/* ---------------- point -> address (booking form map picker) ---------------- */

type ReverseAddress = Record<string, string | undefined>;

/* "Villa 12, Al Wasl Road, Jumeirah 1, Dubai": short enough to read. */
function shortAddress(a: ReverseAddress, fallback?: string, lang = "en"): string {
  const street = [a.house_number, a.road ?? a.pedestrian ?? a.street].filter(Boolean).join(" ");
  const parts = [
    a.building ?? a.amenity,
    street,
    a.neighbourhood ?? a.quarter ?? a.suburb ?? a.district,
    a.city ?? a.town ?? a.village ?? a.municipality ?? a.state,
  ].filter((v, i, all): v is string => Boolean(v) && all.indexOf(v) === i);
  const label = parts.length ? parts.join(lang === "ar" ? "، " : ", ") : String(fallback ?? "");
  return label.slice(0, 160);
}

async function reverseNominatim(lat: number, lon: number, lang: string): Promise<string | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  for (const [k, v] of Object.entries({ format: "jsonv2", lat: String(lat), lon: String(lon), zoom: "18", addressdetails: "1" })) {
    url.searchParams.set(k, v);
  }
  const res = await spaced(() =>
    fetch(url, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": `${lang},en` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    })
  );
  if (!res.ok) throw new Error(`Nominatim reverse ${res.status}`);
  const json = (await res.json()) as { address?: ReverseAddress; display_name?: string; error?: string };
  if (json.error) return null;
  return shortAddress(json.address ?? {}, json.display_name, lang) || null;
}

async function reversePhoton(lat: number, lon: number, lang: string): Promise<string | null> {
  const url = new URL("https://photon.komoot.io/reverse");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  // Photon only knows a few languages; others get the local names.
  if (["en", "de", "fr"].includes(lang)) url.searchParams.set("lang", lang);
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Photon reverse ${res.status}`);
  const json = (await res.json()) as { features?: { properties?: ReverseAddress }[] };
  const p = json.features?.[0]?.properties;
  if (!p) return null;
  return shortAddress({ house_number: p.housenumber, road: p.street, building: p.name, suburb: p.district, city: p.city, state: p.state }, undefined, lang) || null;
}

/*
 * The client dropped the pin here: a readable address for the booking
 * field (the exact coordinates are saved next to it). null = no address
 * known; the form then says "Pinned location".
 */
export async function reverseGeocode(rawLat: number, rawLon: number, lang = "en"): Promise<string | null> {
  if (!Number.isFinite(rawLat) || !Number.isFinite(rawLon) || Math.abs(rawLat) > 90 || Math.abs(rawLon) > 180) return null;
  // About 10 m: nearby taps share a cache entry.
  const lat = Math.round(rawLat * 1e4) / 1e4;
  const lon = Math.round(rawLon * 1e4) / 1e4;
  const key = `rev1|${lang}|${lat},${lon}`;

  if (memory.has(key)) return memory.get(key)?.label ?? null;
  const cached = await readCache(key);
  if (cached !== undefined) {
    memory.set(key, cached);
    return cached?.label ?? null;
  }

  let label: string | null = null;
  try {
    label = await reverseNominatim(lat, lon, lang);
  } catch (error) {
    console.error("Nominatim reverse failed, trying Photon:", error);
  }
  if (!label) {
    try {
      label = await reversePhoton(lat, lon, lang);
    } catch (error) {
      console.error("Photon reverse failed:", error);
      return null; // not cached: may work next time
    }
  }

  const point = label ? { lat, lon, label } : null;
  memory.set(key, point);
  if (memory.size > 2000) memory.delete(memory.keys().next().value as string);
  await writeCache(key, point);
  return label;
}
