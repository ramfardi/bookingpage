"use client";

import { useState } from "react";
import type { ScheduleConfig, ScheduleDay } from "@/app/lib/customerConfig";
import {
  MAX_STAFF,
  STAFF_COLORS,
  newStaffId,
  type StaffConfig,
  type StaffMember,
} from "@/app/lib/staff";

/*
 * Editor → Team (pet grooming, Pro): the groomers who work with the owner
 * (app/lib/staff.ts). Each has a name, colour, the services they do and
 * their own weekly hours (or the business hours). Removing a groomer
 * hides them: their upcoming appointments count as the owner's.
 *
 * seats: extra groomers the plan lets clients book. Groomers past that
 * are kept but can't be booked until the plan has a seat for them.
 */

const DAYS: { key: ScheduleDay; label: string }[] = [
  { key: "Mon", label: "Mon" },
  { key: "Tue", label: "Tue" },
  { key: "Wed", label: "Wed" },
  { key: "Thu", label: "Thu" },
  { key: "Fri", label: "Fri" },
  { key: "Sat", label: "Sat" },
  { key: "Sun", label: "Sun" },
];

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
};
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const timeLabel = (t: string) => {
  const m = toMin(t);
  const h24 = Math.floor(m / 60) % 24;
  return `${((h24 + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")} ${h24 >= 12 ? "PM" : "AM"}`;
};

export default function TeamSettings({
  staff,
  services,
  schedule,
  businessName,
  seats,
  locked,
  onUpgrade,
  onChange,
}: {
  staff: StaffConfig | undefined;
  services: string[];
  schedule: ScheduleConfig | undefined;
  businessName: string;
  seats: number;
  locked: boolean;
  onUpgrade: () => void;
  onChange: (next: StaffConfig) => void;
}) {
  const team: StaffConfig = staff ?? { members: [] };
  const visible = team.members.filter((m) => !m.hidden);
  const removed = team.members.filter((m) => m.hidden);
  const step = schedule?.intervalMinutes && schedule.intervalMinutes > 0 ? schedule.intervalMinutes : 30;
  const [open, setOpen] = useState<string | null>(null);

  const set = (patch: Partial<StaffConfig>) => onChange({ ...team, ...patch });
  const setMember = (id: string, patch: Partial<StaffMember>) =>
    set({ members: team.members.map((m) => (m.id === id ? { ...m, ...patch } : m)) });

  const add = () => {
    const id = newStaffId();
    set({
      members: [...team.members, { id, name: "", color: STAFF_COLORS[(visible.length + 1) % STAFF_COLORS.length] }],
    });
    setOpen(id);
  };

  if (locked) {
    return (
      <section className="rounded-2xl border bg-white p-4">
        <h3 className="font-medium">
          👥 Team <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">Pro 🔒</span>
        </h3>
        <p className="mt-1 text-sm text-gray-600">
          Add the groomers who work with you. Clients pick a groomer (or anyone available) and each groomer has their own hours and
          calendar.
        </p>
        <button type="button" onClick={onUpgrade} className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
          Upgrade to Pro to add your team
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border bg-white p-4">
        <h3 className="font-medium">👥 Team</h3>
        <p className="mt-1 text-sm text-gray-600">
          Add the groomers who work with you. Each one gets their own hours and calendar, and clients can choose a groomer when they
          book. Working solo? Leave this empty.
        </p>
        <p className="mt-3 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">
          {visible.length} of {seats} groomer seat{seats === 1 ? "" : "s"} used (you&apos;re not counted).
          {visible.length > seats && " Groomers past your seats are saved but can't be booked yet."}
        </p>
      </div>

      {/* ---------- The owner ---------- */}
      <div className="rounded-2xl border bg-white p-4">
        <h4 className="font-medium">You</h4>
        <label className="mt-3 block text-sm font-medium text-gray-700">
          Your name as clients see it
          <input
            type="text"
            value={team.ownerName ?? ""}
            placeholder={businessName || "Your name"}
            maxLength={60}
            onChange={(e) => set({ ownerName: e.target.value })}
            className="mt-1 w-full rounded-xl border p-2.5"
          />
        </label>
        <ServicesPicker services={services} value={team.ownerServices} onChange={(ownerServices) => set({ ownerServices })} />
        <p className="mt-3 text-xs text-gray-500">Your hours are the business hours (Schedule tab).</p>
      </div>

      {/* ---------- Groomers ---------- */}
      {visible.map((m, i) => {
        const bookable = i < seats;
        const expanded = open === m.id;
        return (
          <div key={m.id} className="rounded-2xl border bg-white p-4">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold text-white"
                style={{ backgroundColor: m.color || STAFF_COLORS[(i + 1) % STAFF_COLORS.length] }}
              >
                {m.name.trim().charAt(0).toUpperCase() || "?"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{m.name.trim() || `Groomer ${i + 2}`}</p>
                <p className={`text-xs ${bookable ? "text-gray-500" : "text-amber-700"}`}>
                  {bookable ? (m.services?.length ? `${m.services.length} service${m.services.length === 1 ? "" : "s"}` : "All services") : "Can't be booked: no seat left on your plan"}
                  {" · "}
                  {m.days ? "Own hours" : "Business hours"}
                </p>
              </div>
              <button type="button" onClick={() => setOpen(expanded ? null : m.id)} className="rounded-lg border px-3 py-1.5 text-sm">
                {expanded ? "Done" : "Edit"}
              </button>
            </div>

            {expanded && (
              <div className="mt-4 space-y-4 border-t pt-4">
                <label className="block text-sm font-medium text-gray-700">
                  Name
                  <input
                    type="text"
                    value={m.name}
                    placeholder="e.g. Sam"
                    maxLength={60}
                    onChange={(e) => setMember(m.id, { name: e.target.value })}
                    className="mt-1 w-full rounded-xl border p-2.5"
                  />
                </label>

                <div>
                  <p className="text-sm font-medium text-gray-700">Calendar colour</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {STAFF_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Colour ${c}`}
                        aria-pressed={m.color === c}
                        onClick={() => setMember(m.id, { color: c })}
                        className={`h-7 w-7 rounded-full ${m.color === c ? "ring-2 ring-offset-2 ring-gray-900" : ""}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <ServicesPicker services={services} value={m.services} onChange={(list) => setMember(m.id, { services: list })} />

                <HoursEditor
                  days={m.days}
                  business={schedule}
                  step={step}
                  onChange={(days) => setMember(m.id, { days })}
                />

                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Remove ${m.name.trim() || "this groomer"}? Their upcoming appointments will show as yours.`)) {
                      setMember(m.id, { hidden: true });
                      setOpen(null);
                    }
                  }}
                  className="text-sm font-medium text-red-700"
                >
                  Remove from team
                </button>
              </div>
            )}
          </div>
        );
      })}

      <button
        type="button"
        onClick={add}
        disabled={visible.length >= MAX_STAFF}
        className="w-full rounded-2xl border-2 border-dashed border-gray-300 p-4 text-sm font-semibold text-gray-700 hover:border-indigo-400 disabled:opacity-50"
      >
        + Add a groomer
      </button>

      {visible.length > 0 && (
        <label className="flex items-start gap-3 rounded-2xl border bg-white p-4 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={team.clientsChoose !== false}
            onChange={(e) => set({ clientsChoose: e.target.checked ? undefined : false })}
          />
          <span>
            <span className="font-medium text-gray-900">Clients choose their groomer</span>
            <span className="block text-gray-600">
              Off: clients just pick a time and each request goes to a groomer who&apos;s free (closest one for mobile visits,
              otherwise the least busy that day).
            </span>
          </span>
        </label>
      )}

      {removed.length > 0 && (
        <details className="rounded-2xl border bg-white p-4 text-sm">
          <summary className="cursor-pointer font-medium">Removed groomers ({removed.length})</summary>
          <ul className="mt-3 space-y-2">
            {removed.map((m) => (
              <li key={m.id} className="flex items-center justify-between">
                <span>{m.name.trim() || "Unnamed groomer"}</span>
                <button
                  type="button"
                  disabled={visible.length >= MAX_STAFF}
                  onClick={() => setMember(m.id, { hidden: undefined })}
                  className="rounded-lg border px-3 py-1"
                >
                  Bring back
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

/* Services a groomer does: all (nothing ticked) or a chosen few. */
function ServicesPicker({
  services,
  value,
  onChange,
}: {
  services: string[];
  value: string[] | undefined;
  onChange: (next: string[] | undefined) => void;
}) {
  const all = !value?.length;
  if (!services.length) return null;
  return (
    <fieldset className="mt-3">
      <legend className="text-sm font-medium text-gray-700">Services</legend>
      <label className="mt-1 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={all} onChange={(e) => onChange(e.target.checked ? undefined : [...services])} />
        All services
      </label>
      {!all && (
        <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
          {services.map((s) => (
            <label key={s} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={value!.includes(s)}
                onChange={(e) => {
                  const next = e.target.checked ? [...value!, s] : value!.filter((x) => x !== s);
                  onChange(next.length ? next : undefined);
                }}
              />
              {s}
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}

/* A groomer's weekly hours: the business hours, or a start and end time per day. */
function HoursEditor({
  days,
  business,
  step,
  onChange,
}: {
  days: StaffMember["days"];
  business: ScheduleConfig | undefined;
  step: number;
  onChange: (next: StaffMember["days"]) => void;
}) {
  const own = Boolean(days);
  const times: string[] = [];
  for (let m = 5 * 60; m <= 22 * 60; m += step) times.push(toTime(m));

  // A day's range from its open blocks (first block → end of the last one).
  const range = (blocks: string[] | undefined) =>
    blocks?.length ? { start: blocks[0], end: toTime(Math.max(...blocks.map(toMin)) + step) } : null;
  const blocksFor = (start: string, end: string) => {
    const out: string[] = [];
    for (let m = toMin(start); m < toMin(end); m += step) out.push(toTime(m));
    return out;
  };
  const sorted = (blocks: string[] | undefined) => [...(blocks ?? [])].sort((a, b) => toMin(a) - toMin(b));

  return (
    <fieldset>
      <legend className="text-sm font-medium text-gray-700">Hours</legend>
      <label className="mt-1 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={!own}
          onChange={(e) => {
            if (e.target.checked) return onChange(undefined);
            // Start from the business hours.
            const copy: NonNullable<StaffMember["days"]> = {};
            for (const d of DAYS) copy[d.key] = sorted(business?.days?.[d.key]);
            onChange(copy);
          }}
        />
        Same as the business hours
      </label>

      {own && (
        <div className="mt-2 space-y-2">
          {DAYS.map((d) => {
            const r = range(sorted(days?.[d.key]));
            return (
              <div key={d.key} className="flex flex-wrap items-center gap-2 text-sm">
                <label className="flex w-20 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(r)}
                    onChange={(e) => onChange({ ...days, [d.key]: e.target.checked ? blocksFor("09:00", "17:00") : [] })}
                  />
                  {d.label}
                </label>
                {r ? (
                  <>
                    <select
                      aria-label={`${d.label} start`}
                      value={r.start}
                      onChange={(e) => onChange({ ...days, [d.key]: blocksFor(e.target.value, toMin(e.target.value) < toMin(r.end) ? r.end : toTime(toMin(e.target.value) + step)) })}
                      className="rounded-lg border p-1.5"
                    >
                      {times.map((t) => (
                        <option key={t} value={t}>
                          {timeLabel(t)}
                        </option>
                      ))}
                    </select>
                    <span>to</span>
                    <select
                      aria-label={`${d.label} end`}
                      value={r.end}
                      onChange={(e) => onChange({ ...days, [d.key]: blocksFor(r.start, e.target.value) })}
                      className="rounded-lg border p-1.5"
                    >
                      {times
                        .filter((t) => toMin(t) > toMin(r.start))
                        .map((t) => (
                          <option key={t} value={t}>
                            {timeLabel(t)}
                          </option>
                        ))}
                    </select>
                  </>
                ) : (
                  <span className="text-gray-400">Off</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
