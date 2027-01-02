"use client";

import { useState } from "react";

import { useT } from "@/components/OwnerLanguage";
import { EXPENSE_CATEGORIES, categoryIcon, categoryLabel } from "@/app/lib/expenseCategories";
import type { Expense } from "@/app/lib/expenses";

/*
 * Editor → 💰 Earnings → Expenses: add one-off or monthly expenses (rent,
 * insurance...). In Canada, the GST/HST (and QST in Quebec) included in the
 * amount can be noted for the sales tax report.
 */

function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const SHOWN = 30;

export default function ExpensesSection({
  expenses,
  ready,
  canada,
  quebec,
  money,
  post,
  saving,
  periodLabel,
  byCategory,
}: {
  expenses: Expense[];
  ready: boolean;
  canada: boolean;
  quebec: boolean;
  money: (n: number) => string;
  post: (body: unknown) => Promise<boolean>;
  saving: boolean;
  periodLabel: string;
  byCategory: Record<string, number>;
}) {
  const t = useT();
  const blank = { date: todayLocal(), amount: "", category: "products", note: "", monthly: false, gstPaid: "", qstPaid: "" };
  const [form, setForm] = useState(blank);
  const [all, setAll] = useState(false);

  const categories = Object.entries(byCategory).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const periodTotal = categories.reduce((n, [, v]) => n + v, 0);
  const list = all ? expenses : expenses.slice(0, SHOWN);

  async function save() {
    const ok = await post({
      action: "expense-add",
      date: form.date,
      amount: Number(form.amount),
      category: form.category,
      note: form.note,
      repeat: form.monthly ? "monthly" : "none",
      gstPaid: canada && form.gstPaid !== "" ? Number(form.gstPaid) : null,
      qstPaid: canada && quebec && form.qstPaid !== "" ? Number(form.qstPaid) : null,
    });
    if (ok) setForm({ ...blank, date: form.date, category: form.category });
  }

  return (
    <section className="rounded-2xl border bg-white p-4">
      <h3 className="font-semibold">{t("🧾 Expenses")}</h3>
      <p className="text-sm text-gray-500">{t("What you spend to run the business. It comes off your earnings to show your real profit.")}</p>

      {!ready ? (
        <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Run supabase/accounting.sql in Supabase to add expenses.</p>
      ) : (
        <>
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col">
              {t("Date")}
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="rounded-lg border p-1.5" />
            </label>
            <label className="flex flex-col">
              {t("Amount paid")}
              <input type="number" min={0} step="0.01" value={form.amount} placeholder="85" onChange={(e) => setForm({ ...form, amount: e.target.value })} className="rounded-lg border p-1.5" />
            </label>
            <label className="flex flex-col">
              {t("Category")}
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-lg border bg-white p-1.5">
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.icon} {t(c.label)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col">
              {t("Note")}
              <input value={form.note} maxLength={200} placeholder={t("e.g. Shampoo order")} onChange={(e) => setForm({ ...form, note: e.target.value })} className="rounded-lg border p-1.5" />
            </label>
            {canada && (
              <label className="flex flex-col">
                {t("GST/HST included (optional)")}
                <input type="number" min={0} step="0.01" value={form.gstPaid} placeholder="0.00" onChange={(e) => setForm({ ...form, gstPaid: e.target.value })} className="rounded-lg border p-1.5" />
              </label>
            )}
            {canada && quebec && (
              <label className="flex flex-col">
                {t("QST included (optional)")}
                <input type="number" min={0} step="0.01" value={form.qstPaid} placeholder="0.00" onChange={(e) => setForm({ ...form, qstPaid: e.target.value })} className="rounded-lg border p-1.5" />
              </label>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.monthly} onChange={(e) => setForm({ ...form, monthly: e.target.checked })} />
              {t("Repeats every month (rent, insurance, a loan…)")}
            </label>
            <button type="button" disabled={saving || !(Number(form.amount) > 0)} onClick={save} className="rounded-lg bg-indigo-600 px-4 py-1.5 font-semibold text-white disabled:opacity-50">
              {saving ? t("Saving…") : t("Add expense")}
            </button>
          </div>
          {canada && <p className="mt-1 text-xs text-gray-500">{t("The tax part of a receipt can be claimed back on your sales tax return if you're registered. It's used in the sales tax report below.")}</p>}

          {categories.length > 0 && (
            <div className="mt-4 rounded-xl bg-gray-50 p-3">
              <p className="text-sm font-semibold">
                {periodLabel}: {money(periodTotal)}
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {categories.map(([key, v]) => (
                  <li key={key} className="flex items-center gap-2">
                    <span className="w-44 shrink-0 truncate">
                      {categoryIcon(key)} {t(categoryLabel(key))}
                    </span>
                    <span className="h-1.5 flex-1 rounded-full bg-gray-200">
                      <span className="block h-1.5 rounded-full bg-rose-400" style={{ width: `${Math.round((v / periodTotal) * 100)}%` }} />
                    </span>
                    <span className="w-24 text-right">{money(v)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {expenses.length > 0 && (
            <ul className="mt-4 divide-y rounded-xl border text-sm">
              {list.map((x) => {
                const stopped = x.repeat === "monthly" && x.endDate;
                return (
                  <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                    <span>
                      <span className="text-gray-500">{x.date}</span> · {categoryIcon(x.category)} {t(categoryLabel(x.category))} ·{" "}
                      <span className="font-semibold text-rose-700">{money(x.amount)}</span>
                      {x.repeat === "monthly" && (
                        <span className="ml-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                          {stopped ? t("monthly, stopped {date}", { date: x.endDate! }) : t("every month")}
                        </span>
                      )}
                      {x.note ? <span className="text-gray-700"> · {x.note}</span> : null}
                      {(x.gstPaid || x.qstPaid) && (
                        <span className="text-xs text-gray-500">
                          {" "}
                          · {x.gstPaid ? `${t("GST/HST")} ${money(x.gstPaid)}` : ""}
                          {x.gstPaid && x.qstPaid ? " · " : ""}
                          {x.qstPaid ? `${t("QST")} ${money(x.qstPaid)}` : ""}
                        </span>
                      )}
                    </span>
                    <span className="flex gap-3">
                      {x.repeat === "monthly" && !stopped && (
                        <button
                          type="button"
                          onClick={() => window.confirm(t("Stop this monthly expense from today? Past months still count.")) && post({ action: "expense-stop", id: x.id, lastDay: todayLocal() })}
                          className="text-xs font-semibold text-gray-700 underline"
                        >
                          {t("Stop")}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          window.confirm(x.repeat === "monthly" ? t("Delete this monthly expense and all its past months?") : t("Delete this expense?")) &&
                          post({ action: "expense-remove", id: x.id })
                        }
                        className="text-xs font-semibold text-red-700 underline"
                      >
                        {t("Delete")}
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {expenses.length > SHOWN && (
            <button type="button" onClick={() => setAll(!all)} className="mt-2 text-sm font-semibold text-indigo-700 underline">
              {all ? t("Show fewer") : t("Show all {n}", { n: expenses.length })}
            </button>
          )}
        </>
      )}
    </section>
  );
}
