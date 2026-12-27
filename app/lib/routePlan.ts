import { AVERAGE_KMH, KM_PER_MILE, ROAD_FACTOR, haversineKm, mapTarget } from "./mobileService";

/*
 * Mobile groomer routes: distance of a day's drive, a shorter order,
 * and a Google Maps link for the whole day. Pure, safe in the browser.
 *
 * Distances are estimates (straight line x ROAD_FACTOR), like travel fees.
 * The suggested order never moves appointments: times are agreed with
 * clients, so the groomer decides whether to reschedule.
 */

export type Point = { lat: number; lon: number };

const road = (a: Point, b: Point) => haversineKm(a.lat, a.lon, b.lat, b.lon) * ROAD_FACTOR;

/* Base -> stops in this order -> back to base (km). */
export function routeKm(base: Point | null, stops: Point[]): number {
  if (!stops.length) return 0;
  let km = 0;
  if (base) km += road(base, stops[0]);
  for (let i = 1; i < stops.length; i++) km += road(stops[i - 1], stops[i]);
  if (base) km += road(stops[stops.length - 1], base);
  return Math.round(km * 10) / 10;
}

export const driveMinutesForKm = (km: number) => Math.round((km / AVERAGE_KMH) * 60);

/*
 * Shortest round trip from the base through every stop: nearest neighbour,
 * then 2-opt. Exact enough for a groomer's 3-10 stops. Returns indexes.
 */
export function bestOrder(base: Point | null, stops: Point[]): number[] {
  const n = stops.length;
  if (n <= 2) return stops.map((_, i) => i);

  const start = base ?? stops[0];
  const left = new Set(stops.map((_, i) => i));
  const order: number[] = [];
  let here = start;
  while (left.size) {
    let best = -1;
    let bestKm = Infinity;
    for (const i of left) {
      const km = road(here, stops[i]);
      if (km < bestKm) {
        bestKm = km;
        best = i;
      }
    }
    order.push(best);
    left.delete(best);
    here = stops[best];
  }

  const total = (o: number[]) => routeKm(base, o.map((i) => stops[i]));
  let improved = true;
  let guard = 0;
  while (improved && guard++ < 50) {
    improved = false;
    for (let i = 0; i < n - 1; i++) {
      for (let k = i + 1; k < n; k++) {
        const candidate = [...order.slice(0, i), ...order.slice(i, k + 1).reverse(), ...order.slice(k + 1)];
        if (total(candidate) + 0.05 < total(order)) {
          order.splice(0, n, ...candidate);
          improved = true;
        }
      }
    }
  }
  return order;
}

export function toUnit(km: number, unit: "km" | "mi"): number {
  return Math.round((unit === "mi" ? km / KM_PER_MILE : km) * 10) / 10;
}

/*
 * Google Maps directions through every stop, in order (opens the app on
 * phones). Starts from the groomer's current location; ends back at the
 * base when given. Google allows up to 9 waypoints in a link.
 */
export function googleMapsRouteUrl(stops: { location?: string | null; lat?: number | null; lon?: number | null }[], base?: Point | null): string | null {
  const places = stops
    .map((s) => (s.location?.trim() ? mapTarget(s.location.trim()) : s.lat != null && s.lon != null ? `${s.lat},${s.lon}` : ""))
    .filter(Boolean);
  if (!places.length) return null;

  const destination = base ? `${base.lat},${base.lon}` : places[places.length - 1];
  const waypoints = (base ? places : places.slice(0, -1)).slice(0, 9);
  const url = new URL("https://www.google.com/maps/dir/");
  url.searchParams.set("api", "1");
  url.searchParams.set("destination", destination);
  url.searchParams.set("travelmode", "driving");
  if (waypoints.length) url.searchParams.set("waypoints", waypoints.join("|"));
  return url.toString();
}
