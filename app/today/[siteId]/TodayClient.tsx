"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import OwnerVerify from "@/components/pet/OwnerVerify";
import type { DayPlan, DayVisit } from "@/app/lib/dayPlan";
import {
  MAX_FAILS, cacheTodayShell, createSaved, keyFromServer, newDeviceId, openDay,
  readSaved, sealDay, unlockWithPin, wipeSaved, writeSaved, type SavedDay,
} from "@/app/lib/offlineDay";

/*
 * The groomer's Today screen (Pro). With signal it shows today's and
 * tomorrow's visits live. If "Save my day offline" is on (editor) and the
 * groomer saved it on this phone with a PIN, the day is kept encrypted on
 * the phone and opens without signal. See app/lib/offlineDay.ts.
 */

type Mode = "loading" | "verify" | "pro" | "live" | "locked" | "offline" | "nothing" | "error";
const IDLE_LOCK_MS = 10 * 60 * 1000;

const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  if (!Number.isFinite(h)) return t;
  return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const dayLabel = (date: string, today: string) => {
  const d = new Date(`${date}T12:00:00Z`);
  const name = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  return date === today ? `Today · ${name}` : date > today ? `Tomorrow · ${name}` : name;
};
const savedTime = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "");
const localToday = (tz: string | null) => {
  try {
    return new Date().toLocaleDateString("en-CA", tz ? { timeZone: tz } : {});
  } catch {
    return new Date().toLocaleDateString("en-CA");
  }
};

async function fetchToday(siteId: string, deviceId?: string) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/today${deviceId ? `?device=${deviceId}` : ""}`, {
      cache: "no-store",
      signal: ctrl.signal,
    });
    const json = await res.json().catch(() => null);
    return { status: res.status, json } as { status: number; json: { plan?: DayPlan; offlineAllowed?: boolean; key?: string | null; code?: string; error?: string } | null };
  } finally {
    clearTimeout(t);
  }
}

function PinInput({ value, onChange, autoFocus, label }: { value: string; onChange: (v: string) => void; autoFocus?: boolean; label: string }) {
  return (
    <input
      type="password"
      inputMode="numeric"
      autoComplete="off"
      pattern="[0-9]*"
      maxLength={4}
      aria-label={label}
      autoFocus={autoFocus}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
      className="w-full rounded-2xl border-2 border-gray-300 bg-white py-4 text-center text-3xl tracking-[0.6em] focus:border-indigo-500 focus:outline-none"
    />
  );
}

function VisitCard({ v }: { v: DayVisit }) {
  const p = v.pet;
  const tel = v.phone?.replace(/[^\d+]/g, "");
  const facts = [p.breed, p.size, p.coat].filter(Boolean).join(" · ");
  return (
    <article className="rounded-3xl border bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-indigo-700">
            {clock(v.time)} – {clock(v.endTime)}
          </p>
          <h3 className="mt-0.5 text-xl font-extrabold text-gray-900">
            {v.petType === "cat" ? "🐈" : v.petType === "dog" ? "🐕" : "🐾"} {v.petName || "Pet"}
          </h3>
          <p className="text-sm text-gray-600">
            {v.service}
            {v.clientName ? ` · ${v.clientName}` : ""}
          </p>
        </div>
        {v.total && (
          <p className="shrink-0 text-right text-sm font-semibold text-gray-900">
            {v.total}
            {v.depositPaid && <span className="block text-xs font-medium text-emerald-700">deposit paid</span>}
          </p>
        )}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {tel ? (
          <a href={`tel:${tel}`} className="rounded-xl bg-emerald-600 py-2.5 text-center text-sm font-bold text-white">📞 Call</a>
        ) : (
          <span className="rounded-xl bg-gray-100 py-2.5 text-center text-sm text-gray-400">No phone</span>
        )}
        {tel ? (
          <a href={`sms:${tel}`} className="rounded-xl bg-indigo-600 py-2.5 text-center text-sm font-bold text-white">💬 Text</a>
        ) : (
          <span className="rounded-xl bg-gray-100 py-2.5 text-center text-sm text-gray-400">—</span>
        )}
        {v.mapsUrl ? (
          <a href={v.mapsUrl} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-gray-900 py-2.5 text-center text-sm font-bold text-white">🗺️ Map</a>
        ) : (
          <span className="rounded-xl bg-gray-100 py-2.5 text-center text-sm text-gray-400">No address</span>
        )}
      </div>

      <dl className="mt-3 space-y-1.5 text-sm">
        {v.location && <Row label="Address">{v.location}</Row>}
        {facts && <Row label="Pet">{facts}</Row>}
        {p.preferredCut && <Row label="Cut">{p.preferredCut}</Row>}
        {p.allergies && <Row label="Allergies">{p.allergies}</Row>}
        {(p.medical || p.medications) && <Row label="Health">{[p.medical, p.medications && `Meds: ${p.medications}`].filter(Boolean).join(" · ")}</Row>}
        {p.vet && <Row label="Vet">{p.vet}</Row>}
        {v.shopItems.length > 0 && <Row label="Bring">{v.shopItems.join(", ")}</Row>}
      </dl>

      {(p.behaviour || v.vaccineAlert) && (
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-900">
          {[p.behaviour && `⚠️ ${p.behaviour}`, v.vaccineAlert && `💉 ${v.vaccineAlert}`].filter(Boolean).join("\n")}
        </p>
      )}
      {v.privateNotes.length > 0 && (
        <div className="mt-3 rounded-xl bg-gray-100 p-3 text-sm text-gray-800">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Your notes</p>
          <p className="mt-1 whitespace-pre-line">{v.privateNotes.join("\n")}</p>
        </div>
      )}
      {p.ownerNotes && <Note title="From the owner">{p.ownerNotes}</Note>}
      {v.message && <Note title="Booking message">{v.message}</Note>}
    </article>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <dt className="w-20 shrink-0 text-gray-500">{label}</dt>
      <dd className="min-w-0 break-words text-gray-900">{children}</dd>
    </div>
  );
}

function Note({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-3 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-950">
      <p className="text-xs font-bold uppercase tracking-wide text-indigo-500">{title}</p>
      <p className="mt-1 whitespace-pre-line">{children}</p>
    </div>
  );
}

export default function TodayClient({ siteId }: { siteId: string }) {
  const [mode, setMode] = useState<Mode>("loading");
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [offlineAllowed, setOfflineAllowed] = useState(false);
  const [saved, setSaved] = useState<SavedDay | null>(null);
  const [tab, setTab] = useState(0);
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [setup, setSetup] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const installEvent = useRef<(Event & { prompt: () => void }) | null>(null);
  const lastTouch = useRef(Date.now());

  const load = useCallback(async () => {
    setMsg("");
    const local = readSaved(siteId);
    setSaved(local);
    let res: Awaited<ReturnType<typeof fetchToday>>;
    try {
      res = await fetchToday(siteId, local?.deviceId);
    } catch {
      // No signal: the saved day, if there is one and it isn't over.
      if (!local?.data) return setMode("nothing");
      if (local.lastDate && local.lastDate < localToday(null)) {
        await wipeSaved(siteId);
        setSaved(null);
        return setMode("nothing");
      }
      return setMode("locked");
    }

    const { status, json } = res;
    if (status === 401 || status === 402 || status === 404) {
      // Session ended, plan lapsed or site gone: delete anything saved here.
      if (local) await wipeSaved(siteId);
      setSaved(null);
      return setMode(status === 401 ? "verify" : status === 402 ? "pro" : "error");
    }
    if (!json?.plan) {
      setMsg(json?.error || "Couldn't load your day.");
      return setMode("error");
    }

    setPlan(json.plan);
    setOfflineAllowed(Boolean(json.offlineAllowed));
    if (local && !json.offlineAllowed) {
      await wipeSaved(siteId); // turned off in the editor
      setSaved(null);
    } else if (local && json.key) {
      const key = await keyFromServer(json.key);
      const next = await sealDay(local, key, json.plan, json.plan.days[json.plan.days.length - 1]?.date ?? "");
      writeSaved(siteId, next);
      setSaved(next);
      cacheTodayShell();
    }
    setMode("live");
  }, [siteId]);

  useEffect(() => {
    load();
    const onInstall = (e: Event) => {
      e.preventDefault();
      installEvent.current = e as Event & { prompt: () => void };
    };
    window.addEventListener("beforeinstallprompt", onInstall);
    return () => window.removeEventListener("beforeinstallprompt", onInstall);
  }, [load]);

  // Offline and unlocked: lock again after 10 minutes without use.
  useEffect(() => {
    if (mode !== "offline") return;
    const touch = () => (lastTouch.current = Date.now());
    window.addEventListener("pointerdown", touch);
    window.addEventListener("scroll", touch, { passive: true });
    const t = setInterval(() => {
      if (Date.now() - lastTouch.current > IDLE_LOCK_MS) {
        setPlan(null);
        setPin("");
        setMode("locked");
      }
    }, 30_000);
    return () => {
      clearInterval(t);
      window.removeEventListener("pointerdown", touch);
      window.removeEventListener("scroll", touch);
    };
  }, [mode]);

  async function unlock() {
    const local = readSaved(siteId);
    if (!local || pin.length !== 4) return;
    setBusy(true);
    try {
      const key = await unlockWithPin(local, pin);
      const day = await openDay<DayPlan>(local, key);
      if (!day) throw new Error("empty");
      // Drop days that are over.
      const today = localToday(day.timeZone);
      const days = day.days.filter((d) => d.date >= today);
      if (!days.length) {
        await wipeSaved(siteId);
        setSaved(null);
        return setMode("nothing");
      }
      writeSaved(siteId, { ...local, fails: 0 });
      setPlan({ ...day, days });
      setTab(0);
      lastTouch.current = Date.now();
      setMode("offline");
    } catch {
      const fails = (local.fails ?? 0) + 1;
      if (fails >= MAX_FAILS) {
        await wipeSaved(siteId);
        setSaved(null);
        setMsg("Too many wrong PINs, so the saved day was deleted from this phone.");
        return setMode("nothing");
      }
      writeSaved(siteId, { ...local, fails });
      setMsg(`Wrong PIN. ${MAX_FAILS - fails} tr${MAX_FAILS - fails === 1 ? "y" : "ies"} left before the saved day is deleted.`);
    } finally {
      setPin("");
      setBusy(false);
    }
  }

  async function startSaving() {
    if (pin.length !== 4 || pin !== pin2) {
      setMsg(pin !== pin2 ? "The two PINs don't match." : "Choose a 4-digit PIN.");
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const deviceId = newDeviceId();
      const { status, json } = await fetchToday(siteId, deviceId);
      if (status !== 200 || !json?.key || !json.plan) throw new Error(json?.error || "Couldn't turn it on. Please try again.");
      const { saved: fresh, key } = await createSaved(deviceId, json.key, pin);
      const sealed = await sealDay(fresh, key, json.plan, json.plan.days[json.plan.days.length - 1]?.date ?? "");
      writeSaved(siteId, sealed);
      setSaved(sealed);
      setPlan(json.plan);
      await navigator.serviceWorker?.register("/today-sw.js", { scope: "/today/" });
      await navigator.serviceWorker?.ready;
      await cacheTodayShell();
      setSetup(false);
      setShowInstall(true);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Couldn't turn it on.");
    } finally {
      setPin("");
      setPin2("");
      setBusy(false);
    }
  }

  async function stopSaving() {
    if (!confirm("Delete your saved day from this phone? You can save it again any time.")) return;
    await wipeSaved(siteId);
    setSaved(null);
  }

  async function lockDevice() {
    if (!confirm("Lock this phone? It deletes the saved day and you'll need a new email code to open your clients and day here.")) return;
    await wipeSaved(siteId);
    await fetch(`/api/site/${encodeURIComponent(siteId)}/owner`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }).catch(() => {});
    setSaved(null);
    setPlan(null);
    setMode("verify");
  }

  /* ---------------- screens ---------------- */

  const shell = (children: React.ReactNode) => (
    <main className="min-h-screen bg-gray-50 px-4 pb-16 pt-6 sm:px-6">
      <div className="mx-auto max-w-xl">{children}</div>
    </main>
  );

  if (mode === "loading") return shell(<p className="pt-20 text-center text-gray-500">Loading your day…</p>);
  if (mode === "verify") return shell(<div className="pt-8"><OwnerVerify siteId={siteId} onVerified={load} /></div>);
  if (mode === "pro") return shell(<p className="mt-16 rounded-2xl border bg-white p-6 text-center text-gray-700">My day is a Pro feature. Upgrade to Pro in Subscription (in your editor) to use it.</p>);
  if (mode === "error") return shell(<p className="mt-16 rounded-2xl border bg-white p-6 text-center text-gray-700">{msg || "This page couldn't be opened."}</p>);

  if (mode === "nothing") {
    return shell(
      <div className="mt-12 rounded-3xl border bg-white p-6 text-center">
        <p className="text-4xl">📵</p>
        <h1 className="mt-2 text-xl font-bold text-gray-900">No signal, and no day saved</h1>
        <p className="mt-2 text-sm text-gray-600">{msg || "Nothing is saved on this phone for today. Open this screen once with signal to see your day."}</p>
        <button type="button" onClick={load} className="mt-5 rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white">Try again</button>
      </div>
    );
  }

  if (mode === "locked") {
    return shell(
      <div className="mt-10 rounded-3xl border bg-white p-6 text-center">
        <p className="text-4xl">🔒</p>
        <h1 className="mt-2 text-xl font-bold text-gray-900">No signal: enter your PIN</h1>
        <p className="mt-1 text-sm text-gray-600">Your day saved at {savedTime(saved?.savedAt)} is locked on this phone.</p>
        <form
          className="mt-5 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            unlock();
          }}
        >
          <PinInput value={pin} onChange={setPin} autoFocus label="Your 4-digit PIN" />
          <button type="submit" disabled={busy || pin.length !== 4} className="w-full rounded-2xl bg-indigo-600 py-3.5 text-lg font-bold text-white disabled:opacity-50">
            {busy ? "Unlocking…" : "Unlock"}
          </button>
        </form>
        {msg && <p className="mt-3 text-sm font-medium text-red-600">{msg}</p>}
        <div className="mt-5 flex justify-center gap-4 text-sm">
          <button type="button" onClick={load} className="font-semibold text-indigo-700">Check for signal</button>
          <button
            type="button"
            className="text-gray-500 underline"
            onClick={async () => {
              if (!confirm("Forgot your PIN? This deletes the saved day from this phone. Open this screen with signal to save it again with a new PIN.")) return;
              await wipeSaved(siteId);
              setSaved(null);
              setMode("nothing");
            }}
          >
            Forgot PIN?
          </button>
        </div>
      </div>
    );
  }

  if (!plan) return null;
  const offline = mode === "offline";
  const day = plan.days[tab] ?? plan.days[0];
  const isIOS = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = typeof window !== "undefined" && window.matchMedia?.("(display-mode: standalone)").matches;

  return shell(
    <>
      <header className="mb-4">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">{plan.businessName}</p>
        <h1 className="text-3xl font-extrabold text-gray-900">My day</h1>
      </header>

      {offline ? (
        <p className="mb-4 rounded-2xl bg-amber-100 p-3 text-sm font-medium text-amber-900">
          📵 No signal. Showing your day saved at {savedTime(saved?.savedAt)}. Bookings or changes after that won&apos;t show. It locks again after 10 minutes unused.
        </p>
      ) : saved ? (
        <p className="mb-4 rounded-2xl bg-emerald-50 p-3 text-sm font-medium text-emerald-900">
          ✓ Up to date, and saved on this phone at {savedTime(saved.savedAt)}. It will open without signal.
        </p>
      ) : null}

      <div className={`mb-4 grid gap-2 ${plan.days.length > 1 ? "grid-cols-2" : "grid-cols-1"} rounded-2xl bg-white p-1 shadow-sm`} role="tablist">
        {plan.days.map((d, i) => (
          <button
            key={d.date}
            type="button"
            role="tab"
            aria-selected={tab === i}
            onClick={() => setTab(i)}
            className={`rounded-xl py-2.5 text-sm font-bold ${tab === i ? "bg-indigo-600 text-white" : "text-gray-600"}`}
          >
            {dayLabel(d.date, localToday(plan.timeZone))} ({d.visits.length})
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {day?.visits.length ? day.visits.map((v) => <VisitCard key={v.eventUID} v={v} />) : <p className="rounded-2xl border bg-white p-6 text-center text-gray-500">No visits this day.</p>}
      </div>

      {/* Save on this phone */}
      {!offline && (
        <section className="mt-6 rounded-3xl border bg-white p-5">
          {saved ? (
            <>
              <h2 className="font-bold text-gray-900">📲 Saved on this phone</h2>
              <p className="mt-1 text-sm text-gray-600">
                Every time you open this screen with signal, your day is saved again. With no signal, open it the same way and enter your PIN.
                The saved day deletes itself when the day is over.
              </p>
              {!standalone && (
                <p className="mt-2 text-sm text-gray-600">
                  Tip: add it to your home screen so it opens like an app{isIOS ? " (Share ⬆ → Add to Home Screen)" : " (browser menu ⋮ → Add to Home screen)"}.
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-4 text-sm">
                <button type="button" onClick={stopSaving} className="font-semibold text-gray-700 underline">Stop saving on this phone</button>
                <button type="button" onClick={lockDevice} className="font-semibold text-red-600 underline">Lock this phone</button>
              </div>
            </>
          ) : offlineAllowed ? (
            setup ? (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  startSaving();
                }}
              >
                <h2 className="font-bold text-gray-900">Choose a 4-digit PIN</h2>
                <p className="text-sm text-gray-600">
                  You&apos;ll only need it when there&apos;s no signal. It protects your clients&apos; details if the phone is lost: without it, the saved day can&apos;t be read.
                </p>
                <PinInput value={pin} onChange={setPin} autoFocus label="New PIN" />
                <PinInput value={pin2} onChange={setPin2} label="Type the PIN again" />
                <button type="submit" disabled={busy} className="w-full rounded-2xl bg-indigo-600 py-3.5 font-bold text-white disabled:opacity-50">
                  {busy ? "Saving…" : "Save my day on this phone"}
                </button>
                <button type="button" onClick={() => setSetup(false)} className="block w-full text-center text-sm text-gray-500 underline">Cancel</button>
              </form>
            ) : (
              <>
                <h2 className="font-bold text-gray-900">📵 Make this screen work without signal</h2>
                <p className="mt-1 text-sm text-gray-600">
                  Save today&apos;s and tomorrow&apos;s visits on this phone, locked with a PIN. Dead zone or underground parking? Your addresses, phone numbers and pet notes are still here.
                </p>
                <button type="button" onClick={() => setSetup(true)} className="mt-3 w-full rounded-2xl bg-indigo-600 py-3.5 font-bold text-white">
                  Save my day on this phone
                </button>
              </>
            )
          ) : (
            <p className="text-sm text-gray-600">
              Want this screen to work without signal? In your editor, open <strong>Booking &amp; payments → My day</strong> and turn on <strong>Save my day offline</strong>.
            </p>
          )}
          {msg && <p className="mt-3 text-sm font-medium text-red-600">{msg}</p>}
        </section>
      )}

      {showInstall && !standalone && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white p-4 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]">
          <div className="mx-auto max-w-xl">
            <p className="font-bold text-gray-900">✓ Saved. Now add it to your home screen</p>
            <p className="mt-1 text-sm text-gray-600">
              {isIOS
                ? "Tap the Share button ⬆ at the bottom of Safari, then \"Add to Home Screen\". Open My day from that icon, even without signal."
                : "So it opens like an app, even without signal."}
            </p>
            <div className="mt-3 flex gap-3">
              {!isIOS && installEvent.current && (
                <button type="button" className="rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white" onClick={() => installEvent.current?.prompt()}>
                  Add to home screen
                </button>
              )}
              <button type="button" className="rounded-xl border px-5 py-2.5 font-semibold text-gray-700" onClick={() => setShowInstall(false)}>
                {isIOS ? "Got it" : "Later"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
