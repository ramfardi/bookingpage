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
import { splitCombo } from "@/app/lib/serviceCombo";
import { groomerDoes, groomerSchedule, staffIdFor, type Groomer } from "@/app/lib/staff";

/*
 * Server-side booking conflicts.
 *
 * Confirmed appointments live in booking_appointments (written when the
 * business confirms, updated when an appointment is rescheduled and
 * re-confirmed, deleted when it's cancelled). Each one blocks its start
 * time plus its service's duration (default 1 hour). Mobile appointments
 * also block their drive time before the start (travel_minutes, see
 * app/lib/mobileService.ts).
 *
 * Staff (app/lib/staff.ts): each appointment and hold belongs to a groomer
 * (staff_id, null = the owner). With a team, a time is taken only when
 * that groomer is busy; callers that pass no groomer still see every
 * appointment (the old one-calendar behaviour).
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
  staffId: string | null; // groomer (null = the owner)
};

/* A team booking: who can be booked, and which one this is for. */
export type TeamChoice = {
  groomers: Groomer[]; // bookableGroomers(), the owner first
  staffId: string | null; // a groomer's id, or null for "anyone available"
};

type BusyRow = {
  event_uid: string;
  service: string | null;
  appointment_at: string;
  travel_minutes?: number | null;
  client_lat?: number | null;
  client_lon?: number | null;
  staff_id?: string | null;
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

  const withStaff = await query("event_uid, service, appointment_at, travel_minutes, client_lat, client_lon, staff_id");
  if (!withStaff.error) return withStaff;
  // staff_id not added yet (supabase/staff.sql).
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
  staff_id?: string | null;
};

/* Requested times still waiting for the groomer (supabase/booking_holds.sql). */
async function loadHolds(siteId: string, fromIso: string, toIso: string): Promise<HoldRow[]> {
  const query = (columns: string) =>
    supabase
      .from("booking_holds")
      .select(columns)
      .eq("site_id", siteId)
      .gt("expires_at", new Date().toISOString())
      .gte("appointment_at", fromIso)
      .lt("appointment_at", toIso)
      .limit(500);
  let { data, error } = await query("event_uid, appointment_at, duration_minutes, travel_minutes, client_lat, client_lon, staff_id");
  // staff_id not added yet (supabase/staff.sql).
  if (error) ({ data, error } = await query("event_uid, appointment_at, duration_minutes, travel_minutes, client_lat, client_lon"));
  // Table not created yet: no holds.
  return error ? [] : ((data ?? []) as unknown as HoldRow[]);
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
        staffId: h.staff_id ?? null,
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
        staffId: row.staff_id ?? null,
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
  travelMinutes = 0, // mobile visit: drive time before the start is blocked too
  team?: { groomers: Groomer[]; staffId: string } // only this groomer's appointments clash
): Promise<BusyInterval | null> {
  const all = await getBusyIntervals(
    siteId,
    customer,
    startMs - travelBufferMinutes({ driveMinutes: travelMinutes }) * MINUTE,
    startMs + durationMinutes * MINUTE,
    excludeEventUID
  );
  const busy = team ? busyFor(all, team.groomers, team.staffId) : all;
  return busy[0] ?? null;
}

/* One groomer's appointments and holds (a removed groomer's count as the owner's). */
export function busyFor(busy: BusyInterval[], groomers: Groomer[], staffId: string): BusyInterval[] {
  return busy.filter((b) => staffIdFor(groomers, b.staffId) === staffId);
}

/* Groomers who do every part of the service (several services booked together). */
export function groomersFor(customer: CustomerConfig, groomers: Groomer[], service: string): Groomer[] {
  const parts = splitCombo(customer, service);
  return groomers.filter((g) => groomerDoes(g, parts.length ? parts : [service], customer.pricing?.items));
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
  durationMinutes: number,
  groomer?: Groomer // team: this groomer's own hours
): string | null {
  if (!customer.timeZone?.trim() || !hasWeeklySchedule(customer.schedule)) return null;

  const day = weekdayOf(date);
  if (!day) return "Please choose a valid date.";

  const schedule = groomer ? groomerSchedule(customer.schedule, groomer) : customer.schedule;
  const starts = scheduleStartTimes(schedule, day, durationMinutes);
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

/*
 * What the booking form shows for one date and service.
 *
 * team (more than the owner): only groomers who do the service count, each
 * with their own hours and appointments. A time is open when the chosen
 * groomer is free, or for "anyone available" when at least one is.
 */
export async function getDaySlots(
  siteId: string,
  customer: CustomerConfig,
  date: string,
  service: string,
  travelMinutes = 0, // mobile visit: the client's drive time (display only)
  near?: { lat: number; lon: number } | null, // mobile visit: the client's location
  team?: TeamChoice | null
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

  const candidates =
    team && team.groomers.length > 1
      ? groomersFor(customer, team.groomers, service).filter((g) => !team.staffId || g.id === team.staffId)
      : null;
  const busyOf = (g: Groomer) => (team ? busyFor(busy, team.groomers, g.id) : busy);

  if (!hasWeeklySchedule(customer.schedule)) {
    // No weekly schedule: a free time field. Booked times are listed for
    // one groomer; with "anyone available" the server picks a free one.
    const shown = candidates ? (candidates.length === 1 ? busyOf(candidates[0]) : []) : busy;
    return {
      mode: "free",
      durationMinutes,
      busy: shown
        .filter((b) => overlaps(b.start, b.end, dayStart, dayEnd))
        .map((b) => ({
          start: epochToLocalTime(Math.max(b.start, dayStart), timeZone),
          end: b.end >= dayEnd ? "24:00" : epochToLocalTime(b.end, timeZone),
        })),
    };
  }

  const day = weekdayOf(date);
  const now = Date.now();
  const slotsFor = (schedule: NonNullable<CustomerConfig["schedule"]>, taken: BusyInterval[]) =>
    (day ? scheduleStartTimes(schedule, day, durationMinutes) : []).map((time) => {
      const start = localToEpoch(date, time, timeZone);
      if (start === null) return { time, available: false };
      const end = start + durationMinutes * MINUTE;
      const clash = taken.some((b) => overlaps(b.start, b.end, start - buffer, end));
      const available = start > now && !clash;
      // "We're nearby": another visit close by ends just before or starts just after.
      const nearby =
        available &&
        Boolean(near) &&
        taken.some(
          (b) =>
            b.point &&
            (Math.abs(start - b.end) <= NEARBY_WINDOW_MINUTES * MINUTE ||
              Math.abs(b.appointmentStart - end) <= NEARBY_WINDOW_MINUTES * MINUTE) &&
            roadKmBetween(b.point, near!) <= NEARBY_KM
        );
      return nearby ? { time, available, nearby } : { time, available };
    });

  if (!candidates) return { mode: "slots", durationMinutes, slots: slotsFor(customer.schedule, busy) };

  // Each groomer's own hours and appointments; open when any of them is free.
  const merged = new Map<string, { time: string; available: boolean; nearby?: boolean }>();
  for (const g of candidates) {
    for (const slot of slotsFor(groomerSchedule(customer.schedule, g), busyOf(g))) {
      const prev = merged.get(slot.time);
      if (!prev || (slot.available && (!prev.available || (slot.nearby && !prev.nearby)))) merged.set(slot.time, slot);
    }
  }
  const slots = [...merged.values()].sort((a, b) => a.time.localeCompare(b.time));
  return { mode: "slots", durationMinutes, slots };
}

/*
 * "Anyone available": the groomer a request goes to, or null when nobody
 * who does the service is free then. Mobile visits go to the groomer
 * already working closest to the client that day; otherwise to the least
 * busy one that day (then the order on the Team tab).
 */
export async function pickGroomer(input: {
  siteId: string;
  customer: CustomerConfig;
  groomers: Groomer[];
  service: string;
  date: string; // local YYYY-MM-DD
  time: string; // local HH:MM
  startMs: number;
  durationMinutes: number;
  excludeEventUID?: string;
  travelMinutes?: number;
  point?: { lat: number; lon: number } | null;
}): Promise<Groomer | null> {
  const { customer, groomers } = input;
  const candidates = groomersFor(customer, groomers, input.service);
  if (!candidates.length) return null;

  const timeZone = customer.timeZone?.trim() ?? "";
  const dayStart = (timeZone && localToEpoch(input.date, "00:00", timeZone)) || input.startMs - 12 * 60 * MINUTE;
  const dayEnd = dayStart + 24 * 60 * MINUTE;
  const busy = await getBusyIntervals(input.siteId, customer, dayStart - MAX_TRAVEL_MS, dayEnd + MAX_DURATION_MS, input.excludeEventUID);
  const buffer = travelBufferMinutes({ driveMinutes: input.travelMinutes ?? 0 }) * MINUTE;
  const end = input.startMs + input.durationMinutes * MINUTE;

  const free = candidates
    .map((g, order) => ({ g, order, mine: busyFor(busy, groomers, g.id) }))
    .filter(
      ({ g, mine }) =>
        !checkAgainstSchedule(customer, input.date, input.time, input.durationMinutes, g) &&
        !mine.some((b) => overlaps(b.start, b.end, input.startMs - buffer, end))
    )
    .map((x) => {
      const today = x.mine.filter((b) => overlaps(b.start, b.end, dayStart, dayEnd));
      const km = input.point
        ? Math.min(Infinity, ...today.filter((b) => b.point).map((b) => roadKmBetween(b.point!, input.point!)))
        : Infinity;
      return { ...x, count: today.length, km };
    })
    .sort((a, b) => a.km - b.km || a.count - b.count || a.order - b.order);

  return free[0]?.g ?? null;
}

