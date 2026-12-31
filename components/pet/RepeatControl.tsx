"use client";
import { useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerLocale, type OwnerLanguage } from "@/app/lib/i18n/owner";

import { useState } from "react";

/*
 * Upcoming tab: make an appointment repeat ("every 6 weeks") or stop a
 * repeat. POST /api/site/{siteId}/recurring.
 */

const WEEKS = [2, 3, 4, 5, 6, 7, 8, 10, 12];

let LANG: OwnerLanguage = "en"; // the groomer's language (set by RepeatControl)
function shortDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString(ownerLocale(LANG), { month: "short", day: "numeric", timeZone: "UTC" });
}

export default function RepeatControl({
  siteId,
  editToken,
  eventUID,
  seriesId,
  recurrenceWeeks,
  defaultWeeks = 6,
  onChanged,
}: {
  siteId: string;
  editToken: string;
  eventUID: string;
  seriesId: string | null;
  recurrenceWeeks: number | null;
  defaultWeeks?: number;
  onChanged: () => void;
}) {
  const t = useT();
  LANG = useOwnerLanguage();
  const [open, setOpen] = useState(false);
  const [weeks, setWeeks] = useState(WEEKS.includes(defaultWeeks) ? defaultWeeks : 6);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function call(body: object) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/recurring`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Something went wrong.");
      return json;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function start() {
    const json = await call({ action: "start", eventUID, weeks });
    if (!json) return;
    const created = (json.created ?? []) as { date: string }[];
    const skipped = (json.skipped ?? []) as { date: string }[];
    setMessage(
      (created.length ? t("Repeats every {n} weeks. Booked {dates}.", { n: weeks, dates: created.map((v) => shortDate(v.date)).join(", ") }) : t("Repeats every {n} weeks. Booked nothing yet (next visits are booked as they come within 2 months).", { n: weeks })) + (skipped.length ? " " + t("Skipped {dates}: time already taken.", { dates: skipped.map((v) => shortDate(v.date)).join(", ") }) : "") + (created.length ? " " + t("The client was emailed the dates.") : "")
    );
    setOpen(false);
    onChanged();
  }

  async function stop(cancelFuture: boolean) {
    if (cancelFuture && !confirm(t("Stop repeating and cancel the future visits in this series? Clients are not emailed automatically."))) return;
    const json = await call({ action: "stop", seriesId, cancelFuture });
    if (!json) return;
    setMessage(cancelFuture ? t(json.cancelled === 1 ? "Stopped. 1 future visit cancelled." : "Stopped. {n} future visits cancelled.", { n: json.cancelled }) : t("Stopped repeating. Booked visits are kept."));
    onChanged();
  }

  if (seriesId) {
    return (
      <div className="mt-2 text-sm">
        <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-800">
          {recurrenceWeeks ? t("🔁 Repeats every {n} weeks", { n: recurrenceWeeks }) : t("🔁 Repeats")}
        </span>
        <button type="button" disabled={busy} onClick={() => stop(false)} className="ml-2 text-xs font-semibold text-gray-600 hover:underline">
          {t("Stop repeating")}
        </button>
        <button type="button" disabled={busy} onClick={() => stop(true)} className="ml-2 text-xs font-semibold text-red-600 hover:underline">
          {t("Stop & cancel future visits")}
        </button>
        {message && <p className="mt-1 text-xs text-emerald-700">{message}</p>}
        {error && <p className="mt-1 text-xs text-red-600">{t(error)}</p>}
      </div>
    );
  }

  return (
    <div className="mt-2 text-sm">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="text-xs font-semibold text-violet-700 hover:underline">
          {t("🔁 Repeat this appointment")}
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-violet-50 p-2">
          <span className="text-gray-700">{t("Repeat every")}</span>
          <select className="rounded-md border border-gray-300 bg-white px-2 py-1" value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
            {WEEKS.map((w) => (
              <option key={w} value={w}>
                {t("{n} weeks", { n: w })}
              </option>
            ))}
          </select>
          <span className="text-xs text-gray-500">{t("same day and time")}</span>
          <button
            type="button"
            disabled={busy}
            onClick={start}
            className="ml-auto rounded-md bg-violet-700 px-3 py-1 font-semibold text-white hover:bg-violet-800 disabled:opacity-60"
          >
            {busy ? t("Booking…") : t("Start")}
          </button>
          <button type="button" onClick={() => setOpen(false)} className="text-xs text-gray-600">
            {t("Cancel")}
          </button>
        </div>
      )}
      {message && <p className="mt-1 text-xs text-emerald-700">{message}</p>}
      {error && <p className="mt-1 text-xs text-red-600">{t(error)}</p>}
    </div>
  );
}
