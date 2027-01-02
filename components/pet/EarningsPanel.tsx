"use client";
import { useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerLocale } from "@/app/lib/i18n/owner";

import { useCallback, useEffect, useState } from "react";

import OwnerVerify from "./OwnerVerify";
import ExpensesSection from "./earnings/ExpensesSection";
import SalesTaxSection from "./earnings/SalesTaxSection";
import YearPackSection from "./earnings/YearPackSection";
import type { Period, RevenueReport } from "@/app/lib/revenue";

/*
 * Editor → 💰 Earnings (Pro, app/lib/revenue.ts): what the business earned
 * per week, month or year from its bookings, with a running total, and
 * amounts the owner adds or subtracts by hand (cash tips, refunds...).
 * - Where the money goes: team pay (groomers besides the owner), expenses,
 *   profit and "set aside for taxes".
 * - Expenses (one-off or monthly), the year-end pack for the accountant,
 *   and the sales tax report (businesses in Canada).
 */

function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function EarningsPanel({ siteId, editToken, onClose }: { siteId: string; editToken: string; onClose: () => void }) {
  const t = useT();
  const lang = useOwnerLanguage();
  const [period, setPeriod] = useState<Period>("month");
  const [data, setData] = useState<RevenueReport | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [adj, setAdj] = useState({ date: todayLocal(), sign: "+" as "+" | "-", amount: "", note: "" });
  const [saving, setSaving] = useState(false);
  const [pickedKey, setPickedKey] = useState(""); // period shown in "Where the money goes" ("": the current one)
  const [aside, setAside] = useState<string | null>(null); // set-aside % being edited

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/revenue?period=${period}`, { headers: { "x-edit-token": editToken }, cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (json?.code === "OWNER_VERIFICATION_REQUIRED") return setNeedsVerify(true);
      if (!res.ok) throw new Error(json?.error || "Couldn't load your earnings.");
      setNeedsVerify(false);
      setData(json as RevenueReport);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your earnings.");
    } finally {
      setLoading(false);
    }
  }, [siteId, editToken, period]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function post(body: unknown) {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/revenue`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't save.");
      await load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  const money = (n: number) =>
    `${n < 0 ? "-" : ""}${data?.currency ?? "$"}${Math.abs(n).toLocaleString(ownerLocale(lang), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const buckets = data?.buckets ?? [];
  const current = buckets[buckets.length - 1];
  const previous = buckets[buckets.length - 2];
  const max = Math.max(1, ...buckets.map((b) => Math.max(0, b.total)));
  const hasTeam = Boolean(data?.hasTeam);
  const picked = buckets.find((b) => b.key === pickedKey) ?? current;
  const share = (part: number, total: number) => (total > 0 ? `${Math.round((part / total) * 100)}%` : "—");
  const canada = Boolean(data?.salesTax?.canada);
  const quebec = data?.salesTax?.province === "QC";

  return (
    <div className="fixed inset-0 z-[10000] flex flex-col bg-gray-50" role="dialog" aria-modal="true" aria-label={t("Earnings")}>
      <header className="flex items-center justify-between border-b bg-white px-5 py-3">
        <h2 className="text-lg font-semibold">{t("💰 Earnings")}</h2>
        <div className="flex gap-2">
          {!needsVerify && (
            <button type="button" onClick={load} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              {t("Refresh")}
            </button>
          )}
          <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            {t("Close")}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl space-y-5 p-5">
          {needsVerify ? (
            <OwnerVerify siteId={siteId} onVerified={load} />
          ) : (
            <>
              <div className="inline-flex rounded-full border bg-white p-0.5 text-sm">
                {(["week", "month", "year"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={period === p}
                    onClick={() => {
                      setPeriod(p);
                      setPickedKey("");
                    }}
                    className={`rounded-full px-4 py-1 font-medium ${period === p ? "bg-slate-900 text-white" : "text-gray-700"}`}
                  >
                    {t(p === "week" ? "Week" : p === "month" ? "Month" : "Year")}
                  </button>
                ))}
              </div>

              {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{t(error)}</p>}
              {loading && !data && <p className="text-sm text-gray-500">{t("Loading…")}</p>}

              {data && current && (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border bg-white p-4">
                    <p className="text-sm text-gray-500">{t(period === "week" ? "This week so far" : period === "month" ? "This month so far" : "This year so far")}</p>
                    <p className="text-2xl font-bold text-teal-700">{money(current.total)}</p>
                    <p className="text-xs text-gray-500">{t(current.visits === 1 ? "1 visit" : "{n} visits", { n: current.visits })}</p>
                  </div>
                  <div className="rounded-2xl border bg-white p-4">
                    <p className="text-sm text-gray-500">{t(period === "week" ? "Last week" : period === "month" ? "Last month" : "Last year")}</p>
                    <p className="text-2xl font-bold text-gray-900">{previous ? money(previous.total) : "—"}</p>
                    {previous && previous.total > 0 && (
                      <p className={`text-xs ${current.total >= previous.total ? "text-emerald-700" : "text-gray-500"}`}>
                        {current.total >= previous.total ? "▲" : "▼"} {Math.abs(Math.round(((current.total - previous.total) / previous.total) * 100))}% {t("so far")}
                      </p>
                    )}
                  </div>
                  <div className="rounded-2xl border bg-white p-4">
                    <p className="text-sm text-gray-500">{t(period === "week" ? "Profit this week" : period === "month" ? "Profit this month" : "Profit this year")}</p>
                    <p className={`text-2xl font-bold ${current.profit < 0 ? "text-red-700" : "text-gray-900"}`}>{money(current.profit)}</p>
                    <p className="text-xs text-gray-500">{t(hasTeam ? "After team pay and expenses" : "After expenses")}</p>
                  </div>
                </div>
              )}

              {/* Where the money goes: team pay, expenses, profit, set aside for taxes. */}
              {data && picked && (
                <section className="rounded-2xl border bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">{t("📊 Where the money goes")}</h3>
                    <select
                      value={picked.key}
                      onChange={(e) => setPickedKey(e.target.value)}
                      aria-label={t(period === "week" ? "Week" : period === "month" ? "Month" : "Year")}
                      className="rounded-lg border bg-white p-1.5 text-sm"
                    >
                      {[...buckets].reverse().map((b) => (
                        <option key={b.key} value={b.key}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <dl className="mt-3 divide-y rounded-xl border text-sm">
                    <div className="flex justify-between px-3 py-2">
                      <dt>{t("Total earned")}</dt>
                      <dd className="font-semibold">{money(picked.total)}</dd>
                    </div>
                    {hasTeam && (
                      <div className="flex justify-between px-3 py-2 text-amber-900">
                        <dt>− {t("Team pay")}</dt>
                        <dd>
                          {money(picked.team?.pay ?? 0)} <span className="text-xs">· {share(picked.team?.pay ?? 0, picked.total)}</span>
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between px-3 py-2 text-rose-800">
                      <dt>− {t("Expenses")}</dt>
                      <dd>
                        {money(picked.expenses)} <span className="text-xs">· {share(picked.expenses, picked.total)}</span>
                      </dd>
                    </div>
                    <div className="flex justify-between bg-teal-50 px-3 py-2 font-semibold text-teal-900">
                      <dt>= {t("Profit")}</dt>
                      <dd>
                        {money(picked.profit)} <span className="text-xs font-normal">· {share(Math.max(0, picked.profit), picked.total)}</span>
                      </dd>
                    </div>
                    {data.setAsidePercent > 0 && (
                      <>
                        <div className="flex justify-between px-3 py-2 text-gray-700">
                          <dt>{t("Set aside for taxes ({n}% of profit)", { n: data.setAsidePercent })}</dt>
                          <dd>{money(picked.setAside)}</dd>
                        </div>
                        <div className="flex justify-between px-3 py-2 font-semibold">
                          <dt>{t("Yours to spend")}</dt>
                          <dd>{money(picked.profit - picked.setAside)}</dd>
                        </div>
                      </>
                    )}
                  </dl>

                  {picked.total > 0 && (
                    <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
                      {hasTeam && <span className="bg-amber-400" style={{ width: `${Math.min(100, ((picked.team?.pay ?? 0) / picked.total) * 100)}%` }} />}
                      <span className="bg-rose-400" style={{ width: `${Math.min(100, (picked.expenses / picked.total) * 100)}%` }} />
                      <span className="bg-teal-500" style={{ width: `${Math.max(0, Math.min(100, (picked.profit / picked.total) * 100))}%` }} />
                    </div>
                  )}

                  {/* Set aside for taxes */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                    <span>{t("Set aside for income tax:")}</span>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      step={1}
                      value={aside ?? String(data.setAsidePercent || "")}
                      placeholder="20"
                      onChange={(e) => setAside(e.target.value)}
                      className="w-20 rounded-lg border p-1.5"
                      aria-label={t("Percent of profit")}
                    />
                    <span>{t("% of profit")}</span>
                    {aside !== null && Number(aside || 0) !== data.setAsidePercent && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={async () => {
                          if (await post({ action: "settings", setAsidePercent: Number(aside || 0) })) setAside(null);
                        }}
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white disabled:opacity-50"
                      >
                        {saving ? t("Saving…") : t("Save")}
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">{t("Self-employed? Putting part of each month's profit aside means no surprise at tax time. Many set aside 20–30%; ask your accountant what fits you. 0 turns it off.")}</p>

                  {hasTeam && picked.team && (
                    picked.team.people.length > 0 ? (
                      <div className="mt-4 overflow-x-auto">
                        <p className="text-sm font-semibold">{t("👥 Team pay")}</p>
                        <table className="mt-1 w-full min-w-[560px] text-left text-sm">
                          <thead className="text-xs uppercase text-gray-500">
                            <tr>
                              <th className="py-2 pr-3">{t("Groomer")}</th>
                              <th className="px-3 py-2 text-right">{t("Commission")}</th>
                              {picked.team.people.some((p) => p.minutes > 0) && <th className="px-3 py-2 text-right">{t("Hours")}</th>}
                              {picked.team.people.some((p) => p.minutes > 0) && <th className="px-3 py-2 text-right">{t("Hourly pay")}</th>}
                              <th className="px-3 py-2 text-right">{t("Tips")}</th>
                              <th className="px-3 py-2 text-right">{t("To pay")}</th>
                              <th className="py-2 pl-3 text-right">{t("Share of total")}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {picked.team.people.map((p) => (
                              <tr key={p.staffId} className="border-t">
                                <td className="py-2 pr-3">
                                  <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ backgroundColor: p.color }} />
                                  <span className="font-medium">{p.name}</span>
                                  {p.removed && <span className="text-gray-500"> {t("(removed)")}</span>}
                                </td>
                                <td className="px-3 py-2 text-right">{p.commission ? money(p.commission) : "—"}</td>
                                {picked.team!.people.some((x) => x.minutes > 0) && (
                                  <td className="px-3 py-2 text-right">{p.minutes ? `${Math.floor(p.minutes / 60)} h ${String(p.minutes % 60).padStart(2, "0")}` : "—"}</td>
                                )}
                                {picked.team!.people.some((x) => x.minutes > 0) && <td className="px-3 py-2 text-right">{p.hourly ? money(p.hourly) : "—"}</td>}
                                <td className="px-3 py-2 text-right">{p.tips ? money(p.tips) : "—"}</td>
                                <td className="px-3 py-2 text-right font-semibold">{money(p.pay)}</td>
                                <td className="py-2 pl-3 text-right text-gray-600">{share(p.pay, picked.total)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        <p className="mt-2 text-xs text-gray-500">
                          {t("Team pay: each groomer's commission on their visits (at their rate that day), hourly pay for their hours (clocked in, or added under Hours worked in Team), and their card tips. Set rates in Team. Your own visits stay with you.")}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-gray-500">{t("No groomer visits or hours in this period yet.")}</p>
                    )
                  )}
                </section>
              )}

              {data && (
                <div className="overflow-x-auto rounded-2xl border bg-white">
                  <table className={`w-full ${hasTeam ? "min-w-[960px]" : "min-w-[860px]"} text-left text-sm`}>
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-3 py-2">{t(period === "week" ? "Week" : period === "month" ? "Month" : "Year")}</th>
                        <th className="px-3 py-2 text-right">{t("Visits")}</th>
                        <th className="px-3 py-2 text-right">{t("Services")}</th>
                        <th className="px-3 py-2 text-right">{t("Travel")}</th>
                        <th className="px-3 py-2 text-right">{t("Shop")}</th>
                        <th className="px-3 py-2 text-right">{t("Tips")}</th>
                        <th className="px-3 py-2 text-right">+/-</th>
                        <th className="px-3 py-2 text-right">{t("Total")}</th>
                        {hasTeam && <th className="px-3 py-2 text-right">{t("Team pay")}</th>}
                        <th className="px-3 py-2 text-right">{t("Expenses")}</th>
                        <th className="px-3 py-2 text-right">{t("Profit")}</th>
                        <th className="px-3 py-2 text-right">{t("Running total")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...buckets].reverse().map((b) => (
                        <tr key={b.key} className="border-t">
                          <td className="px-3 py-2">
                            <span className="font-medium">{b.label}</span>
                            <span className="mt-1 block h-1.5 rounded-full bg-teal-500" style={{ width: `${Math.round((Math.max(0, b.total) / max) * 100)}%` }} />
                            {b.missingPrices > 0 && <span className="block text-xs text-amber-700">{t("{n} without a price", { n: b.missingPrices })}</span>}
                          </td>
                          <td className="px-3 py-2 text-right">{b.visits}</td>
                          <td className="px-3 py-2 text-right">{money(b.services)}</td>
                          <td className="px-3 py-2 text-right">{b.travel ? money(b.travel) : "—"}</td>
                          <td className="px-3 py-2 text-right">{b.shop ? money(b.shop) : "—"}</td>
                          <td className="px-3 py-2 text-right">{b.tips ? money(b.tips) : "—"}</td>
                          <td className={`px-3 py-2 text-right ${b.adjustments < 0 ? "text-red-700" : ""}`}>{b.adjustments ? money(b.adjustments) : "—"}</td>
                          <td className="px-3 py-2 text-right font-semibold">{money(b.total)}</td>
                          {hasTeam && <td className="px-3 py-2 text-right text-amber-800">{b.team?.pay ? money(b.team.pay) : "—"}</td>}
                          <td className="px-3 py-2 text-right text-rose-800">{b.expenses ? money(b.expenses) : "—"}</td>
                          <td className={`px-3 py-2 text-right font-semibold ${b.profit < 0 ? "text-red-700" : "text-teal-700"}`}>{money(b.profit)}</td>
                          <td className="px-3 py-2 text-right text-gray-600">{money(b.cumulative)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {data && (
                <p className="text-xs text-gray-500">
                  {t("From visits that have taken place (no-shows and cancelled visits don't count): your listed service price (with any sale), travel fee and shop items, before tax. Tips are card tips paid through your pay links. Running total: from the oldest period shown.")}
                </p>
              )}

              {data && picked && (
                <ExpensesSection
                  expenses={data.expenses}
                  ready={data.expensesReady}
                  canada={canada}
                  quebec={quebec}
                  money={money}
                  post={post}
                  saving={saving}
                  periodLabel={picked.label}
                  byCategory={picked.expensesByCategory}
                />
              )}

              {data?.salesTax && <SalesTaxSection salesTax={data.salesTax} money={money} post={post} saving={saving} />}

              {data && <YearPackSection siteId={siteId} editToken={editToken} />}

              {/* Add or subtract an amount */}
              {data && (
                <section className="rounded-2xl border bg-white p-4">
                  <h3 className="font-semibold">{t("Add or subtract an amount")}</h3>
                  <p className="text-sm text-gray-500">{t("Cash tips, a walk-in paid in cash, a refund, a discount you gave… It counts on its date.")}</p>
                  {!data.adjustmentsReady ? (
                    <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Run supabase/revenue_adjustments.sql in Supabase to add amounts.</p>
                  ) : (
                    <>
                      <div className="mt-3 flex flex-wrap items-end gap-2 text-sm">
                        <label className="flex flex-col">
                          {t("Date")}
                          <input type="date" value={adj.date} max={todayLocal()} onChange={(e) => setAdj({ ...adj, date: e.target.value })} className="rounded-lg border p-1.5" />
                        </label>
                        <div className="inline-flex overflow-hidden rounded-lg border">
                          {(["+", "-"] as const).map((sgn) => (
                            <button
                              key={sgn}
                              type="button"
                              aria-pressed={adj.sign === sgn}
                              onClick={() => setAdj({ ...adj, sign: sgn })}
                              className={`px-3 py-1.5 font-bold ${adj.sign === sgn ? (sgn === "+" ? "bg-emerald-600 text-white" : "bg-red-600 text-white") : "bg-white"}`}
                            >
                              {sgn === "+" ? t("+ Add") : t("− Subtract")}
                            </button>
                          ))}
                        </div>
                        <label className="flex flex-col">
                          {t("Amount")}
                          <input type="number" min={0} step="0.01" value={adj.amount} placeholder="40" onChange={(e) => setAdj({ ...adj, amount: e.target.value })} className="w-28 rounded-lg border p-1.5" />
                        </label>
                        <label className="flex min-w-[12rem] flex-1 flex-col">
                          {t("Note")}
                          <input value={adj.note} maxLength={200} placeholder={t("e.g. Cash tip from Ann")} onChange={(e) => setAdj({ ...adj, note: e.target.value })} className="rounded-lg border p-1.5" />
                        </label>
                        <button
                          type="button"
                          disabled={saving || !(Number(adj.amount) > 0)}
                          onClick={async () => {
                            const ok = await post({ action: "add", date: adj.date, amount: (adj.sign === "-" ? -1 : 1) * Number(adj.amount), note: adj.note });
                            if (ok) setAdj({ ...adj, amount: "", note: "" });
                          }}
                          className="rounded-lg bg-indigo-600 px-4 py-1.5 font-semibold text-white disabled:opacity-50"
                        >
                          {saving ? t("Saving…") : t("Save")}
                        </button>
                      </div>
                      {data.adjustments.length > 0 && (
                        <ul className="mt-4 divide-y rounded-xl border text-sm">
                          {data.adjustments.map((a) => (
                            <li key={a.id} className="flex items-center justify-between gap-3 px-3 py-2">
                              <span>
                                <span className="text-gray-500">{a.date}</span> · <span className={a.amount < 0 ? "font-semibold text-red-700" : "font-semibold text-emerald-700"}>{money(a.amount)}</span>
                                {a.note ? <span className="text-gray-700"> · {a.note}</span> : null}
                              </span>
                              <button
                                type="button"
                                onClick={() => window.confirm(t("Remove this amount?")) && post({ action: "remove", id: a.id })}
                                className="text-xs font-semibold text-red-700 underline"
                              >
                                {t("Remove")}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
