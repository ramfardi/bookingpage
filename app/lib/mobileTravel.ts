import "server-only";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { geocode, looksLikePostalCode, type GeoPoint } from "@/app/lib/geocode";
import { getSupabase } from "@/app/lib/supabase";
import {
  currencyOf,
  estimateTravel,
  normalizeLocation,
  unitOf,
  zoneMatch,
  type ZoneMatch,
  type BookingTravel,
  type TravelEstimate,
} from "@/app/lib/mobileService";

/*
 * Travel for a mobile booking: geocode the client's location and
 * estimate distance, drive time and fee from the owner's base.
 */

export type TravelLookup =
  | {
      status: "ok";
      travel: BookingTravel;
      estimate: TravelEstimate;
      placeLabel: string;
      zone: ZoneMatch | null; // zone days for this client (null: any working day)
    }
  | { status: "not_found" }
  // Map lookup down or no base set: booking still goes through with the
  // location text, and the owner works out the distance.
  | { status: "unknown"; travel: BookingTravel };

const validPoint = (lat?: number, lon?: number) =>
  typeof lat === "number" && typeof lon === "number" && Number.isFinite(lat) && Number.isFinite(lon);

/*
 * The owner's base. Uses the coordinates saved by the editor's "Check
 * address" button; otherwise geocodes baseAddress once and saves them.
 */
export async function resolveBase(siteId: string, customer: CustomerConfig): Promise<GeoPoint | null> {
  const m = customer.mobile;
  if (!m) return null;
  if (validPoint(m.baseLat, m.baseLon)) {
    return { lat: m.baseLat!, lon: m.baseLon!, label: m.baseLabel ?? "" };
  }

  const address = m.baseAddress?.trim();
  if (!address) return null;

  const result = await geocode(address);
  if (!result.ok) return null;

  // Save for next time (best-effort; read fresh data to avoid overwriting edits).
  try {
    const supabase = getSupabase();
    const { data } = await supabase.from("sites").select("data").eq("site_id", siteId).single();
    const fresh = data?.data as CustomerConfig | undefined;
    if (fresh?.mobile && fresh.mobile.baseAddress?.trim() === address) {
      fresh.mobile = {
        ...fresh.mobile,
        baseLat: result.point.lat,
        baseLon: result.point.lon,
        baseLabel: result.point.label,
      };
      await supabase.from("sites").update({ data: fresh }).eq("site_id", siteId);
    }
  } catch (error) {
    console.error("Could not save mobile base coordinates:", error);
  }

  return result.point;
}

export async function lookupTravel(
  siteId: string,
  customer: CustomerConfig,
  rawLocation: string
): Promise<TravelLookup> {
  const location = normalizeLocation(rawLocation);
  if (location.length < 3) return { status: "not_found" };

  const base = await resolveBase(siteId, customer);
  if (!base) return { status: "unknown", travel: { location } };

  const result = await geocode(location, base);
  if (!result.ok) {
    // A postal code we can't place (OpenStreetMap lacks many, e.g. "V6B")
    // is still a real location: accept it and let the owner check.
    return result.reason === "not_found" && !looksLikePostalCode(location)
      ? { status: "not_found" }
      : { status: "unknown", travel: { location } };
  }

  const estimate = estimateTravel(customer, base, result.point);
  return {
    status: "ok",
    estimate,
    placeLabel: result.point.label,
    zone: zoneMatch(customer, result.point),
    travel: {
      location,
      lat: Math.round(result.point.lat * 1e5) / 1e5,
      lon: Math.round(result.point.lon * 1e5) / 1e5,
      distance: estimate.distance,
      unit: unitOf(customer),
      driveMinutes: estimate.driveMinutes,
      fee: estimate.fee,
      currency: currencyOf(customer),
    },
  };
}
