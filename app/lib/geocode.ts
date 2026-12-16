import "server-only";

import { getSupabase } from "@/app/lib/supabase";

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

  // Results near different bases can differ, so the base is part of the key.
  const key = `${query.toLowerCase()}|${near ? `${near.lat.toFixed(1)},${near.lon.toFixed(1)}` : "-"}`;

  if (memory.has(key)) {
    const hit = memory.get(key)!;
    return hit ? { ok: true, point: hit } : { ok: false, reason: "not_found" };
  }

  const cached = await readCache(key);
  if (cached !== undefined) {
    memory.set(key, cached);
    return cached ? { ok: true, point: cached } : { ok: false, reason: "not_found" };
  }

  try {
    let point: GeoPoint | null = null;
    for (const attempt of attemptsFor(query)) {
      point = await fetchOnce({ ...attempt, ...viewbox(near) });
      if (point) break;
    }
    memory.set(key, point);
    if (memory.size > 2000) memory.delete(memory.keys().next().value as string);
    await writeCache(key, point);
    return point ? { ok: true, point } : { ok: false, reason: "not_found" };
  } catch (error) {
    console.error("Geocoding failed:", error);
    return { ok: false, reason: "unavailable" };
  }
}
