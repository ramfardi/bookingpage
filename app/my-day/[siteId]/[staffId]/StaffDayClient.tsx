"use client";
import { OwnerLanguageProvider, useT } from "@/components/OwnerLanguage";
import { ownerLocale, ownerT, ownerText, ownerTime, type OwnerLanguage } from "@/app/lib/i18n/owner";

import { useCallback, useEffect, useState } from "react";
import type { StaffDay } from "@/app/lib/staffDay";
import type { DayVisit } from "@/app/lib/dayPlan";
import type { ClockStatus } from "@/app/lib/timeClock";

/* The salon owner's language (StaffDay.lang), for the helpers below. */
let LANG: OwnerLanguage = "en";

/*
 * A groomer's "My day" (app/lib/staffDay.ts): today and tomorrow, their
 * visits only, with what they need for each pet, and their earnings this
 * month. The private key comes from the link (?k=).
 */

function clock(time: string) {
  const [h, m] = time.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? ownerTime(time, LANG) : time;
}

function dayTitle(date: string, i: number) {
  const nice = new Date(`${date}T12:00:00Z`).toLocaleDateString(ownerLocale(LANG), { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  return i === 0 ? `${ownerText(LANG, "Today")} · ${nice}` : i === 1 ? `${ownerText(LANG, "Tomorrow")} · ${nice}` : nice;
}

export default function StaffDayClient({ siteId, staffId }: { siteId: string; staffId: string }) {
  const [day, setDay] = useState<StaffDay | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const key = new URLSearchParams(window.location.search).get("k") ?? "";
      const res = await fetch(
        `/api/staff-day?site=${encodeURIComponent(siteId)}&staff=${encodeURIComponent(staffId)}&k=${encodeURIComponent(key)}`,
        { cache: "no-store" }
      );
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't load your day.");
      setDay(json as StaffDay);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your day.");
    } finally {
      setLoading(false);
    }
  }, [siteId, staffId]);

  useEffect(() => {
    load();
  }, [load]);

  const money = (n: number) => `${day?.currency ?? "$"}${n.toFixed(2)}`;
  const lang = day?.lang ?? "en";
  LANG = lang;
  const t = ownerT(lang);

  return (
    <OwnerLanguageProvider lang={lang}>
    <main className="mx-auto min-h-screen max-w-2xl bg-gray-50 p-4 pb-16">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {day && (
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-full font-semibold text-white"
              style={{ backgroundColor: day.groomer.color }}
            >
              {day.groomer.name.charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <h1 className="text-xl font-bold text-gray-900">{day ? t("{name}'s day", { name: day.groomer.name }) : t("My day")}</h1>
            {day && <p className="text-sm text-gray-500">{day.businessName}</p>}
          </div>
        </div>
        <button type="button" onClick={load} className="rounded-lg border bg-white px-3 py-2 text-sm font-semibold text-gray-700">
          {t("Refresh")}
        </button>
      </header>

      {loading && !day && <p className="text-sm text-gray-500">{t("Loading…")}</p>}
      {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{t(error)}</p>}

      {day?.timeClock && day.clock && (
        <ClockCard
          status={day.clock}
          siteId={siteId}
          staffId={staffId}
          onChange={(clock) => setDay((d) => (d ? { ...d, clock } : d))}
        />
      )}

      {day?.earnings && (
        <section className="mb-5 rounded-2xl border bg-white p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">{t("This month so far")}</h2>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-2xl font-bold text-gray-900">{day.earnings.visits}</p>
              <p className="text-xs text-gray-500">{t("visits")}</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{money(day.earnings.commission)}</p>
              <p className="text-xs text-gray-500">{t("commission")}</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-teal-700">{money(day.earnings.tips)}</p>
              <p className="text-xs text-gray-500">{t("card tips")}</p>
            </div>
          </div>
          {day.earnings.missingRates > 0 && (
            <p className="mt-2 text-xs text-amber-700">{t("Your commission rate isn't set for some visits yet. Ask the salon owner.")}</p>
          )}
        </section>
      )}

      {day?.plan.days.map((d, i) => (
        <section key={d.date} className="mb-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">{dayTitle(d.date, i)}</h2>
          {d.visits.length === 0 ? (
            <p className="rounded-xl border bg-white p-4 text-sm text-gray-500">{t("No visits.")}</p>
          ) : (
            <ul className="space-y-3">
              {d.visits.map((v) => (
                <Visit key={v.eventUID} v={v} />
              ))}
            </ul>
          )}
        </section>
      ))}

      <p className="mt-8 text-center text-xs text-gray-400">{t("This private link is just for you. Please don't share it.")}</p>
    </main>
    </OwnerLanguageProvider>
  );
}

function Visit({ v }: { v: DayVisit }) {
  const t = useT();
  const p = v.pet;
  const details = [p.breed, p.size, p.coat].filter(Boolean).join(" · ");
  const care = [
    p.allergies && `${t("Allergies:")} ${p.allergies}`,
    p.preferredCut && `${t("Preferred cut:")} ${p.preferredCut}`,
    p.medical && `${t("Medical:")} ${p.medical}`,
    p.medications && `${t("Medications:")} ${p.medications}`,
    p.ownerNotes && `${t("Owner's notes:")} ${p.ownerNotes}`,
  ].filter(Boolean) as string[];
  return (
    <li className="rounded-2xl border bg-white p-4">
      <p className="text-sm font-semibold text-teal-700">
        {clock(v.time)} – {clock(v.endTime)}
      </p>
      <p className="mt-0.5 text-lg font-semibold text-gray-900">
        {v.petName || v.clientName || t("Visit")} <span className="text-base font-normal text-gray-600">· {v.service}</span>
      </p>
      {details && <p className="text-sm text-gray-600">{details}</p>}
      {v.clientName && <p className="text-sm text-gray-600">{t("Owner:")} {v.clientName}</p>}
      {(p.behaviour || v.vaccineAlert) && (
        <p className="mt-2 whitespace-pre-line rounded-lg bg-amber-50 p-2 text-sm text-amber-900">
          {[p.behaviour && `⚠️ ${p.behaviour}`, v.vaccineAlert && `💉 ${v.vaccineAlert}`].filter(Boolean).join("\n")}
        </p>
      )}
      {care.length > 0 && <p className="mt-2 whitespace-pre-line text-sm text-gray-700">{care.join("\n")}</p>}
      {v.privateNotes.length > 0 && (
        <div className="mt-2 rounded-lg bg-gray-50 p-2 text-sm text-gray-700">
          <p className="text-xs font-semibold uppercase text-gray-500">{t("Salon notes")}</p>
          <p className="mt-1 whitespace-pre-line">{v.privateNotes.join("\n")}</p>
        </div>
      )}
      {v.message && <p className="mt-2 text-sm italic text-gray-600">&ldquo;{v.message}&rdquo;</p>}
      {v.shopItems.length > 0 && <p className="mt-2 text-sm text-gray-700">🛍 {t("Bring:")} {v.shopItems.join(", ")}</p>}
      <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold">
        {v.location && v.mapsUrl && (
          <a href={v.mapsUrl} target="_blank" rel="noreferrer" className="text-teal-700">
            📍 {v.location}
          </a>
        )}
        {v.phone && (
          <a href={`tel:${v.phone.replace(/[^\d+]/g, "")}`} className="text-teal-700">
            {t("📞 Call")}
          </a>
        )}
      </div>
    </li>
  );
}

const hm = (minutes: number) => `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;

/* Clock in / out (app/lib/timeClock.ts). Nobody is clocked out automatically; the owner fixes forgotten ones. */
function ClockCard({
  status,
  siteId,
  staffId,
  onChange,
}: {
  status: ClockStatus;
  siteId: string;
  staffId: string;
  onChange: (next: ClockStatus) => void;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  // When the server worked out these totals (they include the open shift up to then).
  const [baseAt, setBaseAt] = useState(() => Date.now());
  useEffect(() => {
    setBaseAt(Date.now());
    setNow(Date.now());
  }, [status]);

  // The running time ticks while clocked in.
  useEffect(() => {
    if (!status.open) return;
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [status.open]);

  async function act(action: "in" | "out") {
    if (action === "out" && !window.confirm(t("Clock out now?"))) return;
    setBusy(true);
    setError("");
    try {
      const k = new URLSearchParams(window.location.search).get("k") ?? "";
      const res = await fetch("/api/staff-day/clock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site: siteId, staff: staffId, k, action }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || t("Couldn't save. Please try again."));
      onChange(json.clock as ClockStatus);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  // Minutes since the server worked out the totals.
  const extra = status.open ? Math.max(0, Math.floor((now - Math.max(baseAt, Date.parse(status.open.since))) / 60_000)) : 0;
  const running = status.open ? Math.max(0, Math.floor((now - Date.parse(status.open.since)) / 60_000)) : 0;

  return (
    <section className={`mb-5 rounded-2xl border p-4 ${status.open ? "border-emerald-300 bg-emerald-50" : "bg-white"}`}>
      {status.open ? (
        <>
          <p className="text-sm font-semibold text-emerald-900">🟢 {t("Clocked in since {time}", { time: clock(status.open.sinceTime) })}</p>
          <p className="mt-1 text-3xl font-bold text-gray-900">{hm(running)}</p>
        </>
      ) : (
        <p className="text-sm font-semibold text-gray-700">{t("You're not clocked in.")}</p>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => act(status.open ? "out" : "in")}
        className={`mt-3 w-full rounded-xl px-4 py-3 text-lg font-bold text-white disabled:opacity-60 ${
          status.open ? "bg-gray-900 hover:bg-black" : "bg-emerald-600 hover:bg-emerald-700"
        }`}
      >
        {busy ? t("Saving…") : status.open ? t("Clock out") : t("Clock in")}
      </button>
      {error && <p className="mt-2 text-sm text-red-700">{t(error)}</p>}
      <p className="mt-3 text-sm text-gray-600">
        {t("Today:")} <strong>{hm(status.todayMinutes + extra)}</strong> · {t("This week:")} <strong>{hm(status.weekMinutes + extra)}</strong>
      </p>
      <p className="mt-1 text-xs text-gray-500">{t("Forgot to clock in or out? Tell the salon owner and they'll fix it.")}</p>
    </section>
  );
}
