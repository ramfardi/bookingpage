import "server-only";

import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { localToEpoch } from "@/app/lib/bookingConflicts";
import { resolveBase } from "@/app/lib/mobileTravel";
import { unitOf } from "@/app/lib/mobileService";
import { routeKm, driveMinutesForKm, toUnit, type Point } from "@/app/lib/routePlan";
import { currencySymbol, servicePrice } from "@/app/lib/servicePrice";

/*
 * Mobile groomers: a month of driving and earnings, per day.
 * - Distance: base -> that day's mobile visits (time order) -> base,
 *   estimated like travel fees. No-shows count (you still drove there).
 * - Earnings: listed service price + travel fee; no-shows excluded.
 * Only appointments that have already started. For tax records the CRA
 * expects a logbook; this is an estimate to help keep one.
 */

export type ReportDay = {
  date: string;
  visits: number;
  mobileVisits: number;
  distance: number; // in unit
  driveMinutes: number;
  travelFees: number;
  serviceRevenue: number;
  total: number;
};

export type MonthReport = {
  month: string; // YYYY-MM
  unit: "km" | "mi";
  currency: string;
  hasBase: boolean;
  days: ReportDay[];
  totals: Omit<ReportDay, "date"> & { workDays: number };
  missingPrices: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function getMonthReport(siteId: string, customer: CustomerConfig, month: string, now = Date.now()): Promise<MonthReport> {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("Invalid month.");
  const tz = customer.timeZone?.trim() || "UTC";
  const first = Temporal.PlainDate.from(`${month}-01`);
  const next = first.add({ months: 1 });
  const fromMs = localToEpoch(first.toString(), "00:00", tz) ?? Date.parse(`${month}-01T00:00:00Z`);
  const toMs = Math.min(localToEpoch(next.toString(), "00:00", tz) ?? fromMs + 31 * 86400000, now);

  const { data, error } = await getSupabase()
    .from("booking_appointments")
    .select("*")
    .eq("site_id", siteId)
    .gte("appointment_at", new Date(fromMs).toISOString())
    .lt("appointment_at", new Date(toMs).toISOString())
    .order("appointment_at", { ascending: true })
    .limit(2000);
  if (error) throw new Error(`appointments: ${error.message}`);

  let base: Point | null = null;
  try {
    const b = await resolveBase(siteId, customer);
    base = b ? { lat: b.lat, lon: b.lon } : null;
  } catch {
    base = null;
  }

  const unit = unitOf(customer);
  const byDay = new Map<string, Record<string, unknown>[]>();
  for (const r of (data ?? []) as Record<string, unknown>[]) {
    const ms = new Date(String(r.appointment_at)).getTime();
    const date = Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(tz).toPlainDate().toString();
    byDay.set(date, [...(byDay.get(date) ?? []), r]);
  }

  let missingPrices = 0;
  const days: ReportDay[] = [...byDay.entries()].map(([date, rows]) => {
    const points: Point[] = [];
    let travelFees = 0;
    let serviceRevenue = 0;
    for (const r of rows) {
      const lat = Number(r.client_lat);
      const lon = Number(r.client_lon);
      if (r.client_lat != null && r.client_lon != null && Number.isFinite(lat) && Number.isFinite(lon)) points.push({ lat, lon });
      if (r.status === "no_show") continue;
      const fee = Number(r.travel_fee);
      if (r.travel_fee != null && Number.isFinite(fee)) travelFees += fee;
      const price = servicePrice(customer, String(r.service ?? "")).amount;
      if (price === null) missingPrices += 1;
      else serviceRevenue += price;
    }
    const km = routeKm(base, points);
    return {
      date,
      visits: rows.length,
      mobileVisits: points.length,
      distance: toUnit(km, unit),
      driveMinutes: driveMinutesForKm(km),
      travelFees: round2(travelFees),
      serviceRevenue: round2(serviceRevenue),
      total: round2(travelFees + serviceRevenue),
    };
  });

  const sum = (k: keyof Omit<ReportDay, "date">) => round2(days.reduce((s, d) => s + Number(d[k]), 0));
  return {
    month,
    unit,
    currency: currencySymbol(customer),
    hasBase: Boolean(base),
    days,
    totals: {
      visits: sum("visits"),
      mobileVisits: sum("mobileVisits"),
      distance: Math.round(sum("distance") * 10) / 10,
      driveMinutes: sum("driveMinutes"),
      travelFees: sum("travelFees"),
      serviceRevenue: sum("serviceRevenue"),
      total: sum("total"),
      workDays: days.length,
    },
    missingPrices,
  };
}
