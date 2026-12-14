import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import {
  getServiceDuration,
  hasWeeklySchedule,
  overlaps,
  scheduleStartTimes,
  toTime,
  weekdayOf,
} from "@/app/lib/bookingSlots";

/*
 * Server-side booking conflicts.
 *
 * Confirmed appointments live in booking_appointments (written when the
 * business confirms, updated when an appointment is rescheduled and
 * re-confirmed, deleted when it's cancelled). Each one blocks its start
 * time plus its service's duration (default 1 hour).
 */

const supabase = getSupabase();
const MINUTE = 60 * 1000;
const MAX_DURATION_MS = 24 * 60 * MINUTE;

export type BusyInterval = {
  eventUID: string;
  service: string;
  start: number; // epoch ms
  end: number;
};

/* Local business date + time -> epoch ms, or null if invalid / in a clock change. */
export function localToEpoch(date: string, time: string, timeZone: string): number | null {
  try {
    return Temporal.PlainDateTime.from(`${date}T${time}:00`)
      .toZonedDateTime(timeZone, { disambiguation: "reject" })
      .epochMilliseconds;
  } catch {
    return null;
  }
}

export function epochToLocalTime(ms: number, timeZone: string): string {
  const local = Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(timeZone);
  return toTime(local.hour * 60 + local.minute);
}

/* Confirmed appointments overlapping [fromMs, toMs). */
export async function getBusyIntervals(
  siteId: string,
  customer: CustomerConfig,
  fromMs: number,
  toMs: number,
  excludeEventUID?: string
): Promise<BusyInterval[]> {
  const { data, error } = await supabase
    .from("booking_appointments")
    .select("event_uid, service, appointment_at")
    .eq("site_id", siteId)
    .gte("appointment_at", new Date(fromMs - MAX_DURATION_MS).toISOString())
    .lt("appointment_at", new Date(toMs).toISOString())
    .limit(500);

  if (error) {
    // Don't block bookings because of a lookup problem.
    console.error("Booked-time lookup failed:", error);
    return [];
  }

  return (data ?? [])
    .filter((row) => row.event_uid !== excludeEventUID)
    .map((row) => {
      const start = new Date(row.appointment_at).getTime();
      return {
        eventUID: row.event_uid as string,
        service: String(row.service ?? ""),
        start,
        end: start + getServiceDuration(customer, row.service) * MINUTE,
      };
    })
    .filter((b) => !Number.isNaN(b.start) && overlaps(b.start, b.end, fromMs, toMs));
}

export async function findConflict(
  siteId: string,
  customer: CustomerConfig,
  startMs: number,
  durationMinutes: number,
  excludeEventUID?: string
): Promise<BusyInterval | null> {
  const busy = await getBusyIntervals(
    siteId,
    customer,
    startMs,
    startMs + durationMinutes * MINUTE,
    excludeEventUID
  );
  return busy[0] ?? null;
}

/*
 * With a weekly schedule, a requested local time must be one of the
 * offered hourly starts where the whole service fits. Returns an error
 * message, or null when the time is allowed (or no schedule is set).
 */
export function checkAgainstSchedule(
  customer: CustomerConfig,
  date: string,
  time: string,
  durationMinutes: number
): string | null {
  if (!customer.timeZone?.trim() || !hasWeeklySchedule(customer.schedule)) return null;

  const day = weekdayOf(date);
  if (!day) return "Please choose a valid date.";

  const starts = scheduleStartTimes(customer.schedule, day, durationMinutes);
  return starts.includes(time)
    ? null
    : "This time isn't one of the business's open times. Please choose an open time.";
}

export type DaySlots =
  | {
      mode: "slots";
      durationMinutes: number;
      slots: { time: string; available: boolean }[];
    }
  | {
      mode: "free";
      durationMinutes: number;
      busy: { start: string; end: string }[]; // local times, when known
    };

/* What the booking form shows for one date and service. */
export async function getDaySlots(
  siteId: string,
  customer: CustomerConfig,
  date: string,
  service: string
): Promise<DaySlots> {
  const durationMinutes = getServiceDuration(customer, service);
  const timeZone = customer.timeZone?.trim() ?? "";

  // Without a time zone we can't place local times on the calendar.
  if (!timeZone) return { mode: "free", durationMinutes, busy: [] };

  const dayStart = localToEpoch(date, "00:00", timeZone) ?? localToEpoch(date, "01:00", timeZone);
  if (dayStart === null) return { mode: "free", durationMinutes, busy: [] };
  const dayEnd = dayStart + 24 * 60 * MINUTE;

  const busy = await getBusyIntervals(siteId, customer, dayStart, dayEnd + MAX_DURATION_MS);

  if (!hasWeeklySchedule(customer.schedule)) {
    return {
      mode: "free",
      durationMinutes,
      busy: busy
        .filter((b) => overlaps(b.start, b.end, dayStart, dayEnd))
        .map((b) => ({
          start: epochToLocalTime(Math.max(b.start, dayStart), timeZone),
          end: b.end >= dayEnd ? "24:00" : epochToLocalTime(b.end, timeZone),
        })),
    };
  }

  const day = weekdayOf(date);
  const now = Date.now();
  const slots = (day ? scheduleStartTimes(customer.schedule, day, durationMinutes) : []).map(
    (time) => {
      const start = localToEpoch(date, time, timeZone);
      if (start === null) return { time, available: false };
      const end = start + durationMinutes * MINUTE;
      const taken = busy.some((b) => overlaps(b.start, b.end, start, end));
      return { time, available: start > now && !taken };
    }
  );

  return { mode: "slots", durationMinutes, slots };
}
