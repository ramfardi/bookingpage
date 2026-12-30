"use client";

import { useRef, useState } from "react";
import { shownEmail } from "@/app/lib/clientIdentity";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { COMBO_SEPARATOR, serviceNames, splitCombo } from "@/app/lib/serviceCombo";
import { DURATION_OPTIONS, formatDuration, getServiceDuration } from "@/app/lib/bookingSlots";
import { servicePrice } from "@/app/lib/servicePrice";
import { isMobileService, mobileEnabled } from "@/app/lib/mobileService";
import { emailsToClients, textOn } from "@/app/lib/messaging";

/*
 * Upcoming → + New appointment (app/lib/ownerBooking.ts): the groomer books
 * a phone or walk-in client. Confirmed at once. No deposit and no "we
 * come to you" step; the client's email OR phone is enough (same phone =
 * same client and pets). Home visits: an optional address for the route.
 */

const field = "w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-indigo-600 focus:outline-none";
const label = "mb-1 block text-xs font-medium text-gray-600";

function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function OwnerBookingForm({
  siteId,
  editToken,
  customer,
  groomers,
  onDone,
  onCancel,
  existing,
}: {
  /* Edit: the appointment to change (Upcoming → ✏️ Change). */
  existing?: {
    eventUID: string;
    service: string;
    date: string;
    time: string;
    staffId?: string | null;
    clientName: string | null;
    clientEmail: string;
    phone: string | null;
    petName: string | null;
    petType?: string | null;
    location: string | null;
  };
  siteId: string;
  editToken: string;
  customer: CustomerConfig;
  groomers: { id: string; name: string }[]; // team (one entry: solo)
  onDone: (message: string) => void;
  onCancel: () => void;
}) {
  // The price list; services the appointment has that aren't on it (custom ones) show as picked chips.
  const listed = serviceNames(customer);
  const start = {
    service: existing?.service ?? "",
    date: existing?.date ?? todayLocal(),
    time: existing?.time ?? "10:00",
    clientName: existing?.clientName ?? "",
    clientEmail: shownEmail(existing?.clientEmail),
    clientPhone: existing?.phone ?? "",
    petName: existing?.petName ?? "",
    petType: existing?.petType ?? "dog",
    notes: "",
    staffId: existing?.staffId ?? groomers[0]?.id ?? "",
    location: existing?.location ?? "",
    notifyClient: true,
  };
  const initial = useRef(start);
  const [form, setForm] = useState(start);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const homeVisit = mobileEnabled(customer) && isMobileService(customer, form.service, "mobile");
  // How the client would hear about it (for the checkbox label).
  const byEmail = Boolean(form.clientEmail.trim()) && emailsToClients(customer);
  const byText = Boolean(form.clientPhone.trim()) && textOn(customer, "confirmation");

  async function save(force = false) {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify(
          existing
            ? {
                action: "update",
                eventUID: existing.eventUID,
                // Only what changed (notes: only when written).
                changes: {
                  ...Object.fromEntries(
                    (Object.keys(form) as (keyof typeof form)[])
                      .filter((k) => k !== "notifyClient" && (k === "notes" ? form.notes.trim() !== "" : form[k] !== initial.current[k]))
                      .map((k) => [k, form[k]])
                  ),
                  notifyClient: form.notifyClient,
                  force,
                },
              }
            : { action: "create", appointment: { ...form, force } }
        ),
      });
      const json = await res.json().catch(() => null);
      if (json?.code === "TIME_TAKEN" && !force) {
        if (window.confirm(`${json.error} Book it anyway?`)) return save(true);
        return;
      }
      if (!res.ok) throw new Error(json?.error || "Couldn't save the appointment.");
      const told = (json.told as string[] | undefined) ?? [];
      onDone(
        existing
          ? told.length
            ? `Saved. The client was told about the new time by ${told.join(" and ")}.`
            : "Saved. Reminders and everything scheduled moved with it."
          : told.length
            ? `Booked. The client was sent a confirmation by ${told.join(" and ")}.`
            : "Booked."
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the appointment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-gray-900">{existing ? "Change appointment" : "New appointment"}</h3>
          <p className="text-xs text-gray-500">
            {existing
              ? "Reminders, the review message and everything else scheduled move with it."
              : "For a client who called, texted or walked in. It's confirmed right away."}
          </p>
        </div>
        <button type="button" onClick={onCancel} aria-label="Close" className="text-gray-400 hover:text-gray-700">
          ✕
        </button>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <span className={label}>Services (tap to add or remove; several can be booked together)</span>
          <ServicePicker customer={customer} services={listed} value={form.service} onChange={(service) => set({ service })} />
        </div>
        {groomers.length > 1 && (
          <div className="sm:col-span-2">
            <span className={label}>Groomer</span>
            <select className={field} value={form.staffId} onChange={(e) => set({ staffId: e.target.value })}>
              {groomers.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <span className={label}>Date</span>
          <input type="date" className={field} value={form.date} onChange={(e) => set({ date: e.target.value })} />
        </div>
        <div>
          <span className={label}>Time</span>
          <input type="time" className={field} value={form.time} onChange={(e) => set({ time: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <span className={label}>Client&apos;s name</span>
          <input className={field} maxLength={100} value={form.clientName} onChange={(e) => set({ clientName: e.target.value })} />
        </div>
        <div>
          <span className={label}>Client&apos;s email</span>
          <input type="email" className={field} value={form.clientEmail} placeholder="Optional" onChange={(e) => set({ clientEmail: e.target.value })} />
        </div>
        <div>
          <span className={label}>Client&apos;s mobile number</span>
          <input type="tel" className={field} value={form.clientPhone} placeholder="Optional" onChange={(e) => set({ clientPhone: e.target.value })} />
        </div>
        <p className="-mt-1 text-xs text-gray-500 sm:col-span-2">
          Email or phone (or both). Same phone number as before = the same client and pet profiles.
        </p>
        <div>
          <span className={label}>Pet&apos;s name</span>
          <input className={field} maxLength={50} value={form.petName} onChange={(e) => set({ petName: e.target.value })} />
        </div>
        <div>
          <span className={label}>Pet</span>
          <select className={field} value={form.petType} onChange={(e) => set({ petType: e.target.value })}>
            <option value="dog">Dog</option>
            <option value="cat">Cat</option>
            <option value="other">Other</option>
          </select>
        </div>
        {homeVisit && (
          <div className="sm:col-span-2">
            <span className={label}>Client&apos;s address (optional, for your route and drive time)</span>
            <input className={field} maxLength={300} value={form.location} onChange={(e) => set({ location: e.target.value })} />
          </div>
        )}
        <div className="sm:col-span-2">
          <span className={label}>{existing ? "Notes (only you see them; leave empty to keep them as they are)" : "Notes (only you see them)"}</span>
          <textarea className={field} rows={2} maxLength={1000} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
        </div>
      </div>

      <label className="mt-3 flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={form.notifyClient} onChange={(e) => set({ notifyClient: e.target.checked })} />
        <span>
          {existing ? "Let the client know if the time changes" : "Send the client a confirmation"}
          <span className="block text-xs text-gray-500">
            {byEmail || byText
              ? `By ${[byEmail && "email", byText && "text"].filter(Boolean).join(" and ")}. Reminders follow automatically.`
              : "Add an email (or a mobile number, with texts on) to send one. Without an email, only text reminders go out."}
          </span>
        </span>
      </label>

      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => save(false)}
          disabled={saving || !form.service}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? "Saving…" : existing ? "Save changes" : "Book appointment"}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border px-4 py-2 text-sm">
          Cancel
        </button>
      </div>
    </div>
  );
}

/*
 * Tap to pick one or several services from the price list, or add a custom
 * one right here ("Teeth cleaning", 30 min). The value is the services
 * joined with " + " (app/lib/serviceCombo.ts); a custom one keeps its time
 * in its name, "Teeth cleaning (30 min)" (bookingSlots customDuration).
 */
function ServicePicker({
  customer,
  services,
  value,
  onChange,
}: {
  customer: CustomerConfig;
  services: string[];
  value: string;
  onChange: (next: string) => void;
}) {
  const picked = value ? splitCombo(customer, value) : [];
  const [custom, setCustom] = useState("");
  const [minutes, setMinutes] = useState(30);
  const isPicked = (name: string) => picked.some((p) => p.toLowerCase() === name.toLowerCase());
  const setPicked = (list: string[]) => onChange(list.join(COMBO_SEPARATOR));
  const toggle = (name: string) => setPicked(isPicked(name) ? picked.filter((p) => p.toLowerCase() !== name.toLowerCase()) : [...picked, name]);

  function addCustom() {
    // " + " joins services, so it can't be inside a name.
    const name = custom.replace(/\s*\+\s*/g, " & ").replace(/\s+/g, " ").trim().slice(0, 80);
    if (!name) return;
    const time = minutes >= 60 ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}` : `${minutes} min`;
    setPicked([...picked, `${name} (${time})`]);
    setCustom("");
  }

  const custom_ = picked.filter((p) => !services.some((s) => s.toLowerCase() === p.toLowerCase()));
  const price = value ? servicePrice(customer, value) : null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {services.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={isPicked(name)}
            onClick={() => toggle(name)}
            className={`rounded-full border px-3 py-1.5 text-sm ${
              isPicked(name) ? "border-indigo-600 bg-indigo-600 font-semibold text-white" : "border-gray-300 bg-white text-gray-700 hover:border-indigo-400"
            }`}
          >
            {isPicked(name) ? "✓ " : ""}
            {name}
          </button>
        ))}
        {custom_.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => toggle(name)}
            className="rounded-full border border-teal-600 bg-teal-600 px-3 py-1.5 text-sm font-semibold text-white"
            title="Tap to remove"
          >
            ✓ {name} ✕
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="min-w-0 flex-1 rounded-lg border border-gray-300 p-2 text-sm focus:border-indigo-600 focus:outline-none"
          placeholder="Or type a custom service, e.g. Teeth cleaning"
          value={custom}
          maxLength={80}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
          }}
        />
        <select
          className="rounded-lg border border-gray-300 p-2 text-sm"
          value={minutes}
          aria-label="How long it takes"
          onChange={(e) => setMinutes(Number(e.target.value))}
        >
          {DURATION_OPTIONS.filter((m) => m <= 240).map((m) => (
            <option key={m} value={m}>
              {formatDuration(m)}
            </option>
          ))}
        </select>
        <button type="button" onClick={addCustom} disabled={!custom.trim()} className="rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50">
          + Add
        </button>
      </div>
      {value ? (
        <p className="text-xs text-gray-600">
          Takes about <strong>{formatDuration(getServiceDuration(customer, value))}</strong>
          {price?.text ? <> · {price.text}</> : null}
          {custom_.length ? " · custom services have no price on the invoice until you add one" : ""}
        </p>
      ) : (
        <p className="text-xs text-amber-700">Pick at least one service.</p>
      )}
    </div>
  );
}
