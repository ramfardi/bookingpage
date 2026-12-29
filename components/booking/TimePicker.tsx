"use client";

import { useEffect, useRef, useState } from "react";
import { formatDuration, weekdayOf } from "@/app/lib/bookingSlots";
import { clientLanguage, intlLocale, pick, timeText, type ClientLanguage } from "@/app/lib/i18n";
import { booking, daysListText } from "@/app/lib/i18n/text/booking";

import type { ScheduleDay } from "@/app/lib/customerConfig";
import type { ClientLocation } from "./MobileLocationField";

/*
 * Date + time fields for the booking form (submitted as preferred_date
 * and preferred_time).
 *
 * - Business with a weekly schedule: hourly start times where the whole
 *   service fits, with already-booked times shown as "Booked".
 * - No schedule: a free time field, plus a note of times already booked
 *   that day.
 * The server checks again on submit, so a time taken in the meantime is
 * still rejected.
 */

type SlotsResponse =
  | {
      mode: "slots";
      durationMinutes: number;
      slots: { time: string; available: boolean; nearby?: boolean }[];
    }
  | {
      mode: "free";
      durationMinutes: number;
      busy: { start: string; end: string }[];
    };

function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* "14:00" -> "2:00 PM" (English) or "14:00" */
function displayTime(time: string, lang: ClientLanguage = "en") {
  const [h, m] = time.split(":").map(Number);
  if (h === 24) return pick(booking, lang).midnight;
  if (lang !== "en") return timeText(time, lang);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}

export default function TimePicker({
  siteId,
  service,
  refreshKey = 0,
  travelMinutes = 0,
  location = null,
  lang = "en",
  staffId = null,
}: {
  siteId: string | null;
  service: string;
  refreshKey?: number; // bump to reload (e.g. after "time already booked")
  travelMinutes?: number; // mobile service: drive time blocked before the start
  location?: ClientLocation | null; // mobile service: zone days + "we're nearby"
  lang?: ClientLanguage; // pet grooming: the site's client language
  staffId?: string | null; // team: the chosen groomer (null = anyone available)
}) {
  const tx = pick(booking, lang);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [data, setData] = useState<SlotsResponse | null>(null);
  const [loading, setLoading] = useState(false);

  // Links like ?date=2027-01-12&time=10:00 (waitlist "a time opened up"
  // emails) open with that day and, if still free, that time chosen.
  const pendingTime = useRef<string | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const d = q.get("date");
    const t = q.get("time");
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= todayLocal()) {
      setDate(d);
      if (t && /^\d{2}:\d{2}$/.test(t)) pendingTime.current = t;
    }
  }, []);

  const zoneDays = location?.zone?.days ?? null;
  const offZoneDay = Boolean(zoneDays && date && !zoneDays.includes(weekdayOf(date) as ScheduleDay));
  const point = location?.point ?? null;

  useEffect(() => {
    setTime("");
    setData(null);
    if (!siteId || !date || !service || offZoneDay) return;

    const controller = new AbortController();
    setLoading(true);

    fetch(
      `/api/booking/slots?siteId=${encodeURIComponent(siteId)}&date=${date}&service=${encodeURIComponent(service)}` +
        (travelMinutes > 0 ? `&travel=${travelMinutes}` : "") +
        (point ? `&lat=${point.lat}&lon=${point.lon}` : "") +
        (staffId ? `&staff=${encodeURIComponent(staffId)}` : ""),
      { signal: controller.signal, cache: "no-store" }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json: SlotsResponse | null) => {
        setData(json);
        const wanted = pendingTime.current;
        if (wanted && json) {
          const free = json.mode === "free" || json.slots.some((s) => s.time === wanted && s.available);
          if (free) setTime(wanted);
          pendingTime.current = null;
        }
      })
      .catch(() => {
        // Network problem: fall back to a free time field.
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId, date, service, refreshKey, travelMinutes, offZoneDay, point?.lat, point?.lon, staffId]);

  const slotsMode = data?.mode === "slots";

  return (
    <div className="space-y-3">
      <input
        type="date"
        name="preferred_date"
        required
        min={todayLocal()}
        value={date}
        onChange={(e) => setDate(e.target.value)}
        className="w-full border rounded-xl p-3"
      />
      {/* The date box and its calendar follow the client's phone settings
          (language, 12/31 or 31/12, first weekday): spell the chosen day out
          in the site's language so there's no doubt. Arabic: Gregorian
          months (يناير...), Western digits. */}
      {date && lang !== "en" && (
        <p className="-mt-1 text-sm font-medium text-gray-700">
          {new Date(`${date}T00:00:00Z`).toLocaleDateString(intlLocale(lang), {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </p>
      )}

      {zoneDays && (
        <p className={`rounded-xl p-3 text-sm ${offZoneDay ? "bg-amber-50 text-amber-900" : "bg-teal-50 text-teal-900"}`}>
          {offZoneDay
            ? tx.notInArea(daysListText(zoneDays, lang))
            : tx.areaDays(daysListText(zoneDays, lang))}
        </p>
      )}

      {!service && date && (
        <p className="text-sm text-gray-500">{tx.selectService}</p>
      )}

      {loading && <p className="text-sm text-gray-500">{tx.checkingTimes}</p>}

      {data && !loading && (
        <p className="text-sm text-gray-600">
          {tx.takesAbout} <strong>{formatDuration(data.durationMinutes, lang)}</strong>.
        </p>
      )}

      {slotsMode && !loading && data.slots.some((s) => s.nearby) && (
        <p className="text-sm text-emerald-800">
          🚐 <strong>{tx.nearby}</strong> {tx.nearbyTimes}
        </p>
      )}

      {offZoneDay ? null : slotsMode && !loading ? (
        <>
          {/* Submitted value; "required" makes the browser ask for a time. */}
          <input
            type="text"
            name="preferred_time"
            value={time}
            required
            readOnly
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
            onInvalid={(e) =>
              (e.target as HTMLInputElement).setCustomValidity(tx.chooseTime)
            }
            onInput={(e) => (e.target as HTMLInputElement).setCustomValidity("")}
          />

          {data.slots.some((s) => s.available) ? (
            <div role="radiogroup" aria-label={tx.availableTimes} className="grid grid-cols-3 gap-2 rounded-xl">
              {data.slots.map((slot) => (
                <button
                  key={slot.time}
                  type="button"
                  role="radio"
                  aria-checked={time === slot.time}
                  disabled={!slot.available}
                  onClick={() => setTime(slot.time)}
                  className={`rounded-xl border px-2 py-2.5 text-sm transition ${
                    time === slot.time
                      ? "border-indigo-600 bg-indigo-600 font-semibold text-white"
                      : slot.available
                        ? slot.nearby
                          ? "border-emerald-400 bg-emerald-50 font-medium text-emerald-900 hover:border-emerald-600"
                          : "border-gray-300 hover:border-indigo-400"
                        : "cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400 line-through"
                  }`}
                >
                  {slot.nearby && <span aria-hidden="true">🚐 </span>}
                  {displayTime(slot.time, lang)}
                  {slot.nearby && <span className="sr-only">{tx.nearbySr}</span>}
                  {!slot.available && <span className="sr-only">{tx.unavailableSr}</span>}
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              {tx.noTimes}
            </p>
          )}
        </>
      ) : (
        !loading && (
          <>
            <input
              type="time"
              name="preferred_time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full border rounded-xl p-3"
            />
            {data?.mode === "free" && data.busy.length > 0 && (
              <p className="text-sm text-gray-600">
                {tx.alreadyBooked}{" "}
                {data.busy
                  .map((b) => `${displayTime(b.start, lang)}–${displayTime(b.end, lang)}`)
                  .join(", ")}
              </p>
            )}
          </>
        )
      )}
    </div>
  );
}
