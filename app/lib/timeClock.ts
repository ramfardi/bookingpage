import "server-only";

import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { localToEpoch } from "@/app/lib/bookingConflicts";
import { toMinutes, weekdayOf } from "@/app/lib/bookingSlots";
import { localDate } from "@/app/lib/dayPlan";
import type { StaffMember } from "@/app/lib/staff";

/*
 * Clock in / out for groomers (teams, TIME_CLOCK in app/lib/staff.ts).
 * Table: public.staff_time_entries (supabase/time_clock.sql).
 *
 * - Groomers clock in and out on their private "My day" page (no login,
 *   the link is the key). One open shift per groomer.
 * - Nobody is clocked out automatically. A shift still open after the
 *   groomer's closing time (their hours, else the business's), after 12
 *   hours, or overnight is flagged for the owner to fix.
 * - The owner fixes, adds and removes shifts on the Team tab. Every fix
 *   is kept on the shift (changes: when, before, after, note), and removed
 *   shifts are only marked removed.
 * - Times are the business's local time (customer.timeZone).
 */

const TABLE = "staff_time_entries";
const HOUR = 3_600_000;
const FLAG_AFTER_MS = 12 * HOUR; // open this long = needs fixing
const MAX_SHIFT_MS = 24 * HOUR; // longest shift the owner can enter
const CLOSING_GRACE_MS = 30 * 60_000;

export type ClockTimes = { in: string; out: string | null }; // ISO
export type ClockChange = {
  at: string; // ISO, when the owner changed it
  action: "added" | "edited" | "removed";
  before?: ClockTimes;
  after?: ClockTimes;
  note?: string;
};

export type TimeEntry = {
  id: string;
  staffId: string;
  clockIn: string; // ISO
  clockOut: string | null;
  date: string; // local date of clock-in
  inTime: string; // "09:02"
  outDate: string | null;
  outTime: string | null;
  minutes: number; // so far, when still open
  open: boolean;
  needsFix: boolean; // open past closing time / 12 h / overnight
  changes: ClockChange[];
};

export type ClockStatus = {
  open: { since: string; sinceTime: string } | null;
  todayMinutes: number;
  weekMinutes: number; // since Monday
};

type Row = {
  id: string;
  site_id: string;
  staff_id: string;
  clock_in: string;
  clock_out: string | null;
  changes: ClockChange[] | null;
  removed_at: string | null;
};

/* A problem the owner or groomer can act on (shown as is). */
export class ClockError extends Error {}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
const tzOf = (customer: Pick<CustomerConfig, "timeZone">) => customer.timeZone?.trim() || null;

/* Epoch ms -> the business's local date and time. */
export function localParts(ms: number, timeZone: string | null): { date: string; time: string } {
  if (timeZone) {
    try {
      const z = Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(timeZone);
      return { date: z.toPlainDate().toString(), time: `${pad(z.hour)}:${pad(z.minute)}` };
    } catch {
      // Unknown time zone: UTC below.
    }
  }
  const iso = new Date(ms).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

/* The business's local date and time -> epoch ms (null: not a real time, e.g. a DST gap). */
export function localMs(date: string, time: string, timeZone: string | null): number | null {
  if (!DATE.test(date) || !TIME.test(time)) return null;
  if (timeZone) {
    const ms = localToEpoch(date, time, timeZone);
    if (ms !== null) return ms;
    // Ambiguous hour when clocks go back: take the earlier one.
    try {
      return Temporal.PlainDateTime.from(`${date}T${time}:00`).toZonedDateTime(timeZone, { disambiguation: "earlier" }).epochMilliseconds;
    } catch {
      return null;
    }
  }
  const ms = Date.parse(`${date}T${time}:00Z`);
  return Number.isFinite(ms) ? ms : null;
}

/* When the groomer's working day ends (their own hours, else the business's), or null when unknown. */
export function closingMs(
  customer: Pick<CustomerConfig, "schedule" | "timeZone">,
  member: Pick<StaffMember, "days"> | undefined,
  date: string
): number | null {
  const s = customer.schedule;
  const day = weekdayOf(date);
  if (!s?.enabled || !day) return null;
  const blocks = (member?.days ?? s.days)?.[day];
  if (!blocks?.length) return null; // not a working day: the 12 h / overnight checks still apply
  const end = Math.max(...blocks.map(toMinutes)) + (s.intervalMinutes > 0 ? s.intervalMinutes : 30); // end of the last open block
  if (end >= 24 * 60) return null;
  return localMs(date, `${pad(end / 60)}:${pad(end % 60)}`, tzOf(customer));
}

/* A stored shift as the owner and groomer see it. */
export function toEntry(
  row: Row,
  customer: Pick<CustomerConfig, "schedule" | "timeZone" | "staff">,
  now = Date.now()
): TimeEntry {
  const tz = tzOf(customer);
  const inMs = Date.parse(row.clock_in);
  const outMs = row.clock_out ? Date.parse(row.clock_out) : null;
  const start = localParts(inMs, tz);
  const end = outMs !== null ? localParts(outMs, tz) : null;
  const open = outMs === null;
  let needsFix = false;
  if (open) {
    const member = customer.staff?.members?.find((m) => m.id === row.staff_id);
    const closing = closingMs(customer, member, start.date);
    needsFix =
      now - inMs > FLAG_AFTER_MS ||
      localParts(now, tz).date > start.date ||
      (closing !== null && closing > inMs && now > closing + CLOSING_GRACE_MS);
  }
  return {
    id: row.id,
    staffId: row.staff_id,
    clockIn: new Date(inMs).toISOString(),
    clockOut: outMs !== null ? new Date(outMs).toISOString() : null,
    date: start.date,
    inTime: start.time,
    outDate: end?.date ?? null,
    outTime: end?.time ?? null,
    minutes: Math.max(0, Math.round(((outMs ?? now) - inMs) / 60_000)),
    open,
    needsFix,
    changes: Array.isArray(row.changes) ? row.changes : [],
  };
}

/* "3 h 05 min" */
export const hoursText = (minutes: number) => `${Math.floor(minutes / 60)} h ${pad(minutes % 60)} min`;

/* ---------------- database ---------------- */

function check(error: { message: string; code?: string } | null) {
  if (!error) return;
  if (/staff_time_entries/.test(error.message) || error.code === "42P01") {
    console.error("Time clock table missing? Run supabase/time_clock.sql.", error.message);
    throw new ClockError("Clock in isn't set up yet. Please try again later.");
  }
  throw new Error(`time clock: ${error.message}`);
}

const live = () => getSupabase().from(TABLE);

async function openRow(siteId: string, staffId: string): Promise<Row | null> {
  const { data, error } = await live()
    .select("*")
    .eq("site_id", siteId)
    .eq("staff_id", staffId)
    .is("clock_out", null)
    .is("removed_at", null)
    .order("clock_in", { ascending: false })
    .limit(1);
  check(error);
  return ((data ?? []) as Row[])[0] ?? null;
}

/* Clock in. Already clocked in: the open shift stays as it is. */
export async function clockIn(siteId: string, staffId: string, now = Date.now()): Promise<void> {
  if (await openRow(siteId, staffId)) return;
  const { error } = await live().insert({ site_id: siteId, staff_id: staffId, clock_in: new Date(now).toISOString() });
  if (error?.code === "23505") return; // a second tap at the same moment
  check(error);
}

/* Clock out of the open shift (false: wasn't clocked in). */
export async function clockOut(siteId: string, staffId: string, now = Date.now()): Promise<boolean> {
  const open = await openRow(siteId, staffId);
  if (!open) return false;
  const out = Math.max(now, Date.parse(open.clock_in));
  const { error } = await live().update({ clock_out: new Date(out).toISOString() }).eq("id", open.id).is("clock_out", null);
  check(error);
  return true;
}

/* Monday of the week `date` is in. */
const weekStart = (date: string) => {
  const d = Temporal.PlainDate.from(date);
  return d.subtract({ days: d.dayOfWeek - 1 }).toString();
};

async function rowsBetween(siteId: string, startMs: number, endMs: number, staffId?: string): Promise<Row[]> {
  let q = live()
    .select("*")
    .eq("site_id", siteId)
    .is("removed_at", null)
    .gte("clock_in", new Date(startMs).toISOString())
    .lt("clock_in", new Date(endMs).toISOString())
    .order("clock_in", { ascending: true })
    .limit(5000);
  if (staffId) q = q.eq("staff_id", staffId);
  const { data, error } = await q;
  check(error);
  return (data ?? []) as Row[];
}

function dayBounds(customer: Pick<CustomerConfig, "timeZone">, from: string, to: string) {
  const tz = tzOf(customer);
  const next = Temporal.PlainDate.from(to).add({ days: 1 }).toString();
  return { startMs: localMs(from, "00:00", tz) ?? Date.parse(`${from}T00:00:00Z`), endMs: localMs(next, "00:00", tz) ?? Date.parse(`${next}T00:00:00Z`) };
}

/* The groomer's "My day" box: clocked in since, today's and this week's hours. */
export async function clockStatus(siteId: string, customer: CustomerConfig, staffId: string, now = Date.now()): Promise<ClockStatus> {
  const today = localDate(customer, 0, now);
  const { startMs, endMs } = dayBounds(customer, weekStart(today), today);
  const rows = await rowsBetween(siteId, startMs, endMs, staffId);
  const open = await openRow(siteId, staffId);
  if (open && !rows.some((r) => r.id === open.id)) rows.push(open);
  const entries = rows.map((r) => toEntry(r, customer, now));
  const current = entries.find((e) => e.open) ?? null;
  return {
    open: current ? { since: current.clockIn, sinceTime: current.inTime } : null,
    todayMinutes: entries.filter((e) => e.date === today).reduce((s, e) => s + e.minutes, 0),
    weekMinutes: entries.filter((e) => e.date >= weekStart(today)).reduce((s, e) => s + e.minutes, 0),
  };
}

/* Shifts that started between `from` and `to` (local dates), plus any shift still open. */
export async function listShifts(siteId: string, customer: CustomerConfig, from: string, to: string, now = Date.now()): Promise<TimeEntry[]> {
  if (!DATE.test(from) || !DATE.test(to) || from > to) throw new ClockError("Choose a start and end date.");
  const { startMs, endMs } = dayBounds(customer, from, to);
  const rows = await rowsBetween(siteId, startMs, endMs);
  const { data, error } = await live().select("*").eq("site_id", siteId).is("clock_out", null).is("removed_at", null).limit(100);
  check(error);
  for (const r of (data ?? []) as Row[]) if (!rows.some((x) => x.id === r.id)) rows.push(r);
  return rows.map((r) => toEntry(r, customer, now)).sort((a, b) => a.clockIn.localeCompare(b.clockIn));
}

export type ShiftInput = {
  id?: string; // missing = a new shift
  staffId: string;
  date: string;
  inTime: string;
  outDate?: string | null;
  outTime?: string | null; // empty = still clocked in
  note?: string;
};

/* The owner adds or fixes a shift. The change is recorded on the shift. */
export async function saveShift(siteId: string, customer: CustomerConfig, input: ShiftInput, now = Date.now()): Promise<void> {
  const tz = tzOf(customer);
  const members = customer.staff?.members ?? [];
  const member = members.find((m) => m.id === input.staffId);
  if (!member) throw new ClockError("Choose a groomer.");

  const inMs = localMs(input.date, input.inTime, tz);
  if (inMs === null) throw new ClockError("Enter a clock-in date and time.");
  const hasOut = Boolean(input.outTime);
  const outMs = hasOut ? localMs(input.outDate || input.date, input.outTime!, tz) : null;
  if (hasOut && outMs === null) throw new ClockError("Enter a valid clock-out time.");
  if (inMs > now + 60_000) throw new ClockError("Clock-in can't be in the future.");
  if (outMs !== null && outMs > now + 5 * 60_000) throw new ClockError("Clock-out can't be in the future.");
  if (outMs !== null && outMs <= inMs) throw new ClockError("Clock-out must be after clock-in. For an overnight shift, set the clock-out date.");
  if (outMs !== null && outMs - inMs > MAX_SHIFT_MS) throw new ClockError("A shift can't be longer than 24 hours.");

  const note = String(input.note ?? "").trim().slice(0, 300) || undefined;
  const after: ClockTimes = { in: new Date(inMs).toISOString(), out: outMs !== null ? new Date(outMs).toISOString() : null };

  let existing: Row | null = null;
  if (input.id && !UUID.test(input.id)) throw new ClockError("That shift was removed. Refresh and try again.");
  if (input.id) {
    const { data, error } = await live().select("*").eq("id", input.id).eq("site_id", siteId).is("removed_at", null).maybeSingle();
    check(error);
    existing = (data as Row | null) ?? null;
    if (!existing) throw new ClockError("That shift was removed. Refresh and try again.");
    if (existing.staff_id !== input.staffId) throw new ClockError("A shift can't move to another groomer. Remove it and add a new one.");
  }
  if (outMs === null && !(existing && existing.clock_out === null)) {
    throw new ClockError("Enter a clock-out time.");
  }

  // No overlap with the groomer's other shifts.
  const { data: near, error: nearError } = await live()
    .select("*")
    .eq("site_id", siteId)
    .eq("staff_id", input.staffId)
    .is("removed_at", null)
    .lt("clock_in", new Date(outMs ?? now).toISOString())
    .gte("clock_in", new Date(inMs - MAX_SHIFT_MS).toISOString())
    .limit(50);
  check(nearError);
  const clash = ((near ?? []) as Row[]).find((r) => {
    if (r.id === existing?.id) return false;
    const rIn = Date.parse(r.clock_in);
    const rOut = r.clock_out ? Date.parse(r.clock_out) : now;
    return rIn < (outMs ?? now) && rOut > inMs;
  });
  if (clash) {
    const c = toEntry(clash, customer, now);
    throw new ClockError(`That overlaps another shift (${c.date} ${c.inTime}–${c.outTime ?? "still clocked in"}).`);
  }

  if (existing) {
    const before: ClockTimes = { in: existing.clock_in, out: existing.clock_out };
    const changes = [...(existing.changes ?? []), { at: new Date(now).toISOString(), action: "edited", before, after, ...(note ? { note } : {}) } as ClockChange].slice(-50);
    const { error } = await live().update({ clock_in: after.in, clock_out: after.out, changes }).eq("id", existing.id).eq("site_id", siteId);
    check(error);
  } else {
    const changes: ClockChange[] = [{ at: new Date(now).toISOString(), action: "added", after, ...(note ? { note } : {}) }];
    const { error } = await live().insert({ site_id: siteId, staff_id: input.staffId, clock_in: after.in, clock_out: after.out, changes });
    if (error?.code === "23505") throw new ClockError("This groomer is already clocked in.");
    check(error);
  }
}

/* The owner removes a shift (kept, marked removed, with the reason). */
export async function removeShift(siteId: string, id: string, note: string | undefined, now = Date.now()): Promise<void> {
  if (!UUID.test(id)) return;
  const { data, error } = await live().select("*").eq("id", id).eq("site_id", siteId).is("removed_at", null).maybeSingle();
  check(error);
  const row = data as Row | null;
  if (!row) return;
  const text = String(note ?? "").trim().slice(0, 300);
  const changes = [
    ...(row.changes ?? []),
    { at: new Date(now).toISOString(), action: "removed", before: { in: row.clock_in, out: row.clock_out }, ...(text ? { note: text } : {}) } as ClockChange,
  ].slice(-50);
  const { error: upError } = await live().update({ removed_at: new Date(now).toISOString(), changes }).eq("id", id).eq("site_id", siteId);
  check(upError);
}
