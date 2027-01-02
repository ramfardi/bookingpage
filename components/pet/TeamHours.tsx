"use client";
import { rich, useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerLocale, ownerText, ownerTime, type OwnerLanguage } from "@/app/lib/i18n/owner";

import { useCallback, useState } from "react";

import OwnerVerify from "./OwnerVerify";
import type { StaffMember } from "@/app/lib/staff";
import type { ClockChange, TimeEntry } from "@/app/lib/timeClock";

/*
 * Team tab → Hours (app/lib/timeClock.ts): the shifts groomers clocked on
 * their "My day" page. The owner fixes forgotten clock-outs, adds missed
 * shifts and removes wrong ones. Every fix stays on the shift's history.
 * Needs the owner session (emailed code), like Earnings.
 */

/* The groomer's language for the helpers below (set by TeamHours on each render). */
let LANG: OwnerLanguage = "en";
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function monday(offsetWeeks = 0) {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offsetWeeks * 7);
  return d;
}
const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const time12 = (t: string | null) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? ownerTime(t, LANG) : t;
};
const dayLabel = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString(ownerLocale(LANG), { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const hm = (minutes: number) => `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;
const when = (isoTime: string) => new Date(isoTime).toLocaleString(ownerLocale(LANG), { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const span = (t?: { in: string; out: string | null }) => (t ? `${when(t.in)} – ${t.out ? when(t.out) : ownerText(LANG, "still clocked in")}` : "");

type Form = { id?: string; staffId: string; date: string; inTime: string; outDate: string; outTime: string; note: string };

/* manual: clock in/out is off (TIME_CLOCK), so the owner enters hourly groomers' hours here. */
export default function TeamHours({ siteId, editToken, members, manual = false }: { siteId: string; editToken: string; members: StaffMember[]; manual?: boolean }) {
  const t = useT();
  const lang = useOwnerLanguage();
  LANG = lang;
  const [from, setFrom] = useState(iso(monday()));
  const [to, setTo] = useState(iso(new Date()));
  const [shifts, setShifts] = useState<TimeEntry[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<string | null>(null);

  const headers = { "x-edit-token": editToken, "Content-Type": "application/json" };
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name.trim() || ownerText(LANG, "Groomer");

  const load = useCallback(
    async (range?: { from: string; to: string }) => {
      const r = range ?? { from, to };
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/time-clock?from=${r.from}&to=${r.to}`, {
          headers: { "x-edit-token": editToken },
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);
        if (json?.code === "OWNER_VERIFICATION_REQUIRED") return setNeedsVerify(true);
        if (!res.ok) throw new Error(json?.error || t("Couldn't load hours."));
        setNeedsVerify(false);
        setShifts(json.shifts as TimeEntry[]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't load hours.");
      } finally {
        setLoading(false);
      }
    },
    [siteId, editToken, from, to]
  );

  const preset = (a: Date, b: Date) => {
    const r = { from: iso(a), to: iso(b) };
    setFrom(r.from);
    setTo(r.to);
    load(r);
  };

  async function post(body: unknown) {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/time-clock`, { method: "POST", headers, body: JSON.stringify(body) });
      const json = await res.json().catch(() => null);
      if (json?.code === "OWNER_VERIFICATION_REQUIRED") {
        setNeedsVerify(true);
        return false;
      }
      if (!res.ok) throw new Error(json?.error || "Couldn't save.");
      await load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function save() {
    if (!form) return;
    const ok = await post({
      action: "save",
      shift: { ...form, outDate: form.outTime ? form.outDate || form.date : "", outTime: form.outTime },
    });
    if (ok) setForm(null);
  }

  async function remove(s: TimeEntry) {
    const note = window.prompt(t("Remove {name}'s shift on {date}? Add a reason (optional):", { name: nameOf(s.staffId), date: dayLabel(s.date) }), "");
    if (note === null) return;
    await post({ action: "remove", id: s.id, note });
  }

  const fix = (s: TimeEntry) =>
    setForm({
      id: s.id,
      staffId: s.staffId,
      date: s.date,
      inTime: s.inTime,
      outDate: s.outDate ?? s.date,
      outTime: s.outTime ?? "",
      note: "",
    });

  const active = members.filter((m) => !m.hidden);
  const flagged = (shifts ?? []).filter((s) => s.needsFix);
  const inRange = (shifts ?? []).filter((s) => s.date >= from && s.date <= to);
  const people = [...new Set([...active.map((m) => m.id), ...inRange.map((s) => s.staffId)])];

  return (
    <section className="rounded-2xl border bg-white p-4">
      <h4 className="font-medium">{manual ? t("⏱ Hours worked") : t("⏱ Hours (clock in / out)")}</h4>
      <p className="mt-1 text-sm text-gray-600">
        {manual
          ? t("For groomers paid by the hour: add the hours they worked, and their hourly pay shows in Earnings and the payroll CSV. Every change you make is kept.")
          : t("Groomers clock in and out on their “My day” page. Nobody is clocked out automatically: forgotten clock-outs are flagged here for you to fix. Every change you make is kept on the shift.")}
      </p>

      {needsVerify ? (
        <div className="mt-3">
          <OwnerVerify siteId={siteId} onVerified={() => load()} />
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-end gap-2 text-sm">
            <label className="flex flex-col">
              {t("From")}
              <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border p-1.5" />
            </label>
            <label className="flex flex-col">
              {t("To")}
              <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="rounded-lg border p-1.5" />
            </label>
            <button type="button" onClick={() => preset(monday(), new Date())} className="rounded-lg border px-2.5 py-1.5">
              {t("This week")}
            </button>
            <button type="button" onClick={() => preset(monday(-1), addDays(monday(), -1))} className="rounded-lg border px-2.5 py-1.5">
              {t("Last week")}
            </button>
            <button
              type="button"
              onClick={() => load()}
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white disabled:opacity-60"
            >
              {loading ? t("Loading…") : t("Show")}
            </button>
            {shifts && active.length > 0 && (
              <button
                type="button"
                onClick={() => setForm({ staffId: active[0].id, date: iso(new Date()), inTime: "09:00", outDate: iso(new Date()), outTime: "17:00", note: "" })}
                className="rounded-lg border px-3 py-1.5 font-semibold"
              >
                {manual ? t("+ Add hours") : t("+ Add a shift")}
              </button>
            )}
          </div>

          {error && <p className="mt-2 text-sm text-red-700">{t(error)}</p>}

          {flagged.length > 0 && (
            <div className="mt-3 space-y-2">
              {flagged.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                  <span>
                    ⚠️ {rich(t("**{name}** is still clocked in since {date}, {time}. Forgot to clock out?", { name: nameOf(s.staffId), date: dayLabel(s.date), time: time12(s.inTime) }))}
                  </span>
                  <button type="button" onClick={() => fix(s)} className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white">
                    {t("Fix")}
                  </button>
                </div>
              ))}
            </div>
          )}

          {form && (
            <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm">
              <p className="font-semibold">{form.id ? t("Fix {name}'s shift", { name: nameOf(form.staffId) }) : manual ? t("Add hours") : t("Add a shift")}</p>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                {!form.id && (
                  <label className="flex flex-col">
                    {t("Groomer")}
                    <select value={form.staffId} onChange={(e) => setForm({ ...form, staffId: e.target.value })} className="rounded-lg border p-1.5">
                      {active.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name.trim() || t("Groomer")}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="flex flex-col">
                  {manual ? t("Date") : t("Clock-in date")}
                  <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="rounded-lg border p-1.5" />
                </label>
                <label className="flex flex-col">
                  {manual ? t("Start") : t("Clock in")}
                  <input type="time" value={form.inTime} onChange={(e) => setForm({ ...form, inTime: e.target.value })} className="rounded-lg border p-1.5" />
                </label>
                <label className="flex flex-col">
                  {manual ? t("End date") : t("Clock-out date")}
                  <input type="date" value={form.outDate} onChange={(e) => setForm({ ...form, outDate: e.target.value })} className="rounded-lg border p-1.5" />
                </label>
                <label className="flex flex-col">
                  {manual ? t("End") : t("Clock out")}
                  <input type="time" value={form.outTime} onChange={(e) => setForm({ ...form, outTime: e.target.value })} className="rounded-lg border p-1.5" />
                </label>
              </div>
              <label className="mt-2 flex flex-col">
                {t("Note (optional, kept with the change)")}
                <input
                  type="text"
                  maxLength={300}
                  value={form.note}
                  placeholder={manual ? t("e.g. Covered Saturday") : t("e.g. Forgot to clock out, left at 5:30")}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  className="rounded-lg border p-1.5"
                />
              </label>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={save} disabled={saving} className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white disabled:opacity-60">
                  {saving ? t("Saving…") : t("Save")}
                </button>
                <button type="button" onClick={() => setForm(null)} className="rounded-lg border bg-white px-3 py-1.5">
                  {t("Cancel")}
                </button>
              </div>
            </div>
          )}

          {shifts && (
            <div className="mt-4 space-y-4">
              {people.map((id) => {
                const list = inRange.filter((s) => s.staffId === id);
                const total = list.filter((s) => !s.open).reduce((sum, s) => sum + s.minutes, 0);
                return (
                  <div key={id}>
                    <p className="flex justify-between text-sm font-semibold text-gray-900">
                      <span>{nameOf(id)}</span>
                      <span>{hm(total)}</span>
                    </p>
                    {list.length === 0 ? (
                      <p className="text-xs text-gray-500">{t("No shifts.")}</p>
                    ) : (
                      <ul className="mt-1 divide-y rounded-xl border text-sm">
                        {list.map((s) => (
                          <li key={s.id} className="p-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span>
                                {dayLabel(s.date)} · {time12(s.inTime)} –{" "}
                                {s.open ? (
                                  <span className={s.needsFix ? "font-semibold text-amber-700" : "text-emerald-700"}>{t("still clocked in")}</span>
                                ) : (
                                  <>
                                    {s.outDate !== s.date && s.outDate ? `${dayLabel(s.outDate)}, ` : ""}
                                    {time12(s.outTime)}
                                  </>
                                )}
                                <span className="text-gray-500"> · {hm(s.minutes)}</span>
                                {s.changes.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setHistory(history === s.id ? null : s.id)}
                                    className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700"
                                  >
                                    {s.changes.some((c) => c.action === "added") ? t("added by you") : t("fixed by you")} {history === s.id ? "▲" : "▼"}
                                  </button>
                                )}
                              </span>
                              <span className="flex gap-3 text-xs font-semibold">
                                <button type="button" onClick={() => fix(s)} className="text-indigo-700 underline">
                                  {t("Fix")}
                                </button>
                                <button type="button" onClick={() => remove(s)} className="text-red-700 underline">
                                  {t("Remove")}
                                </button>
                              </span>
                            </div>
                            {history === s.id && <History changes={s.changes} />}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
              <p className="text-xs text-gray-500">
                {t("Totals count finished shifts. Times are your business's time zone. Hourly pay (set per groomer) shows in Earnings & payroll and the CSV.")}
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function History({ changes }: { changes: ClockChange[] }) {
  const t = useT();
  return (
    <ul className="mt-2 space-y-1 rounded-lg bg-gray-50 p-2 text-xs text-gray-700">
      {changes.map((c, i) => (
        <li key={i}>
          <strong>{when(c.at)}</strong>:{" "}
          {c.action === "added" ? t("added {span}", { span: span(c.after) }) : c.action === "removed" ? t("removed (was {span})", { span: span(c.before) }) : t("changed {from} → {to}", { from: span(c.before), to: span(c.after) })}
          {c.note ? ` · “${c.note}”` : ""}
        </li>
      ))}
    </ul>
  );
}
