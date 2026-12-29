import type { CustomerConfig, MobileZone, ScheduleDay } from "./customerConfig";
import { serviceNames, splitCombo } from "./serviceCombo";

/*
 * Mobile services (mainly mobile groomers).
 *
 * The owner marks which services are mobile and sets a home base. For a
 * mobile service the client gives their address (or at least a postal
 * code / neighbourhood) when booking. We then estimate:
 *   - the distance and drive time from the base,
 *   - a travel fee (free zone, then a price per km/mi),
 *   - whether it's inside the owner's maximum distance.
 * The drive time blocks the calendar before the appointment, and the
 * owner gets a "time to leave" email.
 *
 * Distances are estimates: straight-line distance x ROAD_FACTOR, at an
 * average AVERAGE_KMH. No live traffic. Pure functions, safe in the
 * browser; geocoding lives in geocode.ts (server only).
 */

export type MobileConfig = NonNullable<CustomerConfig["mobile"]>;

export type DistanceUnit = "km" | "mi";

export const KM_PER_MILE = 1.609344;
export const ROAD_FACTOR = 1.3;
export const AVERAGE_KMH = 40;
/* Parking, unloading, finding the door. */
export const DRIVE_EXTRA_MINUTES = 5;
export const MAX_DRIVE_MINUTES = 240;

export const DEFAULT_LEAVE_NOTICE_MINUTES = 30;
export const LEAVE_NOTICE_OPTIONS = [15, 30, 45, 60, 90, 120];

export type TravelEstimate = {
  distance: number; // road estimate, in `unit`, 1 decimal
  unit: DistanceUnit;
  driveMinutes: number; // rounded up to 5 minutes
  fee: number; // in the owner's currency, 2 decimals
  outOfRange: boolean;
};

const num = (value: unknown, fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

/* The owner travels to clients ("I travel to clients" is on). */
export function mobileEnabled(config?: Pick<CustomerConfig, "mobile" | "entitlements"> | null): boolean {
  // Pro feature: off when the site's plan doesn't include it.
  if (config?.entitlements && !config.entitlements.mobile) return false;
  return Boolean(config?.mobile?.enabled);
}

/*
 * Where each service is done (mobile.serviceModes, by service name):
 * - "mobile" (the default, also for every service without an entry): at
 *   the client's place. The booking asks for a location (drive time,
 *   travel fee, route optimization) and nothing about the salon.
 * - "salon": at the groomer's salon. No location asked; the client's
 *   emails show the salon address.
 * - "both": the client chooses at booking ("Come to my home" / "I'll come
 *   to the salon").
 * Several services booked together: only the places all of them allow.
 * (An older per-service list, mobile.services, is ignored.)
 */
export type ServiceMode = "mobile" | "salon" | "both";
export type VisitChoice = "mobile" | "salon";

type MobileRuleConfig = Pick<CustomerConfig, "mobile" | "entitlements"> & Partial<Pick<CustomerConfig, "pricing" | "services">>;

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/* One service's setting (mobile when not set). */
export function serviceMode(config: Pick<CustomerConfig, "mobile"> | null | undefined, service: string): ServiceMode {
  const modes = config?.mobile?.serviceModes ?? {};
  const key = Object.keys(modes).find((k) => sameName(k, service));
  const v = key ? modes[key] : undefined;
  return v === "salon" || v === "both" ? v : "mobile";
}

/* Where a booking of `service` (one or several services) can take place. */
export function visitOptions(config: MobileRuleConfig | null | undefined, service: string | null | undefined): { mobile: boolean; salon: boolean } {
  if (!service?.trim()) return { mobile: false, salon: true };
  if (!mobileEnabled(config)) return { mobile: false, salon: true };
  const parts = splitCombo(config as Parameters<typeof splitCombo>[0], service);
  let mobile = true;
  let salon = true;
  for (const p of parts.length ? parts : [service]) {
    const m = serviceMode(config, p);
    if (m === "salon") mobile = false;
    if (m === "mobile") salon = false;
  }
  // A salon-only and a home-only service together: they can't share a
  // visit; the salon wins (no address asked).
  if (!mobile && !salon) return { mobile: false, salon: true };
  return { mobile, salon };
}

/* The client chooses (the service can be done at home or at the salon). */
export const clientChoosesVisit = (config: MobileRuleConfig | null | undefined, service: string | null | undefined) => {
  const o = visitOptions(config, service);
  return o.mobile && o.salon;
};

/*
 * Is this booking done at the client's place? When the client may choose,
 * `choice` decides ("salon" = at the salon; missing = at home, the default).
 */
export function isMobileService(
  config: MobileRuleConfig | null | undefined,
  service: string | null | undefined,
  choice?: VisitChoice | null
): boolean {
  const o = visitOptions(config, service);
  if (o.mobile && o.salon) return choice !== "salon";
  return o.mobile;
}

/* Every service on the price list is done at the client's place (no salon at all). */
export function allServicesMobile(config?: MobileRuleConfig | null): boolean {
  if (!mobileEnabled(config)) return false;
  const modes = Object.values(config?.mobile?.serviceModes ?? {});
  if (!modes.some((m) => m === "salon" || m === "both")) return true;
  const names = serviceNames(config as Parameters<typeof serviceNames>[0]);
  return names.every((n) => serviceMode(config, n) === "mobile");
}

export function unitOf(config?: Pick<CustomerConfig, "mobile"> | null): DistanceUnit {
  return config?.mobile?.unit === "mi" ? "mi" : "km";
}

/* Great-circle distance in km. */
export function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLon = rad(bLon - aLon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function driveMinutesForRoadKm(roadKm: number): number {
  const minutes = (roadKm / AVERAGE_KMH) * 60 + DRIVE_EXTRA_MINUTES;
  return Math.min(MAX_DRIVE_MINUTES, Math.ceil(minutes / 5) * 5);
}

/* Travel fee for a road distance already in the owner's unit. */
export function travelFee(mobile: Partial<MobileConfig> | null | undefined, distance: number): number {
  const free = num(mobile?.freeDistance, 0);
  const perUnit = num(mobile?.feePerUnit, 0);
  const extra = Math.max(0, distance - free);
  return Math.round(extra * perUnit * 100) / 100;
}

export function estimateTravel(
  config: Pick<CustomerConfig, "mobile">,
  base: { lat: number; lon: number },
  client: { lat: number; lon: number }
): TravelEstimate {
  const unit = unitOf(config);
  const roadKm = haversineKm(base.lat, base.lon, client.lat, client.lon) * ROAD_FACTOR;
  const distance = Math.round((unit === "mi" ? roadKm / KM_PER_MILE : roadKm) * 10) / 10;
  const max = num(config.mobile?.maxDistance, 0);

  return {
    distance,
    unit,
    driveMinutes: driveMinutesForRoadKm(roadKm),
    fee: travelFee(config.mobile, distance),
    outOfRange: max > 0 && distance > max,
  };
}

export function currencyOf(config?: Pick<CustomerConfig, "mobile"> | null): string {
  return config?.mobile?.currency?.trim().slice(0, 4) || "$";
}

export function formatMoney(amount: number, currency = "$"): string {
  const fixed = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return `${currency}${fixed}`;
}

/* "Free within 10 km, then $1.50 per km. Up to 40 km." */
/* Wording for feeSummary in the site's client language (app/lib/i18n/text/booking.ts); English if omitted. */
export type FeeTexts = {
  feeNone: string;
  feeFreeWithin: (free: number, unit: string, money: string) => string;
  feePer: (money: string, unit: string) => string;
  travelUpTo: (max: number, unit: string) => string;
};

export function feeSummary(config: Pick<CustomerConfig, "mobile">, t?: FeeTexts): string {
  const m = config.mobile;
  const unit = unitOf(config);
  const currency = currencyOf(config);
  const free = num(m?.freeDistance, 0);
  const perUnit = num(m?.feePerUnit, 0);
  const max = num(m?.maxDistance, 0);

  const parts: string[] = [];
  if (t) {
    if (!perUnit) parts.push(t.feeNone);
    else if (free > 0) parts.push(t.feeFreeWithin(free, unit, formatMoney(perUnit, currency)));
    else parts.push(t.feePer(formatMoney(perUnit, currency), unit));
    if (max > 0) parts.push(t.travelUpTo(max, unit));
    return parts.join(" ");
  }
  if (!perUnit) parts.push("No travel fee.");
  else if (free > 0) parts.push(`Free within ${free} ${unit}, then ${formatMoney(perUnit, currency)} per ${unit}.`);
  else parts.push(`Travel fee ${formatMoney(perUnit, currency)} per ${unit}.`);
  if (max > 0) parts.push(`We travel up to ${max} ${unit}.`);
  return parts.join(" ");
}

/* How long before leaving the owner gets the "time to leave" email. */
export function leaveNoticeMinutes(config?: Pick<CustomerConfig, "mobile"> | null): number {
  const n = Math.round(num(config?.mobile?.leaveNoticeMinutes, DEFAULT_LEAVE_NOTICE_MINUTES));
  return Math.min(240, Math.max(0, n));
}

/*
 * A location the client picked on the booking form's map is saved as
 * "Al Wasl Rd, Dubai (25.20481, 55.27082)": readable for the owner, and
 * the coordinates give the exact spot (no address lookup). The client can
 * still add text around it ("Villa 12, gate 3").
 */
const PINNED = /\((-?\d{1,2}\.\d{3,7}),\s*(-?\d{1,3}\.\d{3,7})\)/;

export function pinnedPoint(location?: string | null): { lat: number; lon: number; label: string } | null {
  const m = PINNED.exec(String(location ?? ""));
  if (!m) return null;
  const lat = Number(m[1]);
  const lon = Number(m[2]);
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return null;
  const label = String(location).replace(m[0], " ").replace(/\s+/g, " ").replace(/^[\s,·-]+|[\s,·-]+$/g, "");
  return { lat, lon, label };
}

export function pinnedText(label: string, lat: number, lon: number): string {
  const text = label.replace(/\s+/g, " ").trim().slice(0, 170);
  return `${text} (${lat.toFixed(5)}, ${lon.toFixed(5)})`.trim();
}

/* For reading (emails): the address without the coordinates, which only
   jumble right-to-left text; the map links carry the exact pin. */
export function displayLocation(location: string, pinnedNote = "pinned on map"): string {
  const p = pinnedPoint(location);
  if (!p) return location;
  return p.label ? `${p.label} (${pinnedNote})` : pinnedNote;
}

/* What to hand Google Maps: the exact pin when there is one. */
export function mapTarget(location: string): string {
  const p = pinnedPoint(location);
  return p ? `${p.lat},${p.lon}` : location;
}

/* Google Maps link for an address or "lat,lon" (works on phones too). */
export function mapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapTarget(query))}`;
}

/* Apple Maps directions (opens the Maps app on iPhone, the web map elsewhere). */
export function appleDirectionsUrl(location: string): string {
  return `https://maps.apple.com/?daddr=${encodeURIComponent(mapTarget(location))}&dirflg=d`;
}

export function directionsUrl(destination: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapTarget(destination))}`;
}

/*
 * Travel info carried in the booking token and stored on the
 * appointment (supabase/mobile_services.sql).
 */
export type BookingTravel = {
  location: string; // what the client typed
  lat?: number;
  lon?: number;
  distance?: number;
  unit?: DistanceUnit;
  driveMinutes?: number;
  fee?: number;
  currency?: string;
};

export const normalizeLocation = (value: unknown) =>
  String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 200);

/* Clamp untrusted travel data (from a signed token or the DB). */
export function cleanTravel(value: unknown): BookingTravel | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const location = normalizeLocation(v.location);
  if (!location) return null;

  const finite = (x: unknown, min: number, max: number) => {
    const n = Number(x);
    return x !== null && x !== undefined && x !== "" && Number.isFinite(n) && n >= min && n <= max ? n : undefined;
  };

  return {
    location,
    lat: finite(v.lat, -90, 90),
    lon: finite(v.lon, -180, 180),
    distance: finite(v.distance, 0, 100000),
    unit: v.unit === "mi" ? "mi" : "km",
    driveMinutes: finite(v.driveMinutes, 0, MAX_DRIVE_MINUTES),
    fee: finite(v.fee, 0, 1000000),
    currency: String(v.currency ?? "$").trim().slice(0, 4) || "$",
  };
}

/* "About 14 km away · ~25 min drive" */
export function travelLine(t: BookingTravel): string | null {
  if (t.distance === undefined) return null;
  const drive = t.driveMinutes ? ` · about ${t.driveMinutes} min drive` : "";
  return `About ${t.distance} ${t.unit ?? "km"} away${drive}`;
}

/* Minutes the calendar is blocked before a mobile appointment. */
export function travelBufferMinutes(t?: Pick<BookingTravel, "driveMinutes"> | null): number {
  const n = Math.round(Number(t?.driveMinutes ?? 0));
  return Number.isFinite(n) && n > 0 ? Math.min(MAX_DRIVE_MINUTES, n) : 0;
}

/* Private fields removed from the public config (the owner's home base). */
export function publicMobile(mobile: CustomerConfig["mobile"]): CustomerConfig["mobile"] {
  if (!mobile) return mobile;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { baseAddress, baseLat, baseLon, baseLabel, areaLat, areaLon, mapLat, mapLon, ...rest } = mobile;
  if (typeof baseLat !== "number" || typeof baseLon !== "number") return rest;
  // Booking form map picker: opens around the city (1 decimal, about 10 km).
  const map = { mapLat: Math.round(baseLat * 10) / 10, mapLon: Math.round(baseLon * 10) / 10 };
  // "Where we groom" map: only an approximate centre (2 decimals, about
  // 1 km), and only when the owner chose to show it.
  if (mobile.showArea) {
    return { ...rest, ...map, areaLat: Math.round(baseLat * 100) / 100, areaLon: Math.round(baseLon * 100) / 100 };
  }
  return { ...rest, ...map };
}

/* ---------------- zone days ---------------- */

export const DEFAULT_ZONE_RADIUS = 5;

/* Slots within this road distance of a neighbouring appointment are "nearby". */
export const NEARBY_KM = 5;
/* ...when that appointment ends / starts within this many minutes of the slot. */
export const NEARBY_WINDOW_MINUTES = 90;

export type ZoneMatch = { names: string[]; days: ScheduleDay[] };

const DAY_ORDER: ScheduleDay[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/* Zones that can be used: a centre, a radius and at least one day. */
export function activeZones(config?: Pick<CustomerConfig, "mobile"> | null): MobileZone[] {
  return (config?.mobile?.zones ?? []).filter(
    (z) =>
      typeof z.lat === "number" &&
      typeof z.lon === "number" &&
      Number.isFinite(z.lat) &&
      Number.isFinite(z.lon) &&
      (z.days?.length ?? 0) > 0
  );
}

/*
 * The zones a client's location is in, and the days the groomer is there.
 * null: no zones set up, or the client is in none of them (any working day).
 */
export function zoneMatch(
  config: Pick<CustomerConfig, "mobile">,
  point: { lat: number; lon: number }
): ZoneMatch | null {
  const unit = unitOf(config);
  const hits = activeZones(config).filter((z) => {
    const km = haversineKm(z.lat!, z.lon!, point.lat, point.lon);
    const distance = unit === "mi" ? km / KM_PER_MILE : km;
    return distance <= (Number(z.radius) > 0 ? Number(z.radius) : DEFAULT_ZONE_RADIUS);
  });
  if (!hits.length) return null;
  const days = new Set(hits.flatMap((z) => z.days));
  return { names: hits.map((z) => z.name), days: DAY_ORDER.filter((d) => days.has(d)) };
}

const DAY_NAMES: Record<ScheduleDay, string> = {
  Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday",
};

/* ["Tue", "Thu"] -> "Tuesdays and Thursdays" */
export function daysText(days: ScheduleDay[]): string {
  const names = days.map((d) => `${DAY_NAMES[d]}s`);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/* Road distance (km) between two points, the same estimate as travel. */
export function roadKmBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  return haversineKm(a.lat, a.lon, b.lat, b.lon) * ROAD_FACTOR;
}
