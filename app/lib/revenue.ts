import "server-only";

import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { currencySymbol, servicePrice } from "@/app/lib/servicePrice";
import { cleanLines, linesTotal } from "@/app/lib/shop";
import { teamEarnings } from "@/app/lib/staffEarnings";
import { expenseHits, listExpenses, type Expense } from "@/app/lib/expenses";
import { businessInCanada } from "@/app/lib/canada";
import { provinceOf, reportProvince, taxKind, type TaxKind } from "@/app/lib/canadaTax";
import { TAXABLE_EXPENSE_CATEGORIES, choosePlace, cleanRates, placeFromContact, placeOf, type SimpleRate } from "@/app/lib/salesTaxSimple";
import { ownerLanguage } from "@/app/lib/i18n/owner";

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
 * - Teams (at least one groomer besides the owner): each period also says
 *   what goes to the groomers (commission, clocked-hours pay and their card
 *   tips, from app/lib/staffEarnings.ts) and what the business keeps.
 * - Expenses (app/lib/expenses.ts) come off too: profit = total - team pay
 *   - expenses. "Set aside for taxes" is a share of the profit the groomer
 *   chooses (customer.accounting.setAsidePercent).
 * - Sales tax, per month: taxable sales and expenses for the simple
 *   estimate (every country, app/lib/salesTaxSimple.ts), and in Canada the
 *   tax on invoices and noted on expenses (app/lib/canadaTax.ts).
 */

export type Period = "week" | "month" | "year";

/* One groomer's pay in a period (teams only). */
export type TeamPayPerson = { staffId: string; name: string; color: string; removed: boolean; commission: number; hourly: number; minutes: number; tips: number; pay: number };

/* Team pay in a period: groomers only (the owner keeps the rest). */
export type TeamPay = { commission: number; hourly: number; tips: number; pay: number; kept: number; people: TeamPayPerson[] };

export type RevenueBucket = {
  key: string; // 2027-01-04 (week start) / 2027-01 / 2027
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
  team?: TeamPay; // only when the business has groomers besides the owner
  expenses: number;
  expensesByCategory: Record<string, number>;
  profit: number; // total - team pay - expenses
  setAside: number; // setAsidePercent of the profit (0 when none)
};

export type Adjustment = { id: string; date: string; amount: number; note: string | null };

/* Sales tax for one month (Canada). */
export type TaxMonth = {
  month: string; // YYYY-MM
  collected: Record<TaxKind, number>; // from invoices sent that month
  other: number; // tax lines with another name
  gstPaid: number; // GST/HST paid on expenses (ITCs)
  qstPaid: number; // QST paid on expenses (ITRs)
  invoices: number;
  sales: number; // services + travel + shop from visits that took place (simple estimate)
  taxableExpenses: number; // expenses in categories that usually include tax (simple estimate)
};

export type SalesTax = {
  canada: boolean; // the invoice-based report is for Canada only
  province: string | null; // invoice report: null until chosen
  months: TaxMonth[]; // oldest first, the last 24 months
  invoiceTaxes: { name: string; rate: number }[]; // what invoices add now (Payments)
  simple: {
    place: string | null; // null: not chosen yet
    customRates: SimpleRate[] | null; // the groomer's own rates (null: the place's); manual only
    pricesIncludeTax: boolean | null; // null: the place's usual way
    auto: boolean; // automatic: place from Contact info, the place's rates
    autoAvailable: boolean; // Contact info gives a place
    suggested: boolean; // manual, not confirmed: place is a suggestion from the signup place
  };
  mode: "simple" | "invoices";
};

export type RevenueReport = {
  currency: string;
  period: Period;
  buckets: RevenueBucket[];
  adjustments: Adjustment[];
  adjustmentsReady: boolean; // false: supabase/revenue_adjustments.sql not run yet
  hasTeam: boolean; // groomers besides the owner: show team pay
  expenses: Expense[]; // everything entered up to today, newest first
  expensesReady: boolean; // false: supabase/accounting.sql not run yet
  setAsidePercent: number; // 0: off
  salesTax: SalesTax | null;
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

export const setAsidePercentOf = (customer: CustomerConfig) => {
  const p = Number(customer.accounting?.setAsidePercent);
  return Number.isFinite(p) && p > 0 && p <= 60 ? Math.round(p) : 0;
};

/* The last 12 weeks / 12 months / 5 years, up to today. */
export async function revenueReport(siteId: string, customer: CustomerConfig, period: Period, now = Date.now()): Promise<RevenueReport> {
  const tz = customer.timeZone?.trim() || null;
  const today = localDate(now, tz);
  const first = bucketOf(
    period === "week" ? today.subtract({ weeks: COUNT.week - 1 }) : period === "month" ? today.subtract({ months: COUNT.month - 1 }) : today.subtract({ years: COUNT.year - 1 }),
    period
  ).start;
  return buildReport(siteId, customer, period, first, today, now, { salesTax: true });
}

/*
 * The report for the days first..last (business-local, inclusive, never past
 * today), in buckets of `period`. Used for the Earnings tab and the
 * year-end pack (app/lib/yearEnd.ts).
 */
export async function buildReport(
  siteId: string,
  customer: CustomerConfig,
  period: Period,
  first: Temporal.PlainDate,
  lastDay: Temporal.PlainDate,
  now = Date.now(),
  opts: { salesTax?: boolean } = {}
): Promise<RevenueReport> {
  const tz = customer.timeZone?.trim() || null;
  const today = localDate(now, tz);
  const last = Temporal.PlainDate.compare(lastDay, today) > 0 ? today : lastDay;

  const buckets = new Map<string, RevenueBucket>();
  for (let d = first; Temporal.PlainDate.compare(d, last) <= 0; d = period === "week" ? d.add({ weeks: 1 }) : period === "month" ? d.add({ months: 1 }) : d.add({ years: 1 })) {
    const b = bucketOf(d, period);
    buckets.set(b.key, {
      key: b.key, label: b.label, start: b.start.toString(),
      visits: 0, services: 0, travel: 0, shop: 0, tips: 0, adjustments: 0, total: 0, cumulative: 0, missingPrices: 0,
      expenses: 0, expensesByCategory: {}, profit: 0, setAside: 0,
    });
  }
  const bucketKey = (day: string) => bucketOf(Temporal.PlainDate.from(day), period).key;
  const fromMs = startOfMs(first, tz);
  const endMs = Math.min(now, startOfMs(last.add({ days: 1 }), tz));
  const db = getSupabase();

  // Visits that took place.
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; from < 20_000; from += 1000) {
    const { data, error } = await db
      .from("booking_appointments")
      .select("*")
      .eq("site_id", siteId)
      .gte("appointment_at", new Date(fromMs).toISOString())
      .lt("appointment_at", new Date(Math.max(fromMs, endMs)).toISOString())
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
    .lte("date", last.toString())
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
      const b = buckets.get(bucketKey(a.date));
      if (b) b.adjustments += a.amount;
    }
  }

  // Expenses (one-off and monthly).
  const { expenses, ready: expensesReady } = await listExpenses(siteId, today.toString());
  for (const hit of expenseHits(expenses, first.toString(), last.toString())) {
    const b = buckets.get(bucketKey(hit.on));
    if (!b) continue;
    b.expenses += hit.amount;
    b.expensesByCategory[hit.category] = (b.expensesByCategory[hit.category] ?? 0) + hit.amount;
  }

  // Team pay: groomers' commission, hourly pay and tips, per period.
  const hasTeam = (customer.staff?.members ?? []).some((m) => !m.hidden);
  const teamBy = new Map<string, Map<string, TeamPayPerson>>();
  if (hasTeam) {
    try {
      const team = await teamEarnings(siteId, customer, first.toString(), last.toString(), now);
      const add = (date: string, g: { staffId: string; name: string; color: string; removed: boolean }, part: "commission" | "hourly" | "minutes" | "tips", amount: number) => {
        if (!amount) return;
        const key = bucketKey(date);
        if (!buckets.has(key)) return;
        const people = teamBy.get(key) ?? new Map<string, TeamPayPerson>();
        teamBy.set(key, people);
        const p = people.get(g.staffId) ?? { staffId: g.staffId, name: g.name, color: g.color, removed: g.removed, commission: 0, hourly: 0, minutes: 0, tips: 0, pay: 0 };
        people.set(g.staffId, p);
        p[part] += amount;
      };
      for (const g of team.groomers) {
        if (g.owner) continue; // the owner's visits and tips stay with the business
        for (const l of g.lines) {
          add(l.date, g, "commission", l.commission ?? 0);
          add(l.date, g, "tips", l.tip);
        }
        for (const s of g.shifts) {
          if (s.open) continue; // still clocked in: not counted yet
          add(s.date, g, "hourly", s.pay ?? 0);
          add(s.date, g, "minutes", s.minutes);
        }
      }
    } catch (e) {
      console.error("Earnings: team pay failed:", e);
    }
  }

  const setAsidePercent = setAsidePercentOf(customer);
  let running = 0;
  const list = [...buckets.values()].map((b) => {
    const total = round2(b.services + b.travel + b.shop + b.tips + b.adjustments);
    running = round2(running + total);
    let team: TeamPay | undefined;
    if (hasTeam) {
      const people = [...(teamBy.get(b.key)?.values() ?? [])]
        .map((p) => ({ ...p, commission: round2(p.commission), hourly: round2(p.hourly), tips: round2(p.tips), pay: round2(p.commission + p.hourly + p.tips) }))
        .sort((x, y) => y.pay - x.pay);
      const sum = (f: (p: TeamPayPerson) => number) => round2(people.reduce((n, p) => n + f(p), 0));
      const pay = sum((p) => p.pay);
      team = { commission: sum((p) => p.commission), hourly: sum((p) => p.hourly), tips: sum((p) => p.tips), pay, kept: round2(total - pay), people };
    }
    const expensesTotal = round2(b.expenses);
    const profit = round2(total - (team?.pay ?? 0) - expensesTotal);
    return {
      ...b,
      services: round2(b.services),
      travel: round2(b.travel),
      shop: round2(b.shop),
      tips: round2(b.tips),
      adjustments: round2(b.adjustments),
      total,
      cumulative: running,
      ...(team ? { team } : {}),
      expenses: expensesTotal,
      expensesByCategory: Object.fromEntries(Object.entries(b.expensesByCategory).map(([k, v]) => [k, round2(v)])),
      profit,
      setAside: setAsidePercent ? round2((Math.max(0, profit) * setAsidePercent) / 100) : 0,
    };
  });

  const salesTax = opts.salesTax ? await salesTaxMonths(siteId, customer, expenses, today, tz) : null;

  return {
    currency: currencySymbol(customer),
    period,
    buckets: list,
    adjustments,
    adjustmentsReady,
    hasTeam,
    expenses,
    expensesReady,
    setAsidePercent,
    salesTax,
  };
}

/*
 * Sales tax per month for the last 24 months (or from..to for the year-end
 * pack).
 * - Simple estimate (everyone): taxable sales from visits that took place
 *   and expenses in taxable categories.
 * - Canada, from invoices: tax lines on invoices sent to clients (sent or
 *   paid; drafts don't count), on the day they were sent, and the GST/HST
 *   and QST noted on expenses.
 */
export async function salesTaxMonths(
  siteId: string,
  customer: CustomerConfig,
  expenses: Expense[],
  today: Temporal.PlainDate,
  tz: string | null,
  range?: { from: Temporal.PlainDate; to: Temporal.PlainDate }
): Promise<SalesTax> {
  const from = range?.from ?? today.with({ day: 1 }).subtract({ months: 23 });
  const to = range?.to ?? today;
  const months = new Map<string, TaxMonth>();
  for (let m = from.toPlainYearMonth(); Temporal.PlainYearMonth.compare(m, to.toPlainYearMonth()) <= 0; m = m.add({ months: 1 })) {
    months.set(m.toString(), { month: m.toString(), collected: { GST: 0, HST: 0, QST: 0, PST: 0 }, other: 0, gstPaid: 0, qstPaid: 0, invoices: 0, sales: 0, taxableExpenses: 0 });
  }
  const canada = businessInCanada(customer);

  // Taxable sales: services, travel fees and shop items of visits that took place.
  const db = getSupabase();
  const endMs = Math.min(Date.now(), startOfMs(to.add({ days: 1 }), tz));
  for (let off = 0; off < 40_000; off += 1000) {
    const { data: rows, error } = await db
      .from("booking_appointments")
      .select("appointment_at, service, travel_fee, shop_items, status")
      .eq("site_id", siteId)
      .gte("appointment_at", new Date(startOfMs(from, tz)).toISOString())
      .lt("appointment_at", new Date(endMs).toISOString())
      .order("appointment_at")
      .range(off, off + 999);
    if (error) throw new Error(`appointments: ${error.message}`);
    for (const r of (rows ?? []) as Record<string, unknown>[]) {
      if (String(r.status ?? "confirmed") === "no_show") continue;
      const m = months.get(localDate(new Date(String(r.appointment_at)).getTime(), tz).toString().slice(0, 7));
      if (!m) continue;
      const fee = Number(r.travel_fee);
      m.sales += (servicePrice(customer, String(r.service ?? "")).amount ?? 0) + (Number.isFinite(fee) && fee > 0 ? fee : 0) + linesTotal(cleanLines(r.shop_items));
    }
    if (!rows || rows.length < 1000) break;
  }

  const { data } = await db
    .from("invoices")
    .select("items, status, sent_at")
    .eq("site_id", siteId)
    .in("status", ["sent", "paid"])
    .gte("sent_at", new Date(startOfMs(from, tz)).toISOString())
    .lt("sent_at", new Date(startOfMs(to.add({ days: 1 }), tz)).toISOString())
    .limit(10_000);
  for (const inv of (data ?? []) as { items: unknown; sent_at: string | null }[]) {
    if (!inv.sent_at) continue;
    const m = months.get(localDate(Date.parse(inv.sent_at), tz).toString().slice(0, 7));
    if (!m) continue;
    let counted = false;
    for (const item of Array.isArray(inv.items) ? (inv.items as { label?: string; cents?: number; kind?: string }[]) : []) {
      if (item?.kind !== "tax") continue;
      const amount = Number(item.cents) / 100;
      if (!Number.isFinite(amount)) continue;
      const kind = taxKind(String(item.label ?? ""));
      if (kind) m.collected[kind] += amount;
      else m.other += amount;
      counted = true;
    }
    if (counted) m.invoices++;
  }

  for (const hit of expenseHits(expenses, from.toString(), to.toString())) {
    const m = months.get(hit.on.slice(0, 7));
    if (!m) continue;
    m.gstPaid += hit.gstPaid ?? 0;
    m.qstPaid += hit.qstPaid ?? 0;
    if (TAXABLE_EXPENSE_CATEGORIES.includes(hit.category)) m.taxableExpenses += hit.amount;
  }

  const r = (m: TaxMonth): TaxMonth => ({
    ...m,
    collected: { GST: round2(m.collected.GST), HST: round2(m.collected.HST), QST: round2(m.collected.QST), PST: round2(m.collected.PST) },
    other: round2(m.other),
    gstPaid: round2(m.gstPaid),
    qstPaid: round2(m.qstPaid),
    sales: round2(m.sales),
    taxableExpenses: round2(m.taxableExpenses),
  });

  const a = customer.accounting;
  const choice = choosePlace(a, { canada, ownerLanguage: ownerLanguage(customer), signupCountry: customer.signupCountry, signupRegion: customer.signupRegion, contact: customer.contact });
  return {
    canada,
    // Invoice report: the chosen province, else Contact info, else Quebec for French editors.
    province: provinceOf(a?.province) ? a!.province! : placeFromContact(customer.contact)?.startsWith("CA-") ? placeFromContact(customer.contact)!.slice(3) : reportProvince(a, ownerLanguage(customer)),
    months: [...months.values()].map(r),
    invoiceTaxes: customer.payments?.taxes ?? [],
    simple: {
      place: placeOf(choice.place) ? choice.place : null,
      customRates: choice.auto ? null : cleanRates(a?.taxRates),
      pricesIncludeTax: typeof a?.pricesIncludeTax === "boolean" ? a.pricesIncludeTax : null,
      auto: choice.auto,
      autoAvailable: choice.autoAvailable,
      suggested: choice.suggested,
    },
    mode: canada && a?.taxMode === "invoices" ? "invoices" : "simple",
  };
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
