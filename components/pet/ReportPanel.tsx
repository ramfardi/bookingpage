"use client";

import { useCallback, useEffect, useState } from "react";

import OwnerVerify from "./OwnerVerify";
import { useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerLocale } from "@/app/lib/i18n/owner";

/*
 * Mobile groomers: a month of driving and earnings (GET /api/site/{id}/report),
 * with a CSV for the accountant. Opened from the Route panel.
 */

type Day = {
  date: string;
  visits: number;
  mobileVisits: number;
  distance: number;
  driveMinutes: number;
  travelFees: number;
  serviceRevenue: number;
  total: number;
};

type Report = {
  month: string;
  unit: "km" | "mi";
  currency: string;
  hasBase: boolean;
  days: Day[];
  totals: Omit<Day, "date"> & { workDays: number };
  missingPrices: number;
};

const secondary =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50";

const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const hours = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`);

export default function ReportPanel({
  siteId,
  editToken,
  onClose,
}: {
  siteId: string;
  editToken: string;
  onClose: () => void;
}) {
  // tr: translate (t is the month's totals below).
  const tr = useT();
  const lang = useOwnerLanguage();
  const [month, setMonth] = useState(thisMonth());
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/report?month=${month}`, {
        headers: { "x-edit-token": editToken },
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (json?.code === "OWNER_VERIFICATION_REQUIRED") {
        setNeedsVerify(true);
        return;
      }
      if (!res.ok) throw new Error(json?.error || "Couldn't build the report.");
      setNeedsVerify(false);
      setReport(json as Report);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't build the report.");
    } finally {
      setLoading(false);
    }
  }, [siteId, editToken, month]);

  useEffect(() => {
    load();
  }, [load]);

  const money = (n: number) => `${report?.currency ?? "$"}${n.toFixed(2)}`;

  function downloadCsv() {
    if (!report) return;
    const u = report.unit;
    const rows = [
      ["Date", "Visits", "Mobile visits", `Distance (${u}, estimate)`, "Drive time (min)", "Travel fees", "Service revenue", "Total before tax"],
      ...report.days.map((d) => [d.date, d.visits, d.mobileVisits, d.distance, d.driveMinutes, d.travelFees.toFixed(2), d.serviceRevenue.toFixed(2), d.total.toFixed(2)]),
      ["Total", report.totals.visits, report.totals.mobileVisits, report.totals.distance, report.totals.driveMinutes, report.totals.travelFees.toFixed(2), report.totals.serviceRevenue.toFixed(2), report.totals.total.toFixed(2)],
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `mileage-report-${report.month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const t = report?.totals;

  return (
    <div className="fixed inset-0 z-[10001] flex flex-col bg-gray-50" role="dialog" aria-modal="true" aria-label={tr("Monthly report")}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-white px-5 py-3">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">{tr("Monthly report")}</h2>
          <input
            type="month"
            className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
            value={month}
            max={thisMonth()}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          {report && report.days.length > 0 && (
            <button type="button" onClick={downloadCsv} className={secondary}>
              {tr("Download CSV")}
            </button>
          )}
          <button type="button" onClick={onClose} className={secondary}>
            {tr("Close")}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl space-y-5 p-5">
          {needsVerify ? (
            <OwnerVerify siteId={siteId} onVerified={load} />
          ) : (
            <>
              {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{tr(error)}</p>}
              {loading && !report && <p className="text-sm text-gray-500">{tr("Loading…")}</p>}

              {t && report && (
                <div className="grid gap-3 sm:grid-cols-4">
                  {[
                    [tr("Distance driven"), `${t.distance} ${report.unit}`, tr("{time} on the road", { time: hours(t.driveMinutes) })],
                    [tr("Travel fees"), money(t.travelFees), tr("{n} mobile visits", { n: t.mobileVisits })],
                    [tr("Earned (before tax)"), money(t.total), tr("{n} visits on {days} days", { n: t.visits, days: t.workDays })],
                    [
                      tr("Per {unit} driven", { unit: report.unit }),
                      t.distance > 0 ? money(t.total / t.distance) : "–",
                      t.workDays ? tr("{amount} per work day", { amount: money(t.total / t.workDays) }) : "",
                    ],
                  ].map(([label, value, sub]) => (
                    <div key={label} className="rounded-2xl border bg-white p-4">
                      <p className="text-xs text-gray-500">{label}</p>
                      <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
                      <p className="text-xs text-gray-500">{sub}</p>
                    </div>
                  ))}
                </div>
              )}

              {report && !report.hasBase && (
                <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                  {tr("Add where you drive from (Pet grooming tools → Mobile services) to include the drive from home and back.")}
                </p>
              )}
              {report && report.missingPrices > 0 && (
                <p className="text-xs text-amber-700">
                  {tr(report.missingPrices === 1 ? "1 visit has no price in your price list, so service revenue is lower than real." : "{n} visits have no price in your price list, so service revenue is lower than real.", { n: report.missingPrices })}
                </p>
              )}

              {report && report.days.length === 0 && !loading && (
                <p className="rounded-xl border bg-white p-6 text-center text-sm text-gray-500">
                  {tr("No appointments in this month yet.")}
                </p>
              )}

              {report && report.days.length > 0 && (
                <div className="overflow-x-auto rounded-2xl border bg-white">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                      <tr>
                        <th className="px-4 py-2">{tr("Day")}</th>
                        <th className="px-4 py-2 text-right">{tr("Visits")}</th>
                        <th className="px-4 py-2 text-right">{tr("Distance")}</th>
                        <th className="px-4 py-2 text-right">{tr("Travel fees")}</th>
                        <th className="px-4 py-2 text-right">{tr("Services")}</th>
                        <th className="px-4 py-2 text-right">{tr("Total")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.days.map((d) => (
                        <tr key={d.date} className="border-t">
                          <td className="px-4 py-2 font-medium text-gray-900">
                            {new Date(`${d.date}T12:00:00Z`).toLocaleDateString(ownerLocale(lang), {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              timeZone: "UTC",
                            })}
                          </td>
                          <td className="px-4 py-2 text-right">{d.visits}</td>
                          <td className="px-4 py-2 text-right">
                            {d.distance} {report.unit}
                          </td>
                          <td className="px-4 py-2 text-right">{money(d.travelFees)}</td>
                          <td className="px-4 py-2 text-right">{money(d.serviceRevenue)}</td>
                          <td className="px-4 py-2 text-right font-semibold">{money(d.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="text-xs leading-relaxed text-gray-500">
                {tr("Distances are estimates from your base through each day's mobile visits and back (no live traffic). Earnings are your listed prices plus travel fees, before tax, excluding no-shows. For vehicle expense claims, the CRA (and IRS) expect a logbook: this report helps you keep one, but check with your accountant.")}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
