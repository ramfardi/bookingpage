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
import {
  MAX_DRIVE_MINUTES,
  NEARBY_KM,
  NEARBY_WINDOW_MINUTES,
  roadKmBetween,
  travelBufferMinutes,
} from "@/app/lib/mobileService";

/*
 * Server-side booking conflicts.
 *
 * Confirmed appointments live in booking_appointments (written when the
 * business confirms, updated when an appointment is rescheduled and
 * re-confirmed, deleted when it's cancelled). Each one blocks its start
 * time plus its service's duration (default 1 hour). Mobile appointments
 * also block their drive time before the start (travel_minutes, see
 * app/lib/mobileService.ts).
 */

const supabase = getSupabase();
const MINUTE = 60 * 1000;
const MAX_DURATION_MS = 24 * 60 * MINUTE;
const MAX_TRAVEL_MS = MAX_DRIVE_MINUTES * MINUTE;

export type BusyInterval = {
  eventUID: string;
  service: string;
  start: number; // epoch ms, including drive time before a mobile visit
  end: number;
  appointmentStart: number; // epoch ms, without drive time
  point?: { lat: number; lon: number }; // mobile visit location
};

type BusyRow = {
  event_uid: string;
  service: string | null;
  appointment_at: string;
  travel_minutes?: number | null;
  client_lat?: number | null;
  client_lon?: number | null;
};

async function loadBusyRows(siteId: string, fromIso: string, toIso: string) {
  const query = (columns: string) =>
    supabase
      .from("booking_appointments")
      .select(columns)
      .eq("site_id", siteId)
      .gte("appointment_at", fromIso)
      .lt("appointment_at", toIso)
      .limit(500);

  const first = await query("event_uid, service, appointment_at, travel_minutes, client_lat, client_lon");
  if (!first.error) return first;
  // travel_minutes not added yet (supabase/mobile_services.sql): keep blocking without it.
  return query("event_uid, service, appointment_at");
}

type HoldRow = {
  event_uid: string;
  appointment_at: string;
  duration_minutes: number | null;
  travel_minutes: number | null;
  client_lat: number | null;
  client_lon: number | null;
};

/* Requested times still waiting for the groomer (supabase/booking_holds.sql). */
async function loadHolds(siteId: string, fromIso: string, toIso: string): Promise<HoldRow[]> {
  const { data, error } = await supabase
    .from("booking_holds")
    .select("event_uid, appointment_at, duration_minutes, travel_minutes, client_lat, client_lon")
    .eq("site_id", siteId)
    .gt("expires_at", new Date().toISOString())
    .gte("appointment_at", fromIso)
    .lt("appointment_at", toIso)
    .limit(500);
  // Table not created yet: no holds.
  return error ? [] : ((data ?? []) as HoldRow[]);
}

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
  const fromIso = new Date(fromMs - MAX_DURATION_MS).toISOString();
  // A later appointment's drive time can reach back into this window.
  const toIso = new Date(toMs + MAX_TRAVEL_MS).toISOString();
  const [{ data, error }, holds] = await Promise.all([loadBusyRows(siteId, fromIso, toIso), loadHolds(siteId, fromIso, toIso)]);

  if (error) {
    // Don't block bookings because of a lookup problem.
    console.error("Booked-time lookup failed:", error);
    return [];
  }

  const rows = (data ?? []) as unknown as BusyRow[];
  const booked = new Set(rows.map((r) => r.event_uid));
  // A held request counts as booked until the groomer decides.
  const held: BusyInterval[] = holds
    .filter((h) => h.event_uid !== excludeEventUID && !booked.has(h.event_uid))
    .map((h) => {
      const start = new Date(h.appointment_at).getTime();
      const lat = Number(h.client_lat);
      const lon = Number(h.client_lon);
      return {
        eventUID: h.event_uid,
        service: "Requested",
        start: start - travelBufferMinutes({ driveMinutes: h.travel_minutes ?? 0 }) * MINUTE,
        end: start + Math.max(5, Number(h.duration_minutes) || 60) * MINUTE,
        appointmentStart: start,
        ...(h.client_lat != null && h.client_lon != null && Number.isFinite(lat) && Number.isFinite(lon) ? { point: { lat, lon } } : {}),
      };
    })
    .filter((b) => !Number.isNaN(b.start) && overlaps(b.start, b.end, fromMs, toMs));

  return rows
    .filter((row) => row.event_uid !== excludeEventUID)
    .map((row) => {
      const start = new Date(row.appointment_at).getTime();
      const lat = Number(row.client_lat);
      const lon = Number(row.client_lon);
      return {
        eventUID: row.event_uid,
        service: String(row.service ?? ""),
        start: start - travelBufferMinutes({ driveMinutes: row.travel_minutes ?? 0 }) * MINUTE,
        end: start + getServiceDuration(customer, row.service) * MINUTE,
        appointmentStart: start,
        ...(row.client_lat != null && row.client_lon != null && Number.isFinite(lat) && Number.isFinite(lon)
          ? { point: { lat, lon } }
          : {}),
      };
    })
    .filter((b) => !Number.isNaN(b.start) && overlaps(b.start, b.end, fromMs, toMs))
    .concat(held);
}

export async function findConflict(
  siteId: string,
  customer: CustomerConfig,
  startMs: number,
  durationMinutes: number,
  excludeEventUID?: string,
  travelMinutes = 0 // mobile visit: drive time before the start is blocked too
): Promise<BusyInterval | null> {
  const busy = await getBusyIntervals(
    siteId,
    customer,
    startMs - travelBufferMinutes({ driveMinutes: travelMinutes }) * MINUTE,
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
      // nearby: the groomer is already close by just before / after
      slots: { time: string; available: boolean; nearby?: boolean }[];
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
  service: string,
  travelMinutes = 0, // mobile visit: the client's drive time (display only)
  near?: { lat: number; lon: number } | null // mobile visit: the client's location
): Promise<DaySlots> {
  const buffer = travelBufferMinutes({ driveMinutes: travelMinutes }) * MINUTE;
  const durationMinutes = getServiceDuration(customer, service);
  const timeZone = customer.timeZone?.trim() ?? "";

  // Without a time zone we can't place local times on the calendar.
  if (!timeZone) return { mode: "free", durationMinutes, busy: [] };

  const dayStart = localToEpoch(date, "00:00", timeZone) ?? localToEpoch(date, "01:00", timeZone);
  if (dayStart === null) return { mode: "free", durationMinutes, busy: [] };
  const dayEnd = dayStart + 24 * 60 * MINUTE;

  const busy = await getBusyIntervals(siteId, customer, dayStart - MAX_TRAVEL_MS, dayEnd + MAX_DURATION_MS);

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
      const taken = busy.some((b) => overlaps(b.start, b.end, start - buffer, end));
      const available = start > now && !taken;
      // "We're nearby": another visit close by ends just before or starts just after.
      const nearby =
        available &&
        Boolean(near) &&
        busy.some(
          (b) =>
            b.point &&
            (Math.abs(start - b.end) <= NEARBY_WINDOW_MINUTES * MINUTE ||
              Math.abs(b.appointmentStart - end) <= NEARBY_WINDOW_MINUTES * MINUTE) &&
            roadKmBetween(b.point, near!) <= NEARBY_KM
        );
      return nearby ? { time, available, nearby } : { time, available };
    }
  );

  return { mode: "slots", durationMinutes, slots };
}
