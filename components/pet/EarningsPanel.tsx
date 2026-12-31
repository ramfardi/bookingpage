"use client";
import { useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerLocale } from "@/app/lib/i18n/owner";

import { useCallback, useEffect, useState } from "react";

import OwnerVerify from "./OwnerVerify";
import type { Period, RevenueReport } from "@/app/lib/revenue";

/*
 * Editor → 💰 Earnings (Pro, app/lib/revenue.ts): what the business earned
 * per week, month or year from its bookings, with a running total, and
 * amounts the owner adds or subtracts by hand (cash tips, refunds...).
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
  const name = period === "week" ? "week" : period === "month" ? "month" : "year";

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
                    onClick={() => setPeriod(p)}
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
                    <p className="text-sm text-gray-500">{t(period === "week" ? "Total shown ({n} weeks)" : period === "month" ? "Total shown ({n} months)" : "Total shown ({n} years)", { n: buckets.length })}</p>
                    <p className="text-2xl font-bold text-gray-900">{money(current.cumulative)}</p>
                  </div>
                </div>
              )}

              {data && (
                <div className="overflow-x-auto rounded-2xl border bg-white">
                  <table className="w-full min-w-[720px] text-left text-sm">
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
