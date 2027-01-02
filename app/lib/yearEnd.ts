import "server-only";

import { Temporal } from "@js-temporal/polyfill";

import { SafeResend as Resend } from "@/app/lib/safeResend";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { buildReport, salesTaxMonths, type RevenueReport, type SalesTax } from "@/app/lib/revenue";
import { getMonthReport } from "@/app/lib/mileageReport";
import { EXPENSE_CATEGORIES } from "@/app/lib/expenseCategories";
import { provinceOf } from "@/app/lib/canadaTax";
import { placeOf, ratesFor, simpleTax, type SimpleTaxResult } from "@/app/lib/salesTaxSimple";
import { getEntitlements } from "@/app/lib/plan";
import { editUrlFor } from "@/app/lib/siteAccess";
import { EmailBuilder, SIMPLEBOOKME_THEME, ACCENTS, bold } from "@/app/lib/email/template";
import { ownerLanguage, ownerLocale, ownerT } from "@/app/lib/i18n/owner";

/*
 * Year-end pack for the accountant (editor -> 💰 Earnings -> Year-end pack,
 * Pro): one year's income by category, team pay, expenses by category,
 * profit, "set aside for taxes", sales tax (Canada) and distance driven
 * (mobile groomers), with a month-by-month table. Downloaded as CSV.
 *
 * In January the daily cron emails Pro groomers last year's headline numbers
 * with a link to their editor (once per site and year, public.year_end_emails,
 * supabase/accounting.sql).
 */

export type YearPack = {
  year: number;
  business: string;
  currency: string;
  complete: boolean; // false: the year isn't over yet (totals so far)
  visits: number;
  income: { services: number; travel: number; shop: number; tips: number; adjustments: number; total: number };
  team: { commission: number; hourly: number; tips: number; pay: number } | null;
  expenses: { byCategory: Record<string, number>; total: number };
  profit: number;
  setAsidePercent: number;
  setAside: number;
  salesTax:
    | (SalesTax & {
        totals: { GST: number; HST: number; QST: number; PST: number; other: number; gstPaid: number; qstPaid: number; invoices: number };
        // Simple estimate from where they're based (null: no place chosen)
        estimate: { place: string; rates: string; pricesIncludeTax: boolean; result: SimpleTaxResult } | null;
      })
    | null;
  distance: { value: number; unit: "km" | "mi" } | null;
  months: RevenueReport["buckets"];
  missingPrices: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

function localToday(tz: string | null, now: number) {
  try {
    if (tz) return Temporal.Instant.fromEpochMilliseconds(now).toZonedDateTimeISO(tz).toPlainDate();
  } catch {
    // UTC below
  }
  return Temporal.PlainDate.from(new Date(now).toISOString().slice(0, 10));
}

export async function yearPack(siteId: string, customer: CustomerConfig, year: number, now = Date.now()): Promise<YearPack> {
  if (!Number.isInteger(year) || year < 2020 || year > 2100) throw new Error("Invalid year.");
  const tz = customer.timeZone?.trim() || null;
  const today = localToday(tz, now);
  if (year > today.year) throw new Error("Invalid year.");
  const first = Temporal.PlainDate.from({ year, month: 1, day: 1 });
  const last = Temporal.PlainDate.from({ year, month: 12, day: 31 });

  const report = await buildReport(siteId, customer, "month", first, last, now);
  const sum = (f: (b: RevenueReport["buckets"][number]) => number) => round2(report.buckets.reduce((n, b) => n + f(b), 0));

  const byCategory: Record<string, number> = {};
  for (const b of report.buckets) for (const [k, v] of Object.entries(b.expensesByCategory)) byCategory[k] = round2((byCategory[k] ?? 0) + v);

  let salesTax: YearPack["salesTax"] = null;
  {
    const end = Temporal.PlainDate.compare(last, today) > 0 ? today : last;
    const st = await salesTaxMonths(siteId, customer, report.expenses, today, tz, { from: first, to: end });
    const t = (f: (m: SalesTax["months"][number]) => number) => round2(st.months.reduce((n, m) => n + f(m), 0));
    salesTax = {
      ...st,
      totals: {
        GST: t((m) => m.collected.GST),
        HST: t((m) => m.collected.HST),
        QST: t((m) => m.collected.QST),
        PST: t((m) => m.collected.PST),
        other: t((m) => m.other),
        gstPaid: t((m) => m.gstPaid),
        qstPaid: t((m) => m.qstPaid),
        invoices: t((m) => m.invoices),
      },
      estimate: null,
    };
    const place = placeOf(st.simple.place);
    if (place) {
      const rates = ratesFor(place, st.simple.customRates);
      const includeTax = st.simple.pricesIncludeTax ?? Boolean(place.includeTax);
      salesTax.estimate = {
        place: place.name,
        rates: rates.map((r) => `${r.name} ${r.rate}%`).join(" + "),
        pricesIncludeTax: includeTax,
        result: simpleTax({ sales: t((m) => m.sales), taxableExpenses: t((m) => m.taxableExpenses) }, rates, includeTax),
      };
    }
  }

  // Mobile groomers: distance driven, month by month (an estimate, see mileageReport.ts).
  let distance: YearPack["distance"] = null;
  if (customer.mobile?.enabled) {
    try {
      let value = 0;
      let unit: "km" | "mi" = "km";
      for (const b of report.buckets) {
        const m = await getMonthReport(siteId, customer, b.key, now);
        value += m.totals.distance;
        unit = m.unit;
      }
      distance = { value: Math.round(value), unit };
    } catch (e) {
      console.error("Year pack: distance failed:", e);
    }
  }

  const team = report.hasTeam
    ? { commission: sum((b) => b.team?.commission ?? 0), hourly: sum((b) => b.team?.hourly ?? 0), tips: sum((b) => b.team?.tips ?? 0), pay: sum((b) => b.team?.pay ?? 0) }
    : null;
  const income = { services: sum((b) => b.services), travel: sum((b) => b.travel), shop: sum((b) => b.shop), tips: sum((b) => b.tips), adjustments: sum((b) => b.adjustments), total: sum((b) => b.total) };
  const expensesTotal = sum((b) => b.expenses);
  const profit = round2(income.total - (team?.pay ?? 0) - expensesTotal);

  return {
    year,
    business: customer.businessName?.trim() || "",
    currency: report.currency,
    complete: Temporal.PlainDate.compare(last, today) < 0,
    visits: report.buckets.reduce((n, b) => n + b.visits, 0),
    income,
    team,
    expenses: { byCategory, total: expensesTotal },
    profit,
    setAsidePercent: report.setAsidePercent,
    setAside: report.setAsidePercent ? round2((Math.max(0, profit) * report.setAsidePercent) / 100) : 0,
    salesTax,
    distance,
    months: report.buckets,
    missingPrices: report.buckets.reduce((n, b) => n + b.missingPrices, 0),
  };
}

/* The pack as a CSV for the accountant (English, amounts without currency signs). */
export function yearPackCsv(p: YearPack): string {
  const cell = (v: unknown) => {
    const s = v === null || v === undefined ? "" : typeof v === "number" ? v.toFixed(2) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const row = (...cells: unknown[]) => cells.map(cell).join(",");
  const out: string[] = [];
  out.push(row(`Year-end summary ${p.year}${p.complete ? "" : " (so far)"}`, p.business));
  out.push(row("Currency", p.currency));
  out.push(row("Visits", String(p.visits)));
  out.push("");
  out.push(row("INCOME (before sales tax)", "Amount"));
  out.push(row("Services", p.income.services));
  out.push(row("Travel fees", p.income.travel));
  out.push(row("Shop sales", p.income.shop));
  out.push(row("Card tips", p.income.tips));
  out.push(row("Added or subtracted by hand", p.income.adjustments));
  out.push(row("Total income", p.income.total));
  if (p.team) {
    out.push("");
    out.push(row("TEAM PAY", "Amount"));
    out.push(row("Commission", p.team.commission));
    out.push(row("Hourly pay", p.team.hourly));
    out.push(row("Groomers' card tips", p.team.tips));
    out.push(row("Total team pay", p.team.pay));
  }
  out.push("");
  out.push(row("EXPENSES (taxes included)", "Amount"));
  for (const c of EXPENSE_CATEGORIES) if (p.expenses.byCategory[c.key]) out.push(row(c.label, p.expenses.byCategory[c.key]));
  out.push(row("Total expenses", p.expenses.total));
  out.push("");
  out.push(row("PROFIT (income - team pay - expenses)", p.profit));
  if (p.setAsidePercent) out.push(row(`Set aside for income tax (${p.setAsidePercent}% of profit, estimate)`, p.setAside));
  const est = p.salesTax?.estimate;
  if (est && est.result.lines.some((l) => l.rate > 0)) {
    out.push("");
    out.push(row(`SALES TAX ESTIMATE (${est.place}: ${est.rates}${est.pricesIncludeTax ? ", prices include tax" : ""})`, "Amount"));
    out.push(row("Sales before tax (services, travel, shop)", est.result.salesBeforeTax));
    for (const l of est.result.lines) {
      out.push(row(`${l.name} on sales`, l.onSales));
      if (l.recoverable) out.push(row(`${l.name} in expenses (estimate, claimable)`, l.inExpenses));
      out.push(row(`${l.name} to pay`, l.net));
    }
    out.push(row("Total sales tax to pay (estimate)", est.result.net));
  }
  if (p.salesTax?.canada && (p.salesTax.totals.invoices > 0 || p.salesTax.totals.gstPaid > 0 || p.salesTax.totals.qstPaid > 0)) {
    const t = p.salesTax.totals;
    const prov = provinceOf(p.salesTax.province);
    out.push("");
    out.push(row(`SALES TAX FROM INVOICES${prov ? ` (${prov.name})` : ""}`, "Amount"));
    if (t.GST) out.push(row("GST collected", t.GST));
    if (t.HST) out.push(row("HST collected", t.HST));
    if (t.QST) out.push(row("QST collected", t.QST));
    if (t.PST) out.push(row("PST collected", t.PST));
    if (t.other) out.push(row("Other tax collected", t.other));
    out.push(row("GST/HST paid on expenses (ITCs)", t.gstPaid));
    if (t.qstPaid || t.QST) out.push(row("QST paid on expenses (ITRs)", t.qstPaid));
    out.push(row("Net GST/HST", round2(t.GST + t.HST - t.gstPaid)));
    if (t.qstPaid || t.QST) out.push(row("Net QST", round2(t.QST - t.qstPaid)));
  }
  if (p.distance) {
    out.push("");
    out.push(row(`Distance driven to mobile visits (${p.distance.unit}, estimate; keep a logbook)`, String(p.distance.value)));
  }
  out.push("");
  const hasTeam = Boolean(p.team);
  out.push(row("MONTH", "Visits", "Services", "Travel", "Shop", "Tips", "+/-", "Income", ...(hasTeam ? ["Team pay"] : []), "Expenses", "Profit"));
  for (const b of p.months) {
    out.push(row(b.label, String(b.visits), b.services, b.travel, b.shop, b.tips, b.adjustments, b.total, ...(hasTeam ? [b.team?.pay ?? 0] : []), b.expenses, b.profit));
  }
  if (p.missingPrices) {
    out.push("");
    out.push(row(`Note: ${p.missingPrices} visit(s) had no price in the price list and count as 0.`));
  }
  return out.join("\n") + "\n";
}

/* ---------- January email ---------- */

const resend = new Resend(process.env.RESEND_API_KEY);
const PER_RUN = 25; // emails per daily run
const TIME_BUDGET_MS = 40_000; // stop early; the rest go out the next days

export function yearEndEmail(p: YearPack, customer: CustomerConfig, editUrl: string) {
  const lang = ownerLanguage(customer);
  const t = ownerT(lang);
  const money = (n: number) =>
    `${n < 0 ? "-" : ""}${p.currency}${Math.abs(n).toLocaleString(ownerLocale(lang), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const business = p.business || t("your business");
  const e = new EmailBuilder({ ...SIMPLEBOOKME_THEME, accent: ACCENTS.pet }, t("Your {year} in numbers, ready for your accountant.", { year: p.year }));
  e.heading(t("{business}: your {year} in numbers", { business, year: p.year }));
  e.paragraph(t("Happy New Year! Here's what {business} did in {year}, from your bookings in SimpleBookMe.", { business, year: p.year }));
  const rows: [string, string][] = [
    [t("Visits"), String(p.visits)],
    [t("Total earned"), money(p.income.total)],
  ];
  if (p.team) rows.push([t("Team pay"), money(p.team.pay)]);
  if (p.expenses.total) rows.push([t("Expenses"), money(p.expenses.total)]);
  rows.push([t("Profit"), money(p.profit)]);
  if (p.setAside) rows.push([t("Set aside for taxes ({n}%)", { n: p.setAsidePercent }), money(p.setAside)]);
  if (p.distance?.value) rows.push([t("Distance driven"), `${p.distance.value.toLocaleString(ownerLocale(lang))} ${p.distance.unit}`]);
  e.details(rows);
  e.callout(
    bold(t("Open **💰 Earnings → Year-end pack** in your editor to download the full summary for your accountant: income, expenses by category, team pay, sales tax and month by month.")),
    "success",
    t("Ready for tax time")
  );
  e.button(t("Open my earnings"), editUrl);
  if (!p.expenses.total) e.small(t("Tip: add your expenses (products, fuel, rent…) in Earnings to see your real profit."));
  e.small(t("These numbers come from your bookings and what you entered. Check them with your accountant."));
  return {
    subject: t("Your {year} in numbers – {business}", { year: p.year, business }),
    ...e.build({
      lang,
      footer: [t("You're receiving this because you use SimpleBookMe Pro for {business}.", { business })],
    }),
  };
}

/* Daily cron, January only: last year's summary to each Pro groomer who had visits. */
export async function sendYearEndEmails(now = Date.now()) {
  const d = new Date(now);
  if (d.getUTCMonth() !== 0 || d.getUTCDate() < 2) return { skipped: "not January" };
  const year = d.getUTCFullYear() - 1;
  const db = getSupabase();

  const { data: sent, error: sentError } = await db.from("year_end_emails").select("site_id").eq("year", year).limit(50_000);
  if (sentError) return { error: "Run supabase/accounting.sql to send year-end emails." };
  const done = new Set(((sent ?? []) as { site_id: string }[]).map((r) => r.site_id));

  let sentCount = 0;
  let checked = 0;
  const started = Date.now();
  const outOfTime = () => Date.now() - started > TIME_BUDGET_MS;
  for (let from = 0; from < 50_000 && sentCount < PER_RUN; from += 500) {
    const { data: sites, error } = await db
      .from("sites")
      .select("site_id, data, owner_email, edit_token")
      .eq("data->>templateId", "pet")
      .order("site_id")
      .range(from, from + 499);
    if (error) throw new Error(`sites: ${error.message}`);
    for (const s of (sites ?? []) as { site_id: string; data: CustomerConfig; owner_email: string | null; edit_token: string | null }[]) {
      if (sentCount >= PER_RUN || outOfTime()) break;
      if (done.has(s.site_id)) continue;
      checked++;
      const customer = s.data;
      const to = s.owner_email || customer.email?.bookingNotifications;
      const mark = () => db.from("year_end_emails").upsert({ site_id: s.site_id, year }, { onConflict: "site_id,year", ignoreDuplicates: true });
      try {
        if (!to || !s.edit_token) {
          await mark();
          continue;
        }
        const ent = await getEntitlements(s.site_id, customer);
        if (ent.tier !== "pro" || ent.source !== "subscription") {
          await mark(); // only paying Pro groomers
          continue;
        }
        const pack = await yearPack(s.site_id, customer, year, now);
        if (pack.visits === 0) {
          await mark();
          continue;
        }
        const email = yearEndEmail(pack, customer, `${editUrlFor(s.site_id, s.edit_token)}&open=earnings`);
        const { error: sendError } = await resend.emails.send(
          {
            from: process.env.RESEND_FROM_EMAIL || "SimpleBookMe <support@simplebookme.com>",
            to,
            replyTo: "support@simplebookme.com",
            subject: email.subject,
            html: email.html,
            text: email.text,
            tags: [{ name: "category", value: "year_end" }],
          },
          { idempotencyKey: `year-end/${s.site_id}/${year}`.slice(0, 256) }
        );
        if (sendError) throw new Error(sendError.message);
        await mark();
        sentCount++;
      } catch (e) {
        console.error(`Year-end email failed for ${s.site_id}:`, e);
      }
    }
    if (!sites || sites.length < 500 || outOfTime()) break;
  }
  return { year, sent: sentCount, checked };
}

