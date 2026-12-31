"use client";
import { rich, useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerLocale, ownerText, ownerTime, type OwnerLanguage } from "@/app/lib/i18n/owner";

import { useCallback, useEffect, useState } from "react";

import { MAX_SHIFT_MINUTES, MIN_DAYS_AHEAD, savingTier, type OptResult } from "@/app/lib/routeOptimize";
import { toUnit } from "@/app/lib/routePlan";

/*
 * "Optimize my route" (Route map, Pro). Finds a shorter driving order for
 * one day and new times for it. The groomer reviews everything first:
 * the saving (colour coded), who would move and by how much, and can
 * keep any client's time. Only "Send" emails the clients, who accept or
 * keep their time with one tap; accepted times move the appointment
 * everywhere (calendar, reminders, texts, invoice).
 * Data: /api/site/{siteId}/route-optimize.
 */

type ProposalStatus = "pending" | "accepted" | "applied" | "declined" | "expired" | "failed" | "cancelled";

type StopInfo = {
  eventUID: string;
  time: string;
  endTime: string;
  clientName: string | null;
  petName: string | null;
  service: string;
  onMap: boolean;
  canMove: boolean;
  why: string | null;
};

type PlanStatus = {
  id: string;
  date: string;
  status: "active" | "cancelled" | "done";
  kmBefore: number | null;
  kmAfter: number | null;
  createdAt: string;
  proposals: {
    id: string;
    eventUID: string;
    clientName: string | null;
    petName: string | null;
    service: string | null;
    oldTime: string;
    newTime: string;
    status: ProposalStatus;
    expiresAt: string;
  }[];
};

type Preview = {
  date: string;
  today: string;
  firstAllowed: string;
  allowed: boolean;
  unit: "km" | "mi";
  hasBase: boolean;
  stops: StopInfo[];
  result: OptResult | null;
  plan: PlanStatus | null;
};

const HELP_KEY = "sbm_route_opt_help_seen";

/* "14:00" -> "2:00 PM" */
/* The groomer's language for the helpers below (set by RouteOptimizer on each render). */
let LANG: OwnerLanguage = "en";
function t12(time: string) {
  const [h, m] = time.split(":").map(Number);
  if (!Number.isFinite(h)) return time;
  return ownerTime(time, LANG);
}
const toHHMM = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

function shiftText(minutes: number) {
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const len = [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
  return ownerText(LANG, minutes > 0 ? "{time} later" : "{time} earlier", { time: len });
}

function niceDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString(ownerLocale(LANG), { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

const who = (s: { petName: string | null; clientName: string | null; service?: string | null }) =>
  [s.petName, s.clientName].filter(Boolean).join(" · ") || s.service || ownerText(LANG, "Client");

const TIER = {
  great: { box: "border-emerald-300 bg-emerald-50", text: "text-emerald-800", badge: "bg-emerald-600 text-white", label: "Worth it", bar: "bg-emerald-500" },
  good: { box: "border-amber-300 bg-amber-50", text: "text-amber-900", badge: "bg-amber-500 text-white", label: "Small saving", bar: "bg-amber-500" },
  small: { box: "border-gray-300 bg-gray-50", text: "text-gray-700", badge: "bg-gray-500 text-white", label: "Probably not worth asking", bar: "bg-gray-400" },
} as const;

const STATUS: Record<ProposalStatus, { label: string; cls: string }> = {
  pending: { label: "Waiting for answer", cls: "bg-gray-100 text-gray-700" },
  accepted: { label: "Said yes · confirming", cls: "bg-sky-100 text-sky-800" },
  applied: { label: "Moved ✓", cls: "bg-emerald-100 text-emerald-800" },
  declined: { label: "Kept their time", cls: "bg-amber-100 text-amber-800" },
  expired: { label: "No answer · kept time", cls: "bg-gray-100 text-gray-600" },
  failed: { label: "Couldn't move · kept time", cls: "bg-rose-100 text-rose-800" },
  cancelled: { label: "Cancelled", cls: "bg-gray-100 text-gray-500" },
};

export default function RouteOptimizer({
  siteId,
  editToken,
  date,
  onDateChange,
  onClose,
  onPreviewOrder,
  onChanged,
  staffId = null,
  staffName = null,
}: {
  siteId: string;
  editToken: string;
  staffId?: string | null; // team: optimize this groomer's route (app/lib/staff.ts)
  staffName?: string | null;
  date: string;
  onDateChange: (date: string) => void;
  onClose: () => void;
  onPreviewOrder: (order: string[] | null) => void; // draws the new route on the map
  onChanged: () => void; // reload the day (times may have changed)
}) {
  const t = useT();
  const lang = useOwnerLanguage();
  LANG = lang;
  const [data, setData] = useState<Preview | null>(null);
  const [keep, setKeep] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"review" | "confirm" | "status">("review");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    try {
      setHelpOpen(!localStorage.getItem(HELP_KEY));
    } catch {
      setHelpOpen(true);
    }
  }, []);

  const closeHelp = () => {
    setHelpOpen(false);
    try {
      localStorage.setItem(HELP_KEY, "1");
    } catch {
      // storage blocked
    }
  };

  const load = useCallback(
    async (keepIds: string[], keepMode = false) => {
      setLoading(true);
      setError("");
      try {
        const q = new URLSearchParams({ date });
        if (staffId) q.set("staff", staffId);
        if (keepIds.length) q.set("keep", keepIds.join(","));
        const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/route-optimize?${q}`, {
          headers: { "x-edit-token": editToken },
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error || t("Couldn't work out a route for this day."));
        const preview = json as Preview;
        setData(preview);
        if (!keepMode) {
          const open = preview.plan && preview.plan.proposals.length > 0;
          setMode(open ? "status" : "review");
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't work out a route for this day.");
      } finally {
        setLoading(false);
      }
    },
    [siteId, editToken, date, staffId]
  );

  useEffect(() => {
    setKeep([]);
    setNotice("");
    load([]);
  }, [load]);

  // The new route on the map while reviewing.
  const result = data?.result ?? null;
  const showsLine = mode !== "status" && Boolean(result?.changes.length);
  useEffect(() => {
    onPreviewOrder(showsLine && result ? result.order : null);
  }, [showsLine, result, onPreviewOrder]);
  useEffect(() => () => onPreviewOrder(null), [onPreviewOrder]);

  function toggleKeep(id: string) {
    const next = keep.includes(id) ? keep.filter((k) => k !== id) : [...keep, id];
    setKeep(next);
    load(next, true);
  }

  async function post(body: object) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/route-optimize`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify(staffId ? { ...body, staff: staffId } : body),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Something went wrong. Please try again.");
      return json;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    const json = await post({ action: "send", date, keep });
    if (!json) return;
    setNotice(
      t(json.sent === 1 ? "Sent to 1 client." : "Sent to {n} clients.", { n: json.sent }) + (json.failed?.length ? " " + t("Couldn't email: {list}.", { list: json.failed.join(", ") }) : "") + " " + t("You'll get an email as they answer.")
    );
    closeHelp();
    await load([]);
    setMode("status");
    onChanged();
  }

  async function cancelOpen() {
    if (!data?.plan) return;
    if (!confirm(t("Cancel the requests that are still open? Those clients keep their original times."))) return;
    const json = await post({ action: "cancel", planId: data.plan.id });
    if (!json) return;
    setNotice(t("Open requests cancelled. Everyone keeps their original time."));
    await load([]);
    onChanged();
  }

  const unit = data?.unit ?? "km";
  const dist = (km: number) => `${toUnit(km, unit)} ${unit}`;
  const stopById = new Map((data?.stops ?? []).map((s) => [s.eventUID, s]));
  // A client just ticked off leaves the list at once (before the recalculation).
  const moving = (result?.changes ?? []).filter((c) => !keep.includes(c.id));
  const tier = result ? savingTier(result.savedKm, result.savedPct) : "small";
  const kept = (data?.stops ?? []).filter((s) => keep.includes(s.eventUID));
  const fixed = (data?.stops ?? []).filter((s) => !s.canMove && !keep.includes(s.eventUID));
  const unchanged = (data?.stops ?? []).filter(
    (s) => s.canMove && !moving.some((c) => c.id === s.eventUID) && !keep.includes(s.eventUID)
  );
  const plan = data?.plan ?? null;
  const open = plan?.proposals.filter((p) => p.status === "pending" || p.status === "accepted") ?? [];

  return (
    <div className="fixed inset-0 z-[10001] flex flex-col bg-white md:absolute md:inset-auto md:bottom-4 md:right-4 md:top-4 md:z-[1100] md:w-[27rem] md:rounded-2xl md:shadow-2xl">
      <header className="flex items-start justify-between gap-3 border-b px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">{staffName ? t("✨ Optimize {name}’s route", { name: staffName }) : t("✨ Optimize my route")}</p>
          <p className="text-lg font-semibold text-gray-900">{niceDate(date)}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHelpOpen((v) => !v)}
            className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            {helpOpen ? t("Hide help") : t("How it works")}
          </button>
          <button type="button" aria-label={t("Close optimizer")} onClick={onClose} className="px-1 text-2xl leading-none text-gray-400 hover:text-gray-700">
            ×
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 text-sm">
        {helpOpen && (
          <div className="mb-4 rounded-xl border border-violet-200 bg-violet-50 p-3 text-violet-950">
            <p className="font-semibold">{t("How it works")}</p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5">
              <li>{t("We find a shorter driving order for this day and new times that fit it.")}</li>
              <li>
                {rich(t("**You review it first.** See how much driving you save and who would move. Untick anyone whose time you want to keep. Nothing is sent yet."))}
              </li>
              <li>{t("If it's worth it, send. Each client gets an email with one tap: \"Yes, move it\" or \"Keep my time\".")}</li>
              <li>
                {t("When a client says yes, the appointment moves everywhere: Upcoming, Route, their reminder and text, and your calendar (we email you a calendar file).")}
              </li>
            </ol>
            <ul className="mt-2 space-y-1 text-xs text-violet-900">
              <li>• {t("Works from {n} days ahead, so clients have time to answer. Answers close 24 h before.", { n: MIN_DAYS_AHEAD })}</li>
              <li>• {t("Nobody is asked to move more than {n} hours, and your day doesn't start earlier.", { n: MAX_SHIFT_MINUTES / 60 })}</li>
              <li>• {t("Travel fees stay as booked (they're based on distance from your base), so invoices stay right.")}</li>
              <li>• {t("If a client says no or doesn't answer, their time simply stays.")}</li>
            </ul>
            <button type="button" onClick={closeHelp} className="mt-2 text-xs font-semibold text-violet-800 underline">
              {t("Got it")}
            </button>
          </div>
        )}

        {notice && <p className="mb-3 rounded-lg bg-emerald-50 p-3 text-emerald-800">{t(notice)}</p>}
        {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-red-700">{t(error)}</p>}
        {loading && !data && <p className="text-gray-500">{t("Working out the best route…")}</p>}

        {data && !data.allowed && mode !== "status" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
            <p className="font-semibold">{t("Plan a few days ahead")}</p>
            <p className="mt-1">
              {rich(t("Optimizing opens {n} days before the day, so clients have time to answer. The earliest day you can optimize is **{date}**.", { n: MIN_DAYS_AHEAD, date: niceDate(data.firstAllowed) }))}
            </p>
            <button
              type="button"
              onClick={() => onDateChange(data.firstAllowed)}
              className="mt-3 rounded-lg bg-amber-600 px-3 py-2 font-semibold text-white hover:bg-amber-700"
            >
              {t("Go to {date}", { date: niceDate(data.firstAllowed) })}
            </button>
          </div>
        )}

        {/* ---------- After sending: who answered ---------- */}
        {data?.allowed !== undefined && mode === "status" && plan && (
          <div>
            {plan.kmBefore !== null && plan.kmAfter !== null && (
              <p className="mb-3 text-gray-700">
                {rich(t("Plan sent {date}: {before} → **{after}** if everyone says yes.", { date: niceDate(plan.createdAt.slice(0, 10)), before: dist(plan.kmBefore), after: dist(plan.kmAfter) }))}
              </p>
            )}
            <ul className="space-y-2">
              {plan.proposals.map((p) => (
                <li key={p.id} className="rounded-xl border p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-gray-900">{who(p)}</p>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS[p.status].cls}`}>
                      {t(STATUS[p.status].label)}
                    </span>
                  </div>
                  <p className="mt-1 text-gray-700">
                    <span className={p.status === "applied" ? "text-gray-400 line-through" : ""}>{t12(p.oldTime)}</span> →{" "}
                    <span className={p.status === "applied" ? "font-semibold text-emerald-700" : "font-semibold"}>{t12(p.newTime)}</span>
                  </p>
                  {p.status === "pending" && (
                    <p className="mt-1 text-xs text-gray-500">
                      {t("Can answer until")}{" "}
                      {new Date(p.expiresAt).toLocaleString(ownerLocale(lang), { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                    </p>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              {open.length > 0 ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={cancelOpen}
                  className="rounded-lg border border-gray-300 px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                >
                  {t("Cancel open requests")}
                </button>
              ) : (
                data.allowed && (
                  <button
                    type="button"
                    onClick={() => setMode("review")}
                    className="rounded-lg bg-violet-600 px-3 py-2 font-semibold text-white hover:bg-violet-700"
                  >
                    {t("Optimize this day again")}
                  </button>
                )
              )}
              <button type="button" onClick={() => load([])} className="rounded-lg border border-gray-300 px-3 py-2 font-semibold text-gray-700 hover:bg-gray-50">
                {t("Refresh")}
              </button>
            </div>
            {open.length > 0 && data.allowed && (
              <p className="mt-3 text-xs text-gray-500">
                {t("You'll get an email each time a client answers. Moved appointments update automatically.")}
              </p>
            )}
          </div>
        )}

        {/* ---------- Review: nothing is sent yet ---------- */}
        {data?.allowed && mode !== "status" && (
          <div>
            {!result && (
              <p className="rounded-xl bg-gray-50 p-4 text-gray-700">
                {data.stops.filter((s) => s.onMap).length < 2
                  ? t("Optimizing needs at least 2 mobile appointments with an address on the map this day.") : t("We couldn't find new times that keep every change under 2 hours. Your day stays as it is.")}
              </p>
            )}

            {result && moving.length === 0 && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                <p className="font-semibold">{t("✓ Your day is already in a good order")}</p>
                <p className="mt-1">
                  {t(keep.length ? "About {d} of driving. Nothing worth changing with the times you're keeping." : "About {d} of driving. Nothing worth changing.", { d: dist(result.kmBefore) })}
                </p>
              </div>
            )}

            {result && moving.length > 0 && (
              <>
                {/* The saving, colour coded */}
                <div className={`rounded-2xl border-2 p-4 ${TIER[tier].box}`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-xs font-semibold uppercase tracking-wide ${TIER[tier].text}`}>{t("You'd save")}</p>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${TIER[tier].badge}`}>{t(TIER[tier].label)}</span>
                  </div>
                  <p className={`mt-1 text-3xl font-extrabold ${TIER[tier].text}`}>{dist(result.savedKm)}</p>
                  <p className={TIER[tier].text}>
                    {t("{p}% less driving · about {n} min saved", { p: result.savedPct, n: Math.max(0, result.driveBefore - result.driveAfter) })}
                  </p>
                  <div className="mt-3 space-y-1.5 text-xs text-gray-700">
                    <div className="flex items-center gap-2">
                      <span className="w-10 shrink-0">{t("Now")}</span>
                      <span className="h-2.5 rounded-full bg-gray-400" style={{ width: "70%" }} />
                      <span className="shrink-0 font-semibold">{dist(result.kmBefore)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-10 shrink-0">{t("New")}</span>
                      <span
                        className={`h-2.5 rounded-full ${TIER[tier].bar}`}
                        style={{ width: `${Math.max(6, Math.round((result.kmAfter / Math.max(result.kmBefore, 0.1)) * 70))}%` }}
                      />
                      <span className="shrink-0 font-semibold">{dist(result.kmAfter)}</span>
                    </div>
                  </div>
                  {tier === "small" && (
                    <p className="mt-2 text-xs text-gray-600">
                      {t(moving.length === 1 ? "A small saving for asking 1 client to move. You can simply keep your day as it is." : "A small saving for asking {n} clients to move. You can simply keep your day as it is.", { n: moving.length })}
                    </p>
                  )}
                </div>
                <p className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                  <span className="inline-block h-1 w-6 rounded bg-orange-500" /> {t("New route on the map")}
                  <span className="ml-2 inline-block h-0 w-6 border-t-2 border-dashed border-teal-700" /> {t("Today's route")}
                </p>

                {/* Who would move */}
                <h3 className="mt-5 font-semibold text-gray-900">
                  {t(moving.length === 1 ? "Ask 1 client to move" : "Ask {n} clients to move", { n: moving.length })}
                </h3>
                <p className="text-xs text-gray-500">{t("Untick anyone whose time you want to keep. We'll recalculate.")}</p>
                <ul className="mt-2 space-y-2">
                  {moving.map((c) => {
                    const s = stopById.get(c.id);
                    return (
                      <li key={c.id}>
                        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-violet-200 bg-white p-3 hover:border-violet-400">
                          <input type="checkbox" className="mt-1 h-4 w-4 accent-violet-600" checked disabled={loading || busy} onChange={() => toggleKeep(c.id)} />
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold text-gray-900">{s ? who(s) : t("Client")}</span>
                            <span className="block text-gray-700">
                              <span className="text-gray-400 line-through">{t12(toHHMM(c.oldStart))}</span> →{" "}
                              <span className="font-semibold text-violet-700">{t12(toHHMM(c.newStart))}</span>
                            </span>
                            <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${Math.abs(c.shift) >= 90 ? "bg-amber-100 text-amber-800" : "bg-gray-100 text-gray-700"}`}>
                              {shiftText(c.shift)}
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}

            {result && (kept.length > 0 || unchanged.length > 0 || fixed.length > 0) && (
              <div className="mt-5">
                <h3 className="font-semibold text-gray-900">{t("Stays the same")}</h3>
                <ul className="mt-2 space-y-1.5">
                  {kept.map((s) => (
                    <li key={s.eventUID}>
                      <label className="flex cursor-pointer items-center gap-3 rounded-lg bg-gray-50 px-3 py-2">
                        <input type="checkbox" className="h-4 w-4 accent-violet-600" checked={false} disabled={loading || busy} onChange={() => toggleKeep(s.eventUID)} />
                        <span className="flex-1 text-gray-700">
                          {t12(s.time)} · {who(s)}
                        </span>
                        <span className="text-xs text-gray-500">{t("You're keeping this time")}</span>
                      </label>
                    </li>
                  ))}
                  {unchanged.map((s) => (
                    <li key={s.eventUID} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-gray-700">
                      <span>
                        {t12(s.time)} · {who(s)}
                      </span>
                      <span className="text-xs text-gray-500">{t("Same time")}</span>
                    </li>
                  ))}
                  {fixed.map((s) => (
                    <li key={s.eventUID} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-gray-700">
                      <span>
                        {t12(s.time)} · {who(s)}
                      </span>
                      <span className="text-xs text-gray-500">{s.why ? t(s.why) : null}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!data.hasBase && result && (
              <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                {t("Tip: add where you drive from (Pet grooming tools → Mobile services) so the drive from and back to your base counts too.")}
              </p>
            )}
            {loading && data && <p className="mt-3 text-xs text-gray-500">{t("Recalculating…")}</p>}
          </div>
        )}
      </div>

      {/* ---------- Actions ---------- */}
      {data?.allowed && mode === "review" && moving.length > 0 && (
        <footer className="border-t bg-white p-4">
          <button
            type="button"
            disabled={loading || busy}
            onClick={() => setMode("confirm")}
            className="w-full rounded-xl bg-violet-600 px-4 py-3 text-base font-bold text-white hover:bg-violet-700 disabled:opacity-60"
          >
            {t(moving.length === 1 ? "Review & send to 1 client" : "Review & send to {n} clients", { n: moving.length })}
          </button>
          <button type="button" onClick={onClose} className="mt-2 w-full rounded-xl px-4 py-2 font-semibold text-gray-600 hover:bg-gray-50">
            {t("Not worth it, keep my day as it is")}
          </button>
        </footer>
      )}

      {data?.allowed && mode === "confirm" && result && (
        <footer className="border-t bg-violet-50 p-4 text-sm">
          <p className="font-semibold text-gray-900">
            {t(moving.length === 1 ? "Send new times to 1 client?" : "Send new times to {n} clients?", { n: moving.length })}
          </p>
          <p className="mt-1 text-gray-700">
            {rich(t("Each gets an email with one tap to say yes or keep their time. **Nothing changes until they say yes**, and they can answer until 24 h before. Saving if everyone agrees: **{d}**.", { d: dist(result.savedKm) }))}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={send}
              className="flex-1 rounded-xl bg-violet-600 px-4 py-3 font-bold text-white hover:bg-violet-700 disabled:opacity-60"
            >
              {busy ? t("Sending…") : t("Send emails")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setMode("review")}
              className="rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-700 hover:bg-gray-50"
            >
              {t("Back")}
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
