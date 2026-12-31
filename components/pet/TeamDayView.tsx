"use client";

import { shownEmail } from "@/app/lib/clientIdentity";
import { useOwnerLanguage } from "@/components/OwnerLanguage";
import { ownerHour, ownerText, ownerTime, type OwnerLanguage } from "@/app/lib/i18n/owner";
/*
 * Upcoming → Day view (CalendarView): one column per groomer for one day
 * (a single wide column without a team), each visit placed by its start
 * time and length. Finished visits are faded, no-shows crossed out.
 */

type Visit = {
  eventUID: string;
  time: string; // HH:MM, business-local
  durationMinutes: number;
  service: string;
  clientName: string | null;
  clientEmail: string;
  petName: string | null;
  staffId: string;
  past?: boolean;
  status?: "confirmed" | "done" | "no_show";
};

type Groomer = { id: string; name: string; color: string };

const HOUR_PX = 56;

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
};
/* Same language as the calendar around it (the groomer's). */
let LANG: OwnerLanguage = "en";
const time12 = (t: string) => ownerTime(t, LANG);
const hourLabel = (h: number) => ownerHour(h, LANG);

export default function TeamDayView({
  visits,
  groomers,
  onOpen,
}: {
  visits: Visit[];
  groomers: Groomer[];
  onOpen: (eventUID: string) => void;
}) {
  LANG = useOwnerLanguage();
  const starts = visits.map((v) => toMin(v.time));
  const ends = visits.map((v) => toMin(v.time) + v.durationMinutes);
  const first = Math.min(8, ...starts.map((m) => Math.floor(m / 60)));
  const last = Math.max(18, ...ends.map((m) => Math.ceil(m / 60)));
  const hours = Array.from({ length: Math.max(1, last - first) }, (_, i) => first + i);
  const height = hours.length * HOUR_PX;

  return (
    <div className="overflow-x-auto rounded-2xl border bg-white">
      <div className="flex">
        {/* Hours */}
        <div className="w-14 shrink-0 border-r">
          <div className="h-10 border-b" />
          <div className="relative" style={{ height }}>
            {hours.map((h, i) => (
              <span key={h} className="absolute right-2 -translate-y-2 text-[11px] text-gray-400" style={{ top: i * HOUR_PX }}>
                {hourLabel(h)}
              </span>
            ))}
          </div>
        </div>

        {groomers.map((g) => {
          const mine = visits.filter((v) => v.staffId === g.id);
          return (
            <div key={g.id} className="min-w-[11rem] flex-1 border-r last:border-r-0">
              <div className="flex h-10 items-center gap-2 border-b px-2">
                <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: g.color }} />
                <span className="truncate text-sm font-semibold">{g.name}</span>
                <span className="ml-auto text-xs text-gray-400">{mine.length}</span>
              </div>
              <div className="relative" style={{ height }}>
                {hours.map((h, i) => (
                  <div key={h} className="absolute inset-x-0 border-t border-gray-100" style={{ top: i * HOUR_PX }} />
                ))}
                {mine.map((v) => {
                  const top = ((toMin(v.time) - first * 60) / 60) * HOUR_PX;
                  const h = Math.max(22, (v.durationMinutes / 60) * HOUR_PX - 2);
                  return (
                    <button
                      key={v.eventUID}
                      type="button"
                      onClick={() => onOpen(v.eventUID)}
                      className={`absolute inset-x-1 overflow-hidden rounded-lg px-2 py-1 text-left text-xs text-white shadow-sm hover:opacity-90 ${
                        v.status === "no_show" ? "opacity-50 line-through" : v.past || v.status === "done" ? "opacity-60" : ""
                      }`}
                      style={{ top, height: h, backgroundColor: g.color }}
                    >
                      <span className="block font-semibold">
                        {time12(v.time)} {v.petName || v.clientName || shownEmail(v.clientEmail) || ownerText(LANG, "Client")}
                      </span>
                      <span className="block truncate opacity-90">{v.service}</span>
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
