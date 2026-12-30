import "server-only";

import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { currencySymbol, servicePrice } from "@/app/lib/servicePrice";
import { cleanLines, linesTotal } from "@/app/lib/shop";

/*
 * Editor → 💰 Earnings (Pro): what the business earned per week, month or
 * year, from its bookings, plus amounts the owner adds or subtracts by hand
 * (public.revenue_adjustments, supabase/revenue_adjustments.sql).
 *
 * - Visits that have taken place (start before now), not no-shows;
 *   cancelled ones are deleted, so they never count.
 * - Each visit: listed service price (with its sale) + travel fee + shop
 *   items, before tax. Card tips (appointment_payments) separately.
 * - Days are the business's local days; weeks start on Monday.
 */

export type Period = "week" | "month" | "year";

export type RevenueBucket = {
  key: string; // 2027-W02 / 2027-01 / 2027
  label: string;
  start: string; // YYYY-MM-DD
  visits: number;
  services: number;
  travel: number;
  shop: number;
  tips: number;
  adjustments: number;
  total: number; // services + travel + shop + tips + adjustments
  cumulative: number; // running total from the first bucket shown
  missingPrices: number;
};

export type Adjustment = { id: string; date: string; amount: number; note: string | null };

export type RevenueReport = {
  currency: string;
  period: Period;
  buckets: RevenueBucket[];
  adjustments: Adjustment[];
  adjustmentsReady: boolean; // false: supabase/revenue_adjustments.sql not run yet
};

const round2 = (n: number) => Math.round(n * 100) / 100;
const COUNT: Record<Period, number> = { week: 12, month: 12, year: 5 };

function localDate(ms: number, tz: string | null): Temporal.PlainDate {
  if (tz) {
    try {
      return Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(tz).toPlainDate();
    } catch {
      // bad time zone: UTC below
    }
  }
  return Temporal.PlainDate.from(new Date(ms).toISOString().slice(0, 10));
}

/* The bucket a day falls in: its start day, key and label. */
function bucketOf(d: Temporal.PlainDate, period: Period) {
  if (period === "week") {
    const start = d.subtract({ days: d.dayOfWeek - 1 });
    const end = start.add({ days: 6 });
    const fmt = (x: Temporal.PlainDate) => x.toLocaleString("en-US", { month: "short", day: "numeric" });
    return { start, key: start.toString(), label: `${fmt(start)} – ${fmt(end)}` };
  }
  if (period === "month") {
    const start = d.with({ day: 1 });
    return { start, key: start.toString().slice(0, 7), label: start.toLocaleString("en-US", { month: "long", year: "numeric" }) };
  }
  const start = d.with({ month: 1, day: 1 });
  return { start, key: String(d.year), label: String(d.year) };
}

const startOfMs = (d: Temporal.PlainDate, tz: string | null) => {
  if (tz) {
    try {
      return d.toZonedDateTime({ timeZone: tz }).epochMilliseconds;
    } catch {
      // UTC below
    }
  }
  return Date.parse(`${d.toString()}T00:00:00Z`);
};

export async function revenueReport(siteId: string, customer: CustomerConfig, period: Period, now = Date.now()): Promise<RevenueReport> {
  const tz = customer.timeZone?.trim() || null;
  const today = localDate(now, tz);

  // The periods shown, oldest first (the current one last).
  const first = bucketOf(
    period === "week" ? today.subtract({ weeks: COUNT.week - 1 }) : period === "month" ? today.subtract({ months: COUNT.month - 1 }) : today.subtract({ years: COUNT.year - 1 }),
    period
  ).start;
  const buckets = new Map<string, RevenueBucket>();
  for (let d = first; Temporal.PlainDate.compare(d, today) <= 0; d = period === "week" ? d.add({ weeks: 1 }) : period === "month" ? d.add({ months: 1 }) : d.add({ years: 1 })) {
    const b = bucketOf(d, period);
    buckets.set(b.key, { key: b.key, label: b.label, start: b.start.toString(), visits: 0, services: 0, travel: 0, shop: 0, tips: 0, adjustments: 0, total: 0, cumulative: 0, missingPrices: 0 });
  }
  const fromMs = startOfMs(first, tz);
  const db = getSupabase();

  // Visits that took place.
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; from < 20_000; from += 1000) {
    const { data, error } = await db
      .from("booking_appointments")
      .select("*")
      .eq("site_id", siteId)
      .gte("appointment_at", new Date(fromMs).toISOString())
      .lt("appointment_at", new Date(now).toISOString())
      .order("appointment_at")
      .range(from, from + 999);
    if (error) throw new Error(`appointments: ${error.message}`);
    rows.push(...((data ?? []) as Record<string, unknown>[]));
    if (!data || data.length < 1000) break;
  }
  const visits = rows.filter((r) => String(r.status ?? "confirmed") !== "no_show");

  // Card tips for those visits.
  const tips = new Map<string, number>();
  const uids = visits.map((r) => String(r.event_uid));
  for (let i = 0; i < uids.length; i += 200) {
    const { data } = await db.from("appointment_payments").select("event_uid, tip_cents, status, kind").eq("site_id", siteId).in("event_uid", uids.slice(i, i + 200));
    for (const p of (data ?? []) as { event_uid: string; tip_cents: number | null; status: string; kind: string }[]) {
      if (p.status === "paid" && p.kind === "service" && p.tip_cents) tips.set(p.event_uid, (tips.get(p.event_uid) ?? 0) + p.tip_cents / 100);
    }
  }

  for (const r of visits) {
    const b = buckets.get(bucketOf(localDate(new Date(String(r.appointment_at)).getTime(), tz), period).key);
    if (!b) continue;
    const price = servicePrice(customer, String(r.service ?? "")).amount;
    const fee = Number(r.travel_fee);
    b.visits++;
    if (price === null) b.missingPrices++;
    else b.services += price;
    if (Number.isFinite(fee) && fee > 0) b.travel += fee;
    b.shop += linesTotal(cleanLines(r.shop_items));
    b.tips += tips.get(String(r.event_uid)) ?? 0;
  }

  // Amounts added or subtracted by hand.
  let adjustments: Adjustment[] = [];
  let adjustmentsReady = true;
  const { data: adj, error: adjError } = await db
    .from("revenue_adjustments")
    .select("id, date, amount, note")
    .eq("site_id", siteId)
    .gte("date", first.toString())
    .lte("date", today.toString())
    .order("date", { ascending: false })
    .limit(2000);
  if (adjError) adjustmentsReady = false;
  else {
    adjustments = ((adj ?? []) as { id: string; date: string; amount: number | string; note: string | null }[]).map((a) => ({
      id: a.id,
      date: String(a.date),
      amount: Number(a.amount),
      note: a.note,
    }));
    for (const a of adjustments) {
      const b = buckets.get(bucketOf(Temporal.PlainDate.from(a.date), period).key);
      if (b) b.adjustments += a.amount;
    }
  }

  let running = 0;
  const list = [...buckets.values()].map((b) => {
    const total = round2(b.services + b.travel + b.shop + b.tips + b.adjustments);
    running = round2(running + total);
    return {
      ...b,
      services: round2(b.services),
      travel: round2(b.travel),
      shop: round2(b.shop),
      tips: round2(b.tips),
      adjustments: round2(b.adjustments),
      total,
      cumulative: running,
    };
  });

  return { currency: currencySymbol(customer), period, buckets: list, adjustments, adjustmentsReady };
}

export async function addAdjustment(siteId: string, input: { date: string; amount: number; note?: string }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error("Choose a date.");
  const amount = round2(Number(input.amount));
  if (!Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 1_000_000) throw new Error("Enter an amount (use - to subtract).");
  const { error } = await getSupabase()
    .from("revenue_adjustments")
    .insert({ site_id: siteId, date: input.date, amount, note: input.note?.trim().slice(0, 200) || null });
  if (error) throw new Error(/revenue_adjustments/.test(error.message) ? "Run supabase/revenue_adjustments.sql first." : error.message);
}

export async function removeAdjustment(siteId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await getSupabase().from("revenue_adjustments").delete().eq("id", id).eq("site_id", siteId);
}
