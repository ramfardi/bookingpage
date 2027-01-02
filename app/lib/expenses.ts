import "server-only";

import { Temporal } from "@js-temporal/polyfill";

import { getSupabase } from "@/app/lib/supabase";
import { isExpenseCategory } from "@/app/lib/expenseCategories";

/*
 * Business expenses (editor -> 💰 Earnings, public.expenses,
 * supabase/accounting.sql): one-off or every month (rent, insurance, a van
 * loan). A monthly one counts on the same day each month (the last day in
 * shorter months) from its start until it's stopped. The amount is what was
 * paid, taxes included; in Canada the GST/HST and QST part can be noted for
 * the sales tax report (input tax credits).
 */

export type Expense = {
  id: string;
  date: string; // first (or only) day
  amount: number;
  category: string;
  note: string | null;
  repeat: "none" | "monthly";
  endDate: string | null; // monthly: stopped after this day
  gstPaid: number | null;
  qstPaid: number | null;
};

/* One expense on one day (a monthly one gives one per month). */
export type ExpenseHit = Expense & { on: string };

const round2 = (n: number) => Math.round(n * 100) / 100;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function toExpense(r: Record<string, unknown>): Expense {
  const num = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));
  return {
    id: String(r.id),
    date: String(r.date),
    amount: Number(r.amount),
    category: isExpenseCategory(r.category) ? r.category : "other",
    note: (r.note as string | null) || null,
    repeat: r.repeat === "monthly" ? "monthly" : "none",
    endDate: r.end_date ? String(r.end_date) : null,
    gstPaid: num(r.gst_paid),
    qstPaid: num(r.qst_paid),
  };
}

/* Every expense that starts on or before `to`. ready: false when supabase/accounting.sql hasn't been run. */
export async function listExpenses(siteId: string, to: string): Promise<{ expenses: Expense[]; ready: boolean }> {
  const { data, error } = await getSupabase()
    .from("expenses")
    .select("*")
    .eq("site_id", siteId)
    .lte("date", to)
    .order("date", { ascending: false })
    .limit(5000);
  if (error) return { expenses: [], ready: false };
  return { expenses: ((data ?? []) as Record<string, unknown>[]).map(toExpense), ready: true };
}

/* The days an expense counts on between from and to (inclusive). */
export function expenseDays(e: Expense, from: string, to: string): string[] {
  if (e.repeat !== "monthly") return e.date >= from && e.date <= to ? [e.date] : [];
  const start = Temporal.PlainDate.from(e.date);
  const last = e.endDate && e.endDate < to ? e.endDate : to;
  const out: string[] = [];
  for (let m = start.toPlainYearMonth(), i = 0; i < 600; m = m.add({ months: 1 }), i++) {
    const day = m.toPlainDate({ day: Math.min(start.day, m.daysInMonth) }).toString();
    if (day > last) break;
    if (day >= from) out.push(day);
  }
  return out;
}

/* Every time an expense counts between from and to. */
export const expenseHits = (list: Expense[], from: string, to: string): ExpenseHit[] =>
  list.flatMap((e) => expenseDays(e, from, to).map((on) => ({ ...e, on })));

function cleanInput(input: Record<string, unknown>) {
  const date = String(input.date ?? "");
  if (!DATE.test(date)) throw new Error("Choose a date.");
  const amount = round2(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) throw new Error("Enter the amount you paid.");
  const tax = (v: unknown) => {
    if (v === null || v === undefined || v === "") return null;
    const n = round2(Number(v));
    if (!Number.isFinite(n) || n < 0) throw new Error("Enter the tax you paid, or leave it empty.");
    if (n > amount) throw new Error("The tax can't be more than the amount.");
    return n;
  };
  return {
    date,
    amount,
    category: isExpenseCategory(input.category) ? input.category : "other",
    note: typeof input.note === "string" ? input.note.trim().slice(0, 200) || null : null,
    repeat: input.repeat === "monthly" ? "monthly" : "none",
    gst_paid: tax(input.gstPaid),
    qst_paid: tax(input.qstPaid),
  };
}

const sqlError = (message: string) =>
  new Error(/expenses/.test(message) && /exist|relation|schema/i.test(message) ? "Run supabase/accounting.sql in Supabase first." : message);

export async function addExpense(siteId: string, input: Record<string, unknown>) {
  const { error } = await getSupabase().from("expenses").insert({ site_id: siteId, ...cleanInput(input) });
  if (error) throw sqlError(error.message);
}

/* Monthly: stop after this day (past months keep counting). */
export async function stopExpense(siteId: string, id: string, lastDay: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id) || !DATE.test(lastDay)) return;
  const { error } = await getSupabase().from("expenses").update({ end_date: lastDay }).eq("id", id).eq("site_id", siteId).eq("repeat", "monthly");
  if (error) throw sqlError(error.message);
}

export async function removeExpense(siteId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const { error } = await getSupabase().from("expenses").delete().eq("id", id).eq("site_id", siteId);
  if (error) throw sqlError(error.message);
}
