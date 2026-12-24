"use client";

import Link from "next/link";

import { useHostConfig, type HostConfigProps } from "@/app/lib/useHostConfig";
import type { CustomerConfig, ScheduleDay } from "@/app/lib/customerConfig";
import { useSiteBase } from "@/app/lib/useSiteBase";
import { clientLanguage, clockText, pick, weekdayLong } from "@/app/lib/i18n";
import { pages } from "@/app/lib/i18n/text/pages";


/*
 * Weekly schedule: one row per day with the opening hours in words, a
 * timeline bar, and (mobile groomers) the area they work in that day,
 * from the service-area zones in the editor. Today is highlighted.
 */

const DAYS: { key: ScheduleDay; name: string }[] = [
  { key: "Mon", name: "Monday" },
  { key: "Tue", name: "Tuesday" },
  { key: "Wed", name: "Wednesday" },
  { key: "Thu", name: "Thursday" },
  { key: "Fri", name: "Friday" },
  { key: "Sat", name: "Saturday" },
  { key: "Sun", name: "Sunday" },
];

const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
};

/* 540 -> "9:00 AM", 1440 -> "12:00 AM" */
function label(minutes: number, short = false, lang: ReturnType<typeof clientLanguage> = "en") {
  if (lang !== "en") return clockText(minutes, lang);
  const h24 = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const h = ((h24 + 11) % 12) + 1;
  const ampm = h24 >= 12 ? "PM" : "AM";
  if (short) return m ? `${h}:${String(m).padStart(2, "0")}${ampm[0].toLowerCase()}` : `${h}${ampm[0].toLowerCase()}`;
  return `${h}:${String(m).padStart(2, "0")} ${ampm}`;
}

/* Open blocks ("09:00", "09:30", ...) -> merged ranges in minutes. */
function rangesFor(blocks: string[] | undefined, step: number) {
  const starts = [...new Set((blocks ?? []).map(toMinutes))].filter(Number.isFinite).sort((a, b) => a - b);
  const ranges: { start: number; end: number }[] = [];
  for (const s of starts) {
    const last = ranges[ranges.length - 1];
    if (last && last.end === s) last.end = s + step;
    else ranges.push({ start: s, end: s + step });
  }
  return ranges;
}

function todayKey(timeZone?: string): ScheduleDay {
  try {
    const name = new Date().toLocaleDateString("en-US", { weekday: "short", ...(timeZone ? { timeZone } : {}) });
    return (DAYS.find((d) => d.key === name)?.key ?? "Mon") as ScheduleDay;
  } catch {
    return DAYS[(new Date().getDay() + 6) % 7].key;
  }
}

export default function SchedulePage(props: HostConfigProps) {
  // SEO: customer resolved on the server (page.tsx), so the
  // schedule is in the HTML instead of appearing after a fetch.
  const { customer, mode } = useHostConfig(props);
  const base = useSiteBase();

  // Schedule only exists on customer sites.
  if (mode !== "client") return null;

  const c = customer as CustomerConfig;
  const lang = clientLanguage(c);
  const px = pick(pages, lang);
  const step = c.schedule?.intervalMinutes && c.schedule.intervalMinutes > 0 ? c.schedule.intervalMinutes : 30;
  const enabled = Boolean(c.schedule?.enabled);
  const rows = DAYS.map((d, i) => ({ ...d, name: lang === "en" ? d.name : weekdayLong(i, lang), ranges: enabled ? rangesFor(c.schedule?.days?.[d.key], step) : [] }));

  // Mobile groomers: where they are each day (named zones with days).
  const zones = c.mobile?.enabled ? (c.mobile.zones ?? []).filter((z) => z.name?.trim() && z.days?.length) : [];
  const areasFor = (day: ScheduleDay) => zones.filter((z) => z.days.includes(day)).map((z) => z.name.trim());
  const showAreas = zones.length > 0;

  const open = rows.flatMap((r) => r.ranges);
  const hasHours = open.length > 0;
  // Timeline from the earliest opening to the latest closing, on whole hours.
  const first = hasHours ? Math.floor(Math.min(...open.map((r) => r.start)) / 60) * 60 : 8 * 60;
  const last = hasHours ? Math.ceil(Math.max(...open.map((r) => r.end)) / 60) * 60 : 18 * 60;
  const span = Math.max(60, last - first);
  const tickEvery = span > 10 * 60 ? 180 : 120;
  const ticks: number[] = [];
  for (let t = first; t <= last; t += tickEvery) ticks.push(t);
  const pct = (m: number) => `${((m - first) / span) * 100}%`;

  const today = todayKey(c.timeZone?.trim() || undefined);
  const isPet = c.templateId === "pet";
  const bookHref = c.booking?.is_external && c.booking.bookingLink ? c.booking.bookingLink : `${base}${isPet ? "/pricing" : "/booking"}`;

  const nothing = !hasHours && !showAreas;
  const gridCols = showAreas ? "md:grid-cols-[9rem_11rem_1fr]" : "md:grid-cols-[9rem_1fr]";

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-4 pb-20 pt-24">
      <div className="mx-auto max-w-5xl">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl">{px.scheduleTitle}</h1>
          <p className="mt-3 text-gray-600">
            {isPet ? (
              px.whenWeGroom(c.businessName || px.we, showAreas)
            ) : (
              <>
                When {c.businessName || "we"} work
                {showAreas ? ", and where" : ""}
              </>
            )}
          </p>
        </div>

        {nothing ? (
          <div className="rounded-2xl bg-white p-10 text-center shadow">
            <p className="text-gray-500">{px.scheduleSoon}</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
            {/* Column headings (wide screens) */}
            <div className={`hidden border-b border-gray-100 bg-gray-50 px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 md:grid ${gridCols} md:gap-6`}>
              <span>{px.day}</span>
              {showAreas && <span>{px.area}</span>}
              <div className="relative">
                <span>{px.hours}</span>
                {hasHours && (
                  <div className="relative mt-2 h-4">
                    {ticks.map((t) => (
                      <span key={t} className="absolute -translate-x-1/2 text-[11px] font-medium normal-case text-gray-400" style={{ left: pct(t) }}>
                        {label(t, true, lang)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <ul className="divide-y divide-gray-100">
              {rows.map((r) => {
                const isToday = r.key === today;
                const areas = areasFor(r.key);
                const closed = !r.ranges.length;
                return (
                  <li
                    key={r.key}
                    className={`grid grid-cols-1 gap-2 px-6 py-4 md:items-center md:gap-6 ${gridCols} ${isToday ? "bg-indigo-50/70" : ""}`}
                  >
                    {/* Day */}
                    <div className="flex items-center gap-2">
                      <span className={`text-base font-semibold ${closed && !areas.length ? "text-gray-400" : "text-gray-900"}`}>{r.name}</span>
                      {isToday && <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[11px] font-bold text-white">{px.today}</span>}
                    </div>

                    {/* Area (mobile groomers) */}
                    {showAreas && (
                      <div className="flex flex-wrap gap-1.5">
                        {areas.length ? (
                          areas.map((a) => (
                            <span key={a} className="rounded-full bg-teal-50 px-2.5 py-1 text-sm font-medium text-teal-800 ring-1 ring-teal-200">
                              📍 {a}
                            </span>
                          ))
                        ) : (
                          <span className="text-sm text-gray-400">{closed ? "" : px.anywhere}</span>
                        )}
                      </div>
                    )}

                    {/* Hours */}
                    <div>
                      {!enabled ? (
                        <span className="text-sm text-gray-400">{px.onRequest}</span>
                      ) : closed ? (
                        <span className="text-sm font-medium text-gray-400">{px.closed}</span>
                      ) : (
                        <>
                          <p className="text-sm font-semibold text-gray-800">
                            {r.ranges.map((x) => `${label(x.start, false, lang)} – ${label(x.end, false, lang)}`).join(", ")}
                          </p>
                          <div className="relative mt-2 h-3 rounded-full bg-gray-100">
                            {r.ranges.map((x) => (
                              <span
                                key={x.start}
                                className="absolute inset-y-0 rounded-full bg-emerald-500"
                                style={{ left: pct(x.start), width: `calc(${pct(x.end)} - ${pct(x.start)})` }}
                                title={`${label(x.start, false, lang)} – ${label(x.end, false, lang)}`}
                              />
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-gray-50 px-6 py-4 text-sm text-gray-600">
              <div className="flex flex-wrap items-center gap-4">
                {hasHours && (
                  <span className="flex items-center gap-2">
                    <span className="h-3 w-6 rounded-full bg-emerald-500" /> {px.open}
                  </span>
                )}
                {showAreas && <span>{px.whereThatDay}</span>}
              </div>
              <Link href={bookHref} className="rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white shadow hover:bg-indigo-700">
                {isPet ? px.bookNow : "Book appointment"}
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
