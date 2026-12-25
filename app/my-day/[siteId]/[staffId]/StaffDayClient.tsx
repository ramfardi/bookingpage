"use client";

import { useCallback, useEffect, useState } from "react";
import type { StaffDay } from "@/app/lib/staffDay";
import type { DayVisit } from "@/app/lib/dayPlan";

/*
 * A groomer's "My day" (app/lib/staffDay.ts): today and tomorrow, their
 * visits only, with what they need for each pet, and their earnings this
 * month. The private key comes from the link (?k=).
 */

function clock(time: string) {
  const [h, m] = time.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

function dayTitle(date: string, i: number) {
  const nice = new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  return i === 0 ? `Today · ${nice}` : i === 1 ? `Tomorrow · ${nice}` : nice;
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

  return (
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
            <h1 className="text-xl font-bold text-gray-900">{day ? `${day.groomer.name}'s day` : "My day"}</h1>
            {day && <p className="text-sm text-gray-500">{day.businessName}</p>}
          </div>
        </div>
        <button type="button" onClick={load} className="rounded-lg border bg-white px-3 py-2 text-sm font-semibold text-gray-700">
          Refresh
        </button>
      </header>

      {loading && !day && <p className="text-sm text-gray-500">Loading…</p>}
      {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}

      {day?.earnings && (
        <section className="mb-5 rounded-2xl border bg-white p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">This month so far</h2>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-2xl font-bold text-gray-900">{day.earnings.visits}</p>
              <p className="text-xs text-gray-500">visits</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{money(day.earnings.commission)}</p>
              <p className="text-xs text-gray-500">commission</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-teal-700">{money(day.earnings.tips)}</p>
              <p className="text-xs text-gray-500">card tips</p>
            </div>
          </div>
          {day.earnings.missingRates > 0 && (
            <p className="mt-2 text-xs text-amber-700">Your commission rate isn&apos;t set for some visits yet. Ask the salon owner.</p>
          )}
        </section>
      )}

      {day?.plan.days.map((d, i) => (
        <section key={d.date} className="mb-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">{dayTitle(d.date, i)}</h2>
          {d.visits.length === 0 ? (
            <p className="rounded-xl border bg-white p-4 text-sm text-gray-500">No visits.</p>
          ) : (
            <ul className="space-y-3">
              {d.visits.map((v) => (
                <Visit key={v.eventUID} v={v} />
              ))}
            </ul>
          )}
        </section>
      ))}

      {/* Clock in / out goes here when it's built (day.timeClock). */}

      <p className="mt-8 text-center text-xs text-gray-400">This private link is just for you. Please don&apos;t share it.</p>
    </main>
  );
}

function Visit({ v }: { v: DayVisit }) {
  const p = v.pet;
  const details = [p.breed, p.size, p.coat].filter(Boolean).join(" · ");
  const care = [
    p.allergies && `Allergies: ${p.allergies}`,
    p.preferredCut && `Preferred cut: ${p.preferredCut}`,
    p.medical && `Medical: ${p.medical}`,
    p.medications && `Medications: ${p.medications}`,
    p.ownerNotes && `Owner's notes: ${p.ownerNotes}`,
  ].filter(Boolean) as string[];
  return (
    <li className="rounded-2xl border bg-white p-4">
      <p className="text-sm font-semibold text-teal-700">
        {clock(v.time)} – {clock(v.endTime)}
      </p>
      <p className="mt-0.5 text-lg font-semibold text-gray-900">
        {v.petName || v.clientName || "Visit"} <span className="text-base font-normal text-gray-600">· {v.service}</span>
      </p>
      {details && <p className="text-sm text-gray-600">{details}</p>}
      {v.clientName && <p className="text-sm text-gray-600">Owner: {v.clientName}</p>}
      {(p.behaviour || v.vaccineAlert) && (
        <p className="mt-2 whitespace-pre-line rounded-lg bg-amber-50 p-2 text-sm text-amber-900">
          {[p.behaviour && `⚠️ ${p.behaviour}`, v.vaccineAlert && `💉 ${v.vaccineAlert}`].filter(Boolean).join("\n")}
        </p>
      )}
      {care.length > 0 && <p className="mt-2 whitespace-pre-line text-sm text-gray-700">{care.join("\n")}</p>}
      {v.privateNotes.length > 0 && (
        <div className="mt-2 rounded-lg bg-gray-50 p-2 text-sm text-gray-700">
          <p className="text-xs font-semibold uppercase text-gray-500">Salon notes</p>
          <p className="mt-1 whitespace-pre-line">{v.privateNotes.join("\n")}</p>
        </div>
      )}
      {v.message && <p className="mt-2 text-sm italic text-gray-600">&ldquo;{v.message}&rdquo;</p>}
      {v.shopItems.length > 0 && <p className="mt-2 text-sm text-gray-700">🛍 Bring: {v.shopItems.join(", ")}</p>}
      <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold">
        {v.location && v.mapsUrl && (
          <a href={v.mapsUrl} target="_blank" rel="noreferrer" className="text-teal-700">
            📍 {v.location}
          </a>
        )}
        {v.phone && (
          <a href={`tel:${v.phone.replace(/[^\d+]/g, "")}`} className="text-teal-700">
            📞 Call
          </a>
        )}
      </div>
    </li>
  );
}
