"use client";
import { useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerHour, ownerLocale, ownerText, ownerTime, type OwnerLanguage } from "@/app/lib/i18n/owner";

import { useCallback, useEffect, useMemo, useState } from "react";

import TeamDayView from "./TeamDayView";
import { shownEmail } from "@/app/lib/clientIdentity";
import { PET_TYPE_ICON } from "@/app/lib/petType";
import type { CalendarRange, CalendarVisit, UpcomingGroomer } from "@/app/lib/upcoming";

/*
 * Upcoming → Day / Week / Month (app/lib/upcoming.ts getCalendar): the
 * built-in calendar, for solo groomers and teams. Each visit in its
 * groomer's colour; past visits too (done, no-show). Weeks start on
 * Monday. Data: /api/site/{siteId}/upcoming?from=&to= (owner-verified).
 */

export type CalendarMode = "day" | "week" | "month";

const HOUR_PX = 48;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/* The groomer's language for the date and time helpers below (set by the component on each render). */
let LANG: OwnerLanguage = "en";


/* Plain dates (YYYY-MM-DD) as UTC noon, so no time zone can shift the day. */
const parse = (d: string) => new Date(`${d}T12:00:00Z`);
const fmt = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: string, n: number) => {
  const x = parse(d);
  x.setUTCDate(x.getUTCDate() + n);
  return fmt(x);
};
const mondayOf = (d: string) => addDays(d, -((parse(d).getUTCDay() + 6) % 7));
const monthStart = (d: string) => `${d.slice(0, 8)}01`;
const addMonths = (d: string, n: number) => {
  const x = parse(monthStart(d));
  x.setUTCMonth(x.getUTCMonth() + n);
  return fmt(x);
};
const lastOfMonth = (d: string) => addDays(addMonths(d, 1), -1);
const label = (d: string, opts: Intl.DateTimeFormatOptions) => parse(d).toLocaleDateString(ownerLocale(LANG), { ...opts, timeZone: "UTC" });
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const time12 = (t: string) => ownerTime(t, LANG);
/* "1:30p": month cells are narrow. */
const short12 = (t: string) => ownerTime(t, LANG, true);
const hourLabel = (h: number) => ownerHour(h, LANG);
const who = (v: CalendarVisit) => v.petName || v.clientName || shownEmail(v.clientEmail) || ownerText(LANG, "Client");

function rangeFor(mode: CalendarMode, anchor: string) {
  if (mode === "day") return { from: anchor, to: anchor };
  if (mode === "week") {
    const from = mondayOf(anchor);
    return { from, to: addDays(from, 6) };
  }
  const from = mondayOf(monthStart(anchor));
  const end = lastOfMonth(anchor);
  return { from, to: addDays(mondayOf(end), 6) };
}

/* Side-by-side lanes for visits that overlap on the same day (week view). */
function lanes(visits: CalendarVisit[]) {
  const sorted = [...visits].sort((a, b) => a.time.localeCompare(b.time));
  const out = new Map<string, { lane: number; of: number }>();
  let cluster: CalendarVisit[] = [];
  let clusterEnd = -1;
  const laneEnds: number[] = [];
  const flush = () => {
    const of = Math.max(1, ...cluster.map((v) => (out.get(v.eventUID)?.lane ?? 0) + 1));
    for (const v of cluster) out.set(v.eventUID, { lane: out.get(v.eventUID)!.lane, of });
    cluster = [];
    laneEnds.length = 0;
  };
  for (const v of sorted) {
    const s = toMin(v.time);
    const e = s + v.durationMinutes;
    if (cluster.length && s >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= s);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = e;
    out.set(v.eventUID, { lane, of: 1 });
    cluster.push(v);
    clusterEnd = Math.max(clusterEnd, e);
  }
  if (cluster.length) flush();
  return out;
}

export default function CalendarView({
  siteId,
  editToken,
  mode,
  today,
  only,
  reloadKey,
  onPickDay,
  onOpenInList,
  onOpenClient,
}: {
  siteId: string;
  editToken: string;
  mode: CalendarMode;
  today: string; // business-local
  only: string | null; // one groomer, or everyone
  reloadKey: number; // bump to reload (Refresh)
  onPickDay: (date: string) => void; // month view: a day was tapped (go to its day view)
  onOpenInList: (eventUID: string) => void; // an upcoming visit: show its card
  onOpenClient?: (email: string) => void;
}) {
  const t = useT();
  LANG = useOwnerLanguage();
  const [anchor, setAnchor] = useState(today);
  const [cache, setCache] = useState<Record<string, CalendarRange>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<CalendarVisit | null>(null);

  const { from, to } = rangeFor(mode, anchor);
  const key = `${from}|${to}`;
  const data = cache[key] ?? null;

  const load = useCallback(
    async (force = false) => {
      if (!force && cache[key]) return;
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/upcoming?from=${from}&to=${to}`, {
          headers: { "x-edit-token": editToken },
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error || "Couldn't load your calendar.");
        setCache((c) => ({ ...c, [key]: json as CalendarRange }));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't load your calendar.");
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [siteId, editToken, from, to, key]
  );

  useEffect(() => {
    load();
  }, [load]);

  // Refresh: forget everything loaded, reload what's on screen.
  useEffect(() => {
    if (!reloadKey) return;
    setCache({});
    setSelected(null);
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  const groomers: UpcomingGroomer[] = data?.groomers ?? [];
  const team = groomers.length > 1;
  const colorOf = useMemo(() => {
    const m = new Map(groomers.map((g) => [g.id, g.color]));
    return (id: string) => m.get(id) ?? "#0f766e";
  }, [groomers]);
  const nameOf = (id: string) => groomers.find((g) => g.id === id)?.name ?? "";
  const visits = (data?.visits ?? []).filter((v) => !only || v.staffId === only);

  const step = (n: number) => {
    setSelected(null);
    setAnchor((a) => (mode === "day" ? addDays(a, n) : mode === "week" ? addDays(a, 7 * n) : addMonths(a, n)));
  };

  const title =
    mode === "day"
      ? label(anchor, { weekday: "long", month: "long", day: "numeric", year: "numeric" })
      : mode === "week"
        ? `${label(from, { month: "short", day: "numeric" })} – ${label(to, { month: "short", day: "numeric", year: "numeric" })}`
        : label(anchor, { month: "long", year: "numeric" });

  const open = (v: CalendarVisit) => setSelected((s) => (s?.eventUID === v.eventUID ? null : v));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex overflow-hidden rounded-lg border bg-white text-sm">
          <button type="button" onClick={() => step(-1)} aria-label={t("Previous")} className="px-3 py-1.5 hover:bg-gray-50">
            ‹
          </button>
          <button
            type="button"
            onClick={() => {
              setSelected(null);
              setAnchor(today);
            }}
            className="border-x px-3 py-1.5 font-medium hover:bg-gray-50"
          >
            {t("Today")}
          </button>
          <button type="button" onClick={() => step(1)} aria-label={t("Next")} className="px-3 py-1.5 hover:bg-gray-50">
            ›
          </button>
        </div>
        <h3 className="text-base font-semibold text-gray-900">{title}</h3>
        {loading && <span className="text-xs text-gray-500">{t("Loading…")}</span>}
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{t(error)}</p>}

      {mode === "day" && (
        <TeamDayView
          visits={visits.filter((v) => v.date === anchor)}
          groomers={only ? groomers.filter((g) => g.id === only) : groomers}
          onOpen={(uid) => {
            const v = visits.find((x) => x.eventUID === uid);
            if (v) open(v);
          }}
        />
      )}

      {mode === "week" && <Week from={from} today={today} visits={visits} colorOf={colorOf} onOpen={open} selected={selected?.eventUID} />}

      {mode === "month" && (
        <Month
          from={from}
          to={to}
          month={anchor.slice(0, 7)}
          today={today}
          visits={visits}
          colorOf={colorOf}
          onDay={(d) => {
            setSelected(null);
            setAnchor(d);
            onPickDay(d);
          }}
        />
      )}

      {team && (
        <div className="flex flex-wrap gap-3 text-xs text-gray-600">
          {groomers.map((g) => (
            <span key={g.id} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: g.color }} />
              {g.name}
            </span>
          ))}
          <span className="text-gray-400">{t("· Faded: finished · Crossed out: no-show")}</span>
        </div>
      )}

      {selected && (
        <div className="rounded-2xl border bg-white p-4 text-sm shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-gray-900">
                {PET_TYPE_ICON[selected.petType]} {who(selected)} · {selected.service}
              </p>
              <p className="text-gray-600">
                {label(selected.date, { weekday: "long", month: "long", day: "numeric" })}, {time12(selected.time)} – {time12(selected.endTime)}
              </p>
              {selected.clientName && selected.petName && <p className="text-gray-600">{t("Owner:")} {selected.clientName}</p>}
              {team && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-gray-700">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colorOf(selected.staffId) }} />
                  {nameOf(selected.staffId)}
                </p>
              )}
              <p className="mt-1 text-xs font-medium text-gray-500">
                {t(selected.status === "no_show" ? "No-show" : selected.status === "done" ? "Done" : selected.past ? "Finished" : "Confirmed")}
              </p>
            </div>
            <button type="button" onClick={() => setSelected(null)} aria-label={t("Close")} className="text-gray-400 hover:text-gray-700">
              ✕
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {!selected.past && selected.status === "confirmed" && (
              <button type="button" onClick={() => onOpenInList(selected.eventUID)} className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white">
                {t("Open appointment")}
              </button>
            )}
            {onOpenClient && selected.clientEmail && (
              <button type="button" onClick={() => onOpenClient(selected.clientEmail)} className="rounded-lg border px-3 py-1.5 font-semibold">
                {t("Client profile")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const visitClass = (v: CalendarVisit) =>
  v.status === "no_show" ? "opacity-50 line-through" : v.past || v.status === "done" ? "opacity-60" : "";

function Week({
  from,
  today,
  visits,
  colorOf,
  onOpen,
  selected,
}: {
  from: string;
  today: string;
  visits: CalendarVisit[];
  colorOf: (id: string) => string;
  onOpen: (v: CalendarVisit) => void;
  selected?: string;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const first = Math.min(8, ...visits.map((v) => Math.floor(toMin(v.time) / 60)));
  const last = Math.max(18, ...visits.map((v) => Math.min(24, Math.ceil((toMin(v.time) + v.durationMinutes) / 60))));
  const hours = Array.from({ length: Math.max(1, last - first) }, (_, i) => first + i);
  const height = hours.length * HOUR_PX;

  return (
    <div className="overflow-x-auto rounded-2xl border bg-white">
      <div className="flex min-w-[720px]">
        <div className="w-12 shrink-0 border-r">
          <div className="h-12 border-b" />
          <div className="relative" style={{ height }}>
            {hours.map((h, i) => (
              <span key={h} className="absolute right-1.5 -translate-y-2 text-[10px] text-gray-400" style={{ top: i * HOUR_PX }}>
                {hourLabel(h)}
              </span>
            ))}
          </div>
        </div>
        {days.map((d) => {
          const mine = visits.filter((v) => v.date === d);
          const lane = lanes(mine);
          const isToday = d === today;
          return (
            <div key={d} className="min-w-0 flex-1 border-r last:border-r-0">
              <div className={`flex h-12 flex-col items-center justify-center border-b text-xs ${isToday ? "bg-teal-50" : ""}`}>
                <span className="text-gray-500">{label(d, { weekday: "short" })}</span>
                <span className={`font-semibold ${isToday ? "rounded-full bg-teal-700 px-1.5 text-white" : "text-gray-900"}`}>
                  {Number(d.slice(8))}
                </span>
              </div>
              <div className={`relative ${isToday ? "bg-teal-50/40" : ""}`} style={{ height }}>
                {hours.map((h, i) => (
                  <div key={h} className="absolute inset-x-0 border-t border-gray-100" style={{ top: i * HOUR_PX }} />
                ))}
                {mine.map((v) => {
                  const l = lane.get(v.eventUID) ?? { lane: 0, of: 1 };
                  const top = ((toMin(v.time) - first * 60) / 60) * HOUR_PX;
                  const h = Math.max(18, (v.durationMinutes / 60) * HOUR_PX - 2);
                  return (
                    <button
                      key={v.eventUID}
                      type="button"
                      onClick={() => onOpen(v)}
                      title={`${time12(v.time)} ${who(v)} · ${v.service}`}
                      className={`absolute overflow-hidden rounded-md px-1 py-0.5 text-left text-[11px] leading-tight text-white shadow-sm hover:opacity-90 ${visitClass(v)} ${
                        selected === v.eventUID ? "ring-2 ring-slate-900 ring-offset-1" : ""
                      }`}
                      style={{
                        top,
                        height: h,
                        left: `calc(${(l.lane / l.of) * 100}% + 2px)`,
                        width: `calc(${100 / l.of}% - 4px)`,
                        backgroundColor: colorOf(v.staffId),
                      }}
                    >
                      <span className="block truncate font-semibold">{who(v)}</span>
                      <span className="block truncate opacity-90">{time12(v.time)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Month({
  from,
  to,
  month,
  today,
  visits,
  colorOf,
  onDay,
}: {
  from: string;
  to: string;
  month: string; // YYYY-MM
  today: string;
  visits: CalendarVisit[];
  colorOf: (id: string) => string;
  onDay: (date: string) => void;
}) {
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  const SHOW = 3;

  return (
    <div className="overflow-hidden rounded-2xl border bg-white">
      <div className="grid grid-cols-7 border-b bg-gray-50 text-center text-xs font-medium text-gray-500">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1.5">
            {ownerText(LANG, w)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((d) => {
          const mine = visits.filter((v) => v.date === d).sort((a, b) => a.time.localeCompare(b.time));
          const inMonth = d.startsWith(month);
          const isToday = d === today;
          return (
            <button
              key={d}
              type="button"
              onClick={() => onDay(d)}
              className={`min-h-[88px] border-b border-r p-1 text-left align-top hover:bg-gray-50 [&:nth-child(7n)]:border-r-0 ${inMonth ? "" : "bg-gray-50/70 text-gray-400"}`}
              aria-label={`${label(d, { weekday: "long", month: "long", day: "numeric" })}: ${ownerText(LANG, mine.length === 1 ? "1 visit" : "{n} visits", { n: mine.length })}`}
            >
              <span
                className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-semibold ${
                  isToday ? "bg-teal-700 text-white" : ""
                }`}
              >
                {Number(d.slice(8))}
              </span>
              <span className="mt-0.5 block space-y-0.5">
                {mine.slice(0, SHOW).map((v) => (
                  <span key={v.eventUID} className={`flex items-center gap-1 truncate text-[11px] leading-tight ${visitClass(v)}`}>
                    <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: colorOf(v.staffId) }} />
                    <span className="truncate">
                      <span className="text-gray-500">{short12(v.time)}</span> {who(v)}
                    </span>
                  </span>
                ))}
                {mine.length > SHOW && <span className="block text-[11px] font-medium text-teal-700">+{mine.length - SHOW} {ownerText(LANG, "more")}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
