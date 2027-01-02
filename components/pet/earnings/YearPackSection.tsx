"use client";

import { useState } from "react";

import { useT } from "@/components/OwnerLanguage";

/*
 * Editor → 💰 Earnings → Year-end pack: one CSV with the year's income,
 * team pay, expenses by category, profit, sales tax (Canada) and distance
 * driven, for the accountant (app/lib/yearEnd.ts).
 */

export default function YearPackSection({ siteId, editToken }: { siteId: string; editToken: string }) {
  const t = useT();
  const thisYear = new Date().getFullYear();
  // In January, last year first.
  const [year, setYear] = useState(new Date().getMonth() === 0 ? thisYear - 1 : thisYear);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/year-pack?year=${year}&format=csv`, { headers: { "x-edit-token": editToken }, cache: "no-store" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.error || "Couldn't build the year-end pack. Please try again.");
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `year-end-${year}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't build the year-end pack. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border bg-white p-4">
      <h3 className="font-semibold">{t("📁 Year-end pack for your accountant")}</h3>
      <p className="text-sm text-gray-500">
        {t("One file with the whole year: income by category, team pay, expenses by category, profit, sales tax and distance driven, plus month by month. Opens in Excel, Numbers or Google Sheets.")}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="rounded-lg border bg-white p-1.5" aria-label={t("Year")}>
          {[0, 1, 2, 3].map((i) => (
            <option key={i} value={thisYear - i}>
              {thisYear - i}
              {i === 0 ? ` (${t("so far")})` : ""}
            </option>
          ))}
        </select>
        <button type="button" onClick={download} disabled={busy} className="rounded-lg bg-slate-900 px-4 py-1.5 font-semibold text-white disabled:opacity-50">
          {busy ? t("Preparing…") : t("Download CSV")}
        </button>
      </div>
      {error && <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">{t(error)}</p>}
    </section>
  );
}
