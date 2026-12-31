"use client";
import { useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerTime, type OwnerLanguage } from "@/app/lib/i18n/owner";

import { useState } from "react";

/*
 * Mobile groomers, today's appointments: one tap to email the client
 * "on my way, about N min" or "running about N min late"
 * (POST /api/site/{siteId}/notify). Used in Route and Upcoming.
 */

const OPTIONS = [5, 10, 15, 20, 30, 45, 60];

let LANG: OwnerLanguage = "en"; // the groomer's language (set by NotifyButtons)
function displayTime(time: string) {
  return ownerTime(time, LANG);
}

export default function NotifyButtons({
  siteId,
  editToken,
  eventUID,
  defaultMinutes = 15,
  compact = false,
}: {
  siteId: string;
  editToken: string;
  eventUID: string;
  defaultMinutes?: number | null;
  compact?: boolean;
}) {
  const t = useT();
  LANG = useOwnerLanguage();
  const nearest = OPTIONS.reduce((best, n) =>
    Math.abs(n - (defaultMinutes || 15)) < Math.abs(best - (defaultMinutes || 15)) ? n : best
  );
  const [open, setOpen] = useState<"on_my_way" | "late" | null>(null);
  const [minutes, setMinutes] = useState(nearest);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  async function send() {
    if (!open) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ eventUID, kind: open, minutes }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't send.");
      setDone(
        open === "on_my_way"
          ? (json?.etaTime ? t("Sent: on the way, arriving around {time}.", { time: displayTime(json.etaTime) }) : t("Sent: on the way.")) : t("Sent: running about {n} min late.", { n: minutes })
      );
      setOpen(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send.");
    } finally {
      setBusy(false);
    }
  }

  const btn = `rounded-lg border px-3 ${compact ? "py-1.5" : "py-2"} text-sm font-semibold transition`;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setOpen(open === "on_my_way" ? null : "on_my_way");
            setMinutes(nearest);
            setDone("");
          }}
          className={`${btn} ${open === "on_my_way" ? "border-teal-700 bg-teal-700 text-white" : "border-teal-600 text-teal-800 hover:bg-teal-50"}`}
        >
          {t("🚐 On my way")}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(open === "late" ? null : "late");
            setMinutes(10);
            setDone("");
          }}
          className={`${btn} ${open === "late" ? "border-amber-600 bg-amber-600 text-white" : "border-amber-500 text-amber-800 hover:bg-amber-50"}`}
        >
          {t("⏱ Running late")}
        </button>
      </div>

      {open && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-gray-50 p-2 text-sm">
          <span className="text-gray-700">{open === "on_my_way" ? t("Arriving in about") : t("About")}</span>
          <select
            className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm"
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            aria-label={t("Minutes")}
          >
            {OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
          </select>
          {open === "late" && <span className="text-gray-700">{t("late")}</span>}
          <button
            type="button"
            onClick={send}
            disabled={busy}
            className="ml-auto rounded-md bg-gray-900 px-3 py-1 font-semibold text-white hover:bg-gray-800 disabled:opacity-60"
          >
            {busy ? t("Sending…") : t("Email client")}
          </button>
        </div>
      )}

      {done && <p className="text-xs font-medium text-emerald-700">✓ {done}</p>}
      {error && <p className="text-xs text-red-600">{t(error)}</p>}
    </div>
  );
}
