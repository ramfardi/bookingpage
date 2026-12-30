import type {
  CustomerConfig,
  ScheduleConfig,
  ScheduleDay,
} from "./customerConfig";
import { splitCombo } from "./serviceCombo";

/*
 * Booking times: service durations and the start times a customer can
 * pick. Pure functions, safe in the browser and on the server.
 * Server-side conflict checks live in bookingConflicts.ts.
 */

export const DEFAULT_DURATION_MINUTES = 60;

/* Start times are offered every hour (9:00, 10:00...). */
export const SLOT_CADENCE_MINUTES = 60;

export const DURATION_OPTIONS = [15, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300, 360, 480];

/* "1 h 30 min" (every language but Arabic), "ساعة و30 دقيقة" in Arabic. */
export function formatDuration(minutes: number, lang?: string): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (lang === "ar") {
    const hours = h === 1 ? "ساعة" : h === 2 ? "ساعتان" : h ? `${h} ساعات` : "";
    const mins = m ? `${m} دقيقة` : "";
    return [hours, mins].filter(Boolean).join(" و");
  }
  if (!h) return `${m} min`;
  if (!m) return `${h} h`;
  return `${h} h ${m} min`;
}

function cleanDuration(value: unknown): number | null {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && n >= 5 && n <= 24 * 60 ? n : null;
}

const sameName = (a?: string | null, b?: string | null) =>
  (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

/*
 * How long a service takes. The owner sets it per service in setup or
 * the editor; anything unknown is 1 hour.
 */
export function getServiceDuration(
  config: Pick<CustomerConfig, "serviceDurations" | "pricing"> | null | undefined,
  service: string | null | undefined
): number {
  if (!config || !service) return DEFAULT_DURATION_MINUTES;

  // Several services booked together: their times add up.
  const parts = splitCombo(config, service);
  if (parts.length > 1) {
    return Math.min(24 * 60, parts.reduce((sum, part) => sum + singleDuration(config, part), 0));
  }
  return singleDuration(config, service);
}

function singleDuration(
  config: Pick<CustomerConfig, "serviceDurations" | "pricing">,
  service: string
): number {
  const map = config.serviceDurations ?? {};
  for (const [name, minutes] of Object.entries(map)) {
    if (sameName(name, service)) {
      const d = cleanDuration(minutes);
      if (d) return d;
    }
  }

  const item = config.pricing?.items?.find((i) => sameName(i.label, service));
  const fromItem = cleanDuration(item?.durationMinutes);
  if (fromItem) return fromItem;

  const row = config.pricing?.rows?.find((r) => sameName(r.name, service));
  const fromRow = cleanDuration(row?.durationMinutes);
  if (fromRow) return fromRow;

  // A custom service the owner typed when booking: "Teeth cleaning (30 min)", "Spa (1 h 30 min)".
  return customDuration(service) ?? DEFAULT_DURATION_MINUTES;
}

/* Minutes written at the end of a custom service name, or null. */
export function customDuration(service: string): number | null {
  const m = /\((?:(\d{1,2})\s*h)?\s*(?:(\d{1,3})\s*min)?\)\s*$/i.exec(service.trim());
  if (!m || (!m[1] && !m[2])) return null;
  return cleanDuration(Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0)) ?? null;
}

/* Builds the name -> minutes map saved on the site. */
export function buildServiceDurations(
  entries: { name?: string | null; durationMinutes?: number | null }[]
): Record<string, number> {
  const map: Record<string, number> = {};
  for (const e of entries) {
    const name = e.name?.trim();
    const d = cleanDuration(e.durationMinutes);
    if (name && d) map[name] = d;
  }
  return map;
}

/* ---------------- weekly schedule ---------------- */

const DAY_KEYS: ScheduleDay[] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* "2026-12-15" -> "Tue" (calendar date, no time zone involved). */
export function weekdayOf(date: string): ScheduleDay | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const [y, m, d] = date.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(day.getTime())) return null;
  return DAY_KEYS[day.getUTCDay()];
}

export const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/* The owner has a weekly schedule with at least one open block. */
export function hasWeeklySchedule(schedule?: ScheduleConfig | null): schedule is ScheduleConfig {
  return Boolean(
    schedule?.enabled &&
      Object.values(schedule.days ?? {}).some((blocks) => blocks && blocks.length > 0)
  );
}

/*
 * Start times on a given weekday where the whole service fits inside
 * the owner's open blocks. Starts are on the hour; each open block is
 * schedule.intervalMinutes long (30 by default).
 */
export function scheduleStartTimes(
  schedule: ScheduleConfig,
  day: ScheduleDay,
  durationMinutes: number
): string[] {
  const block = schedule.intervalMinutes > 0 ? schedule.intervalMinutes : 30;
  const open = new Set((schedule.days?.[day] ?? []).map(toMinutes));
  if (open.size === 0) return [];

  const first = Math.min(...open);
  const last = Math.max(...open);
  const starts: string[] = [];

  for (
    let start = Math.ceil(first / SLOT_CADENCE_MINUTES) * SLOT_CADENCE_MINUTES;
    start <= last;
    start += SLOT_CADENCE_MINUTES
  ) {
    let fits = true;
    for (let t = start; t < start + durationMinutes; t += block) {
      // The block containing minute t must be open.
      const blockStart = Math.floor(t / block) * block;
      if (!open.has(blockStart)) {
        fits = false;
        break;
      }
    }
    if (fits) starts.push(toTime(start));
  }

  return starts;
}

export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && bStart < aEnd;
}
