"use client";

import { useEffect, useState } from "react";
import { formatDuration } from "@/app/lib/bookingSlots";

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
      slots: { time: string; available: boolean }[];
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

/* "14:00" -> "2:00 PM" */
function displayTime(time: string) {
  const [h, m] = time.split(":").map(Number);
  if (h === 24) return "midnight";
  const suffix = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}

export default function TimePicker({
  siteId,
  service,
  refreshKey = 0,
  travelMinutes = 0,
}: {
  siteId: string | null;
  service: string;
  refreshKey?: number; // bump to reload (e.g. after "time already booked")
  travelMinutes?: number; // mobile service: drive time blocked before the start
}) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [data, setData] = useState<SlotsResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setTime("");
    setData(null);
    if (!siteId || !date || !service) return;

    const controller = new AbortController();
    setLoading(true);

    fetch(
      `/api/booking/slots?siteId=${encodeURIComponent(siteId)}&date=${date}&service=${encodeURIComponent(service)}` +
        (travelMinutes > 0 ? `&travel=${travelMinutes}` : ""),
      { signal: controller.signal, cache: "no-store" }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json: SlotsResponse | null) => setData(json))
      .catch(() => {
        // Network problem: fall back to a free time field.
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [siteId, date, service, refreshKey, travelMinutes]);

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

      {!service && date && (
        <p className="text-sm text-gray-500">Select a service to see open times.</p>
      )}

      {loading && <p className="text-sm text-gray-500">Checking open times…</p>}

      {data && !loading && (
        <p className="text-sm text-gray-600">
          Takes about <strong>{formatDuration(data.durationMinutes)}</strong>.
        </p>
      )}

      {slotsMode && !loading ? (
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
              (e.target as HTMLInputElement).setCustomValidity("Please choose a time.")
            }
            onInput={(e) => (e.target as HTMLInputElement).setCustomValidity("")}
          />

          {data.slots.some((s) => s.available) ? (
            <div role="radiogroup" aria-label="Available times" className="grid grid-cols-3 gap-2">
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
                        ? "border-gray-300 hover:border-indigo-400"
                        : "cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400 line-through"
                  }`}
                >
                  {displayTime(slot.time)}
                  {!slot.available && <span className="sr-only"> (unavailable)</span>}
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              No open times on this day. Please choose another date.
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
                Already booked this day:{" "}
                {data.busy
                  .map((b) => `${displayTime(b.start)}–${displayTime(b.end)}`)
                  .join(", ")}
              </p>
            )}
          </>
        )
      )}
    </div>
  );
}
