"use client";
import { useT } from "@/components/OwnerLanguage";

import { useEffect, useMemo, useRef, useState } from "react";
import { shownEmail } from "@/app/lib/clientIdentity";
import { onlySpecies } from "@/app/lib/petKinds";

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
  onOpenClient,
}: {
  /* Open a client's full profile (Clients). */
  onOpenClient?: (email: string) => void;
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
  const t = useT();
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
    petType: onlySpecies(customer) ?? existing?.petType ?? "dog",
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

  // Existing clients (Clients list), to fill in their details with one tap.
  const [clients, setClients] = useState<ClientPick[] | null>(null);
  useEffect(() => {
    fetch(`/api/site/${encodeURIComponent(siteId)}/clients`, { headers: { "x-edit-token": editToken }, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((list) => Array.isArray(list) && setClients(list as ClientPick[]))
      .catch(() => {});
  }, [siteId, editToken]);
  const [picked, setPicked] = useState<ClientPick | null>(null);
  // The client's pet this appointment is for (one; its name goes in the emails and texts).
  const [petsPicked, setPetsPicked] = useState<string[]>([]);
  const [noContact, setNoContact] = useState(false);

  function pickClient(c: ClientPick) {
    setPicked(c);
    setNoContact(false);
    const pet = c.pets[0] ?? "";
    setPetsPicked(pet ? [pet] : []);
    set({ clientName: c.name ?? "", clientEmail: shownEmail(c.email), clientPhone: c.phone ?? "", petName: pet });
  }

  function togglePet(p: string) {
    setPetsPicked([p]);
    set({ petName: p });
  }

  async function save(force = false) {
    // A client needs a way to be reached (and to find their profile again).
    if (!form.clientEmail.trim() && !form.clientPhone.trim()) {
      setNoContact(true);
      setError(t("Add the client's email or mobile number, or pick an existing client."));
      return;
    }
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
        if (window.confirm(`${t(json.error)} ${t("Book it anyway?")}`)) return save(true);
        return;
      }
      if (!res.ok) throw new Error(json?.error || "Couldn't save the appointment.");
      const told = (json.told as string[] | undefined) ?? [];
      onDone(
        existing
          ? told.length
            ? t("Saved. The client gets the new time by {how} in a moment.", { how: told.map((x) => t(x)).join(` ${t("and")} `) }) : t("Saved. Reminders and everything scheduled moved with it.")
          : told.length
            ? t("Booked. The client gets a confirmation by {how} in a moment.", { how: told.map((x) => t(x)).join(` ${t("and")} `) }) : t("Booked.")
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
          <h3 className="text-base font-semibold text-gray-900">{existing ? t("Change appointment") : t("New appointment")}</h3>
          <p className="text-xs text-gray-500">
            {existing
              ? t("Reminders, the review message and everything else scheduled move with it.") : t("For a client who called, texted or walked in. It's confirmed right away.")}
          </p>
        </div>
        <button type="button" onClick={onCancel} aria-label={t("Close")} className="text-gray-400 hover:text-gray-700">
          ✕
        </button>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <span className={label}>{t("Services (tap to add or remove; several can be booked together)")}</span>
          <ServicePicker customer={customer} services={listed} value={form.service} onChange={(service) => set({ service })} />
        </div>
        {groomers.length > 1 && (
          <div className="sm:col-span-2">
            <span className={label}>{t("Groomer")}</span>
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
          <span className={label}>{t("Date")}</span>
          <input type="date" className={field} value={form.date} onChange={(e) => set({ date: e.target.value })} />
        </div>
        <div>
          <span className={label}>{t("Time")}</span>
          <input type="time" className={field} value={form.time} onChange={(e) => set({ time: e.target.value })} />
        </div>
        {!existing && clients && clients.length > 0 && (
          <div className="sm:col-span-2">
            <span className={label}>{t("Existing client")}</span>
            <ClientPicker
              clients={clients}
              picked={picked}
              onPick={pickClient}
              onClear={() => {
                setPicked(null);
                setPetsPicked([]);
                set({ clientName: "", clientEmail: "", clientPhone: "", petName: "" });
              }}
              onOpenClient={onOpenClient}
            />
            {picked && picked.pets.length > 1 && (
              <p className="mt-2 text-xs text-gray-600">{t("Which pet is this appointment for?")}</p>
            )}
            {picked && picked.pets.length > 1 && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {picked.pets.map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={form.petName === p}
                    onClick={() => togglePet(p)}
                    className={`rounded-full border px-3 py-1 text-sm ${form.petName === p ? "border-indigo-600 bg-indigo-600 text-white" : "border-gray-300 bg-white"}`}
                  >
                    🐾 {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="sm:col-span-2">
          <span className={label}>{t("Client's name")}</span>
          <input className={field} maxLength={100} value={form.clientName} onChange={(e) => set({ clientName: e.target.value })} />
        </div>
        <div>
          <span className={label}>{t("Client's email")}</span>
          <input
            type="email"
            className={`${field} ${noContact ? "border-red-500 ring-2 ring-red-200" : ""}`}
            value={form.clientEmail}
            placeholder={t("Email")}
            onChange={(e) => {
              setNoContact(false);
              set({ clientEmail: e.target.value });
            }}
          />
        </div>
        <div>
          <span className={label}>{t("Client's mobile number")}</span>
          <input
            type="tel"
            className={`${field} ${noContact ? "border-red-500 ring-2 ring-red-200" : ""}`}
            value={form.clientPhone}
            placeholder={t("Mobile number")}
            onChange={(e) => {
              setNoContact(false);
              set({ clientPhone: e.target.value });
            }}
          />
        </div>
        <p className="-mt-1 text-xs text-gray-500 sm:col-span-2">
          {noContact
            ? t("⚠️ Add an email or mobile number: without one, the client gets no confirmation or reminders, and this visit can't be linked to their profile.") : t("Email or phone (or both). Same phone number as before = the same client and pet profiles.")}
        </p>
        <div>
          <span className={label}>{t("Pet's name")}</span>
          <input className={field} maxLength={50} value={form.petName} onChange={(e) => set({ petName: e.target.value })} />
        </div>
        {/* Dogs only / cats only: no choice (app/lib/petKinds.ts). */}
        {!onlySpecies(customer) && (
          <div>
            <span className={label}>{t("Pet")}</span>
            <select className={field} value={onlySpecies(customer) ?? form.petType} disabled={Boolean(onlySpecies(customer))} onChange={(e) => set({ petType: e.target.value })}>
              <option value="dog">{t("Dog")}</option>
              <option value="cat">{t("Cat")}</option>
              <option value="other">{t("Other")}</option>
            </select>
          </div>
          )}
        {homeVisit && (
          <div className="sm:col-span-2">
            <span className={label}>{t("Client's address (optional, for your route and drive time)")}</span>
            <input className={field} maxLength={300} value={form.location} onChange={(e) => set({ location: e.target.value })} />
          </div>
        )}
        <div className="sm:col-span-2">
          <span className={label}>{existing ? t("Notes (only you see them; leave empty to keep them as they are)") : t("Notes (only you see them)")}</span>
          <textarea className={field} rows={2} maxLength={1000} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
        </div>
      </div>

      <label className="mt-3 flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={form.notifyClient} onChange={(e) => set({ notifyClient: e.target.checked })} />
        <span>
          {existing ? t("Let the client know if the time changes") : t("Send the client a confirmation")}
          <span className="block text-xs text-gray-500">
            {byEmail || byText
              ? t(byEmail && byText ? "By email and text. Reminders follow automatically." : byEmail ? "By email. Reminders follow automatically." : "By text. Reminders follow automatically.")
              : t("Add an email (or a mobile number, with texts on) to send one. Without an email, only text reminders go out.")}
          </span>
        </span>
      </label>

      {error && <p className="mt-2 text-sm text-red-700">{t(error)}</p>}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => save(false)}
          disabled={saving || !form.service}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? t("Saving…") : existing ? t("Save changes") : t("Book appointment")}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border px-4 py-2 text-sm">
          {t("Cancel")}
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
  const t = useT();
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
            title={t("Tap to remove")}
          >
            ✓ {name} ✕
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="min-w-0 flex-1 rounded-lg border border-gray-300 p-2 text-sm focus:border-indigo-600 focus:outline-none"
          placeholder={t("Or type a custom service, e.g. Teeth cleaning")}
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
          aria-label={t("How long it takes")}
          onChange={(e) => setMinutes(Number(e.target.value))}
        >
          {DURATION_OPTIONS.filter((m) => m <= 240).map((m) => (
            <option key={m} value={m}>
              {formatDuration(m)}
            </option>
          ))}
        </select>
        <button type="button" onClick={addCustom} disabled={!custom.trim()} className="rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50">
          {t("+ Add")}
        </button>
      </div>
      {value ? (
        <p className="text-xs text-gray-600">
          {t("Takes about")} <strong>{formatDuration(getServiceDuration(customer, value))}</strong>
          {price?.text ? <> · {price.text}</> : null}
          {custom_.length ? " · " + t("custom services have no price on the invoice until you add one") : ""}
        </p>
      ) : (
        <p className="text-xs text-amber-700">{t("Pick at least one service.")}</p>
      )}
    </div>
  );
}

type ClientPick = { email: string; name: string | null; phone: string | null; pets: string[] };

/*
 * Type a name, phone, email or pet to find an existing client; one tap
 * fills in their details. "View profile" opens their full profile.
 */
function ClientPicker({
  clients,
  picked,
  onPick,
  onClear,
  onOpenClient,
}: {
  clients: ClientPick[];
  picked: ClientPick | null;
  onPick: (c: ClientPick) => void;
  onClear: () => void;
  onOpenClient?: (email: string) => void;
}) {
  const t = useT();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const matches = useMemo(() => {
    const t = q.trim().toLowerCase();
    const digits = t.replace(/\D/g, "");
    const list = t
      ? clients.filter(
          (c) =>
            [c.name, shownEmail(c.email), ...c.pets].some((v) => v?.toLowerCase().includes(t)) ||
            (digits.length >= 3 && (c.phone ?? "").replace(/\D/g, "").includes(digits))
        )
      : clients;
    return list.slice(0, 8);
  }, [q, clients]);

  if (picked) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50 p-2 text-sm">
        <span>
          <strong>{picked.name || shownEmail(picked.email) || picked.phone}</strong>
          {picked.pets.length ? <span className="text-gray-600"> · 🐾 {picked.pets.join(", ")}</span> : null}
        </span>
        <span className="flex gap-3 text-xs font-semibold">
          {onOpenClient && (
            <button type="button" onClick={() => onOpenClient(picked.email)} className="text-indigo-700 underline">
              {t("View profile")}
            </button>
          )}
          <button type="button" onClick={onClear} className="text-gray-600 underline">
            {t("Change")}
          </button>
        </span>
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        className="w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-indigo-600 focus:outline-none"
        placeholder={t(clients.length === 1 ? "Search 1 client by name, phone, email or pet (or fill in below for a new one)" : "Search {n} clients by name, phone, email or pet (or fill in below for a new one)", { n: clients.length })}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && matches.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border bg-white text-sm shadow-lg">
          {matches.map((c) => (
            <li key={c.email}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(c);
                  setQ("");
                  setOpen(false);
                }}
                className="block w-full px-3 py-2 text-left hover:bg-indigo-50"
              >
                <span className="font-medium">{c.name || shownEmail(c.email) || c.phone}</span>
                <span className="block text-xs text-gray-500">
                  {[c.phone, shownEmail(c.email), c.pets.length ? `🐾 ${c.pets.join(", ")}` : ""].filter(Boolean).join(" · ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
