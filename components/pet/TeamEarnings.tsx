"use client";
import { useT } from "@/components/OwnerLanguage";

import { useCallback, useState } from "react";

import OwnerVerify from "./OwnerVerify";
import type { TeamEarnings as Earnings } from "@/app/lib/staffEarnings";
import { TIME_CLOCK } from "@/app/lib/staff";

const hoursText = (minutes: number) => (minutes / 60).toFixed(2);

/*
 * Team tab → Earnings & payroll (app/lib/staffEarnings.ts): visits,
 * commission at each visit's rate, and card tips per groomer for a date
 * range, plus the payroll CSV. Needs the owner session (emailed code).
 */

function monthStart(offset = 0) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  return d;
}
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function TeamEarnings({ siteId, editToken }: { siteId: string; editToken: string }) {
  const t = useT();
  const [from, setFrom] = useState(iso(monthStart()));
  const [to, setTo] = useState(iso(new Date()));
  const [data, setData] = useState<Earnings | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/earnings?from=${from}&to=${to}`, {
        headers: { "x-edit-token": editToken },
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (json?.code === "OWNER_VERIFICATION_REQUIRED") {
        setNeedsVerify(true);
        return;
      }
      if (!res.ok) throw new Error(json?.error || "Couldn't load earnings.");
      setNeedsVerify(false);
      setData(json as Earnings);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load earnings.");
    } finally {
      setLoading(false);
    }
  }, [siteId, editToken, from, to]);

  async function downloadCsv() {
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/earnings?from=${from}&to=${to}&format=csv`, {
        headers: { "x-edit-token": editToken },
        cache: "no-store",
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.code === "OWNER_VERIFICATION_REQUIRED") return setNeedsVerify(true);
        throw new Error(json?.error || "Couldn't make the file.");
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `payroll-${from}-to-${to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't make the file.");
    }
  }

  const money = (n: number) => `${data?.currency ?? "$"}${n.toFixed(2)}`;
  // Hours columns: clock in/out on, or hours entered by hand for hourly groomers.
  const showHours = TIME_CLOCK || Boolean(data?.groomers.some((g) => g.shifts.length > 0));
  const preset = (a: Date, b: Date) => {
    setFrom(iso(a));
    setTo(iso(b));
  };

  return (
    <section className="rounded-2xl border bg-white p-4">
      <h4 className="font-medium">{t("💵 Earnings & payroll")}</h4>
      <p className="mt-1 text-sm text-gray-600">
        Each groomer&apos;s visits, commission and card tips. Commission uses the rate that applied on each visit&apos;s date, on your
        listed service price (not travel fees, products or tax).
      </p>

      {needsVerify ? (
        <div className="mt-3">
          <OwnerVerify siteId={siteId} onVerified={load} />
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-end gap-2 text-sm">
            <label className="flex flex-col">
              {t("From")}
              <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border p-1.5" />
            </label>
            <label className="flex flex-col">
              {t("To")}
              <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="rounded-lg border p-1.5" />
            </label>
            <button type="button" onClick={() => preset(monthStart(), new Date())} className="rounded-lg border px-2.5 py-1.5">
              {t("This month")}
            </button>
            <button
              type="button"
              onClick={() => preset(monthStart(-1), new Date(monthStart().getTime() - 86_400_000))}
              className="rounded-lg border px-2.5 py-1.5"
            >
              {t("Last month")}
            </button>
            <button type="button" onClick={load} disabled={loading} className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white disabled:opacity-60">
              {loading ? t("Loading…") : t("Show")}
            </button>
            {data && (
              <button type="button" onClick={downloadCsv} className="rounded-lg border px-3 py-1.5 font-semibold">
                {t("Download CSV")}
              </button>
            )}
          </div>

          {error && <p className="mt-2 text-sm text-red-700">{error}</p>}

          {data && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-gray-500">
                  <tr>
                    <th className="py-1.5 pr-2">{t("Groomer")}</th>
                    <th className="py-1.5 pr-2 text-right">{t("Visits")}</th>
                    <th className="py-1.5 pr-2 text-right">{t("Services")}</th>
                    <th className="py-1.5 pr-2 text-right">{t("Commission")}</th>
                    <th className="py-1.5 pr-2 text-right">{t("Tips")}</th>
                    {showHours && <th className="py-1.5 pr-2 text-right">{t("Hours")}</th>}
                    {showHours && <th className="py-1.5 pr-2 text-right">{t("Hourly pay")}</th>}
                    <th className="py-1.5 text-right">{t("To pay")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.groomers.map((g) => (
                    <FragmentRow key={g.staffId} g={g} money={money} showHours={showHours} open={open === g.staffId} onToggle={() => setOpen(open === g.staffId ? null : g.staffId)} />
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-gray-500">
                {t("Tips are card tips paid through your pay links. Cash tips aren't counted. You (the owner) are shown without commission.")}
                {showHours && " " + t(TIME_CLOCK ? "Hours are finished shifts (see Hours above); “To pay” includes hourly pay." : "Hours are the ones you added under Hours worked; “To pay” includes hourly pay.")}
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function FragmentRow({
  g,
  money,
  showHours,
  open,
  onToggle,
}: {
  g: Earnings["groomers"][number];
  money: (n: number) => string;
  showHours: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const t = useT();
  return (
    <>
      <tr className="border-t">
        <td className="py-2 pr-2">
          <button type="button" onClick={onToggle} aria-expanded={open} className="inline-flex items-center gap-2 font-medium">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: g.color }} />
            {g.name}
            {g.owner && <span className="text-xs font-normal text-gray-500">{t("(you)")}</span>}
            {g.removed && <span className="text-xs font-normal text-gray-500">{t("(removed)")}</span>}
            <span className="text-xs text-gray-400">{open ? "▲" : "▼"}</span>
          </button>
          {g.missingRates > 0 && <p className="text-xs text-amber-700">{t(g.missingRates === 1 ? "No rate set for 1 visit" : "No rate set for {n} visits", { n: g.missingRates })}</p>}
          {g.missingPrices > 0 && <p className="text-xs text-amber-700">{t("{n} without a price", { n: g.missingPrices })}</p>}
          {g.openShifts > 0 && <p className="text-xs text-amber-700">{t(g.openShifts === 1 ? "Still clocked in: 1 shift not counted" : "Still clocked in: {n} shifts not counted", { n: g.openShifts })}</p>}
          {g.missingHourly > 0 && g.hourlyPay > 0 && <p className="text-xs text-amber-700">{t(g.missingHourly === 1 ? "No hourly rate for 1 shift" : "No hourly rate for {n} shifts", { n: g.missingHourly })}</p>}
        </td>
        <td className="py-2 pr-2 text-right">{g.visits}</td>
        <td className="py-2 pr-2 text-right">{money(g.services)}</td>
        <td className="py-2 pr-2 text-right">{g.owner ? "—" : money(g.commission)}</td>
        <td className="py-2 pr-2 text-right">{money(g.tips)}</td>
        {showHours && <td className="py-2 pr-2 text-right">{g.owner ? "—" : hoursText(g.minutes)}</td>}
        {showHours && <td className="py-2 pr-2 text-right">{g.owner ? "—" : money(g.hourlyPay)}</td>}
        <td className="py-2 text-right font-semibold">{g.owner ? "—" : money(g.total)}</td>
      </tr>
      {open &&
        g.lines.map((l) => (
          <tr key={l.eventUID} className="text-xs text-gray-600">
            <td className="py-1 pl-5 pr-2">
              {l.date} {l.time} · {l.petName || l.clientName || ""} · {l.service}
            </td>
            <td />
            <td className="py-1 pr-2 text-right">{l.price === null ? "—" : money(l.price)}</td>
            <td className="py-1 pr-2 text-right">
              {g.owner ? "—" : l.commission === null ? "—" : `${money(l.commission)} (${l.percent}%)`}
            </td>
            <td className="py-1 pr-2 text-right">{l.tip ? money(l.tip) : ""}</td>
            {showHours && <td />}
            {showHours && <td />}
            <td />
          </tr>
        ))}
    </>
  );
}
