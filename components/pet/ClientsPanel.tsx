"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import OwnerVerify from "./OwnerVerify";
import ReportCardForm from "./ReportCardForm";
import TextButtons from "./TextButtons";
import { cleanPhone } from "@/app/lib/phone";
import PaymentControl from "./PaymentControl";
import ImportClients from "./ImportClients";
import { hasRealEmail } from "@/app/lib/csvImport";
import { CAT_VACCINES, DOG_VACCINES, petVaccines, shortDate, vaccineState, type Vaccine } from "@/app/lib/vaccines";

/* What a visit needs to send report cards. */
type Owner = { siteId: string; editToken: string; rebookWeeks: number; businessName: string };

/*
 * Clients tab in the website editor (pet grooming sites).
 * Lists everyone with a confirmed appointment and opens a profile with
 * the groomer's notes, the client's pets and their visit history.
 * All requests carry the site's edit token.
 */

type ClientSummary = {
  email: string;
  name: string | null;
  phone: string | null;
  pets: string[];
  visits: number;
  lastVisit: string | null;
  nextVisit: string | null;
  noShows: number;
};

type Pet = {
  id?: string;
  name: string;
  breed: string | null;
  size: string | null;
  coat: string | null;
  temperament: string | null;
  allergies: string | null;
  preferred_cut: string | null;
  vaccination_expiry: string | null;
  vaccines?: Vaccine[];
  notes: string | null;
  species?: string | null;
};

type Visit = {
  eventUID: string;
  service: string;
  appointmentAt: string;
  petName: string | null;
  status: "confirmed" | "done" | "no_show";
  note: string | null;
  depositPaid: boolean;
  location: string | null;
  travelFee: string | null;
  agreementAt?: string | null;
  reportSentAt?: string | null;
};

type ClientDetail = {
  email: string;
  name: string | null;
  phone: string | null;
  notes: string | null;
  pets: Pet[];
  visits: Visit[];
};

const input =
  "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none";
const label = "block text-xs font-medium text-gray-500 mb-1";
const primary =
  "rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60";
const secondary =
  "rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50";

const EMPTY_PET: Pet = {
  name: "",
  breed: null,
  size: null,
  coat: null,
  temperament: null,
  allergies: null,
  preferred_cut: null,
  vaccination_expiry: null,
  notes: null,
};

function formatWhen(iso: string | null, timeZone?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  try {
    return d.toLocaleString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      ...(timeZone ? { timeZone } : {}),
    });
  } catch {
    return d.toLocaleString();
  }
}

function formatDay(iso: string | null, timeZone?: string) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      ...(timeZone ? { timeZone } : {}),
    });
  } catch {
    return iso.slice(0, 10);
  }
}


export default function ClientsPanel({
  siteId,
  editToken,
  timeZone,
  depositEnabled = false,
  initialEmail = null,
  rebookWeeks = 6,
  businessName = "Your groomer",
  onClose,
}: {
  siteId: string;
  editToken: string;
  timeZone?: string;
  depositEnabled?: boolean;
  initialEmail?: string | null; // open this client's profile straight away
  rebookWeeks?: number; // default "next groom in" for report cards
  businessName?: string; // signs "Text client" messages
  onClose: () => void;
}) {
  const [clients, setClients] = useState<ClientSummary[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(initialEmail);
  // Client details need an emailed code once per device (30 days).
  const [needsVerify, setNeedsVerify] = useState(false);
  const [importing, setImporting] = useState(false);

  const api = useCallback(
    async (method: "GET" | "POST", params = "", body?: unknown) => {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/clients${params}`, {
        method,
        headers: { "x-edit-token": editToken, ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw Object.assign(new Error(json?.error || "Something went wrong."), { code: json?.code });
      }
      return json;
    },
    [siteId, editToken]
  );

  const loadList = useCallback(async () => {
    try {
      setError("");
      setClients(await api("GET"));
      setNeedsVerify(false);
    } catch (e) {
      if ((e as { code?: string }).code === "OWNER_VERIFICATION_REQUIRED") {
        setNeedsVerify(true);
        return;
      }
      setError(e instanceof Error ? e.message : "Could not load clients.");
    }
  }, [api]);

  async function logOut() {
    await fetch(`/api/site/${encodeURIComponent(siteId)}/owner`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }).catch(() => {});
    setSelected(null);
    setClients(null);
    setNeedsVerify(true);
  }

  useEffect(() => {
    loadList();
  }, [loadList]);

  // Close with Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!clients) return [];
    if (!q) return clients;
    return clients.filter((c) =>
      [c.name, c.email, c.phone, ...c.pets].some((v) => v?.toLowerCase().includes(q))
    );
  }, [clients, query]);

  return (
    <div className="fixed inset-0 z-[10000] flex flex-col bg-gray-50" role="dialog" aria-modal="true" aria-label="Clients">
      <header className="flex items-center justify-between border-b bg-white px-5 py-3">
        <div className="flex items-center gap-3">
          {selected && (
            <button type="button" className="text-sm font-medium text-teal-700" onClick={() => { setSelected(null); loadList(); }}>
              ← All clients
            </button>
          )}
          <h2 className="text-lg font-semibold">{selected ? "Client profile" : "Clients"}</h2>
        </div>
        <div className="flex items-center gap-2">
          {clients && !needsVerify && (
            <button type="button" onClick={logOut} className="text-sm text-gray-500 hover:text-gray-800">
              Lock on this device
            </button>
          )}
          <button type="button" onClick={onClose} className={secondary}>
            Close
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl p-5">
          {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          {needsVerify ? (
            <OwnerVerify siteId={siteId} onVerified={loadList} />
          ) : selected ? (
            <ClientProfile
              email={selected}
              api={api}
              timeZone={timeZone}
              depositEnabled={depositEnabled}
              owner={{ siteId, editToken, rebookWeeks, businessName }}
            />
          ) : importing ? (
            <ImportClients
              api={api}
              onCancel={() => setImporting(false)}
              onDone={() => {
                setImporting(false);
                loadList();
              }}
            />
          ) : (
            <>
              <div className="mb-3 flex justify-end">
                <button type="button" className={secondary} onClick={() => setImporting(true)}>
                  ⬆ Import from CSV
                </button>
              </div>
              <p className="mb-4 text-sm text-gray-600">
                Everyone with a confirmed appointment appears here. Click a client to add notes about
                them and their pets, and to mark visits done or no-show. Only you can see this.
              </p>
              <input
                className={`${input} mb-4`}
                placeholder="Search by name, email, phone or pet"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />

              {!clients && !error && <p className="text-sm text-gray-500">Loading clients…</p>}

              {clients && filtered.length === 0 && (
                <p className="rounded-xl border bg-white p-6 text-center text-sm text-gray-500">
                  {clients.length === 0
                    ? "No clients yet. They'll appear here after you confirm their first appointment."
                    : "No clients match your search."}
                </p>
              )}

              <ul className="space-y-2">
                {filtered.map((c) => (
                  <li key={c.email}>
                    <button
                      type="button"
                      onClick={() => setSelected(c.email)}
                      className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4 text-left hover:border-teal-600"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900">{c.name || (hasRealEmail(c.email) ? c.email : c.phone || "No email")}</p>
                        <p className="truncate text-sm text-gray-500">
                          {c.name ? (hasRealEmail(c.email) ? c.email : c.phone ? `${c.phone} · no email` : "No email") : ""}
                          {c.pets.length > 0 && `${c.name ? " · " : ""}🐾 ${c.pets.join(", ")}`}
                        </p>
                      </div>
                      <div className="text-right text-xs text-gray-500">
                        <p>
                          {c.visits} visit{c.visits === 1 ? "" : "s"}
                          {c.noShows > 0 && <span className="text-red-600"> · {c.noShows} no-show</span>}
                        </p>
                        <p>Last: {formatDay(c.lastVisit, timeZone)}</p>
                        {c.nextVisit && <p className="font-medium text-teal-700">Next: {formatDay(c.nextVisit, timeZone)}</p>}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* =====================================================
   One client
===================================================== */

type Api = (method: "GET" | "POST", params?: string, body?: unknown) => Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function ClientProfile({
  email,
  api,
  timeZone,
  depositEnabled,
  owner,
}: {
  email: string;
  api: Api;
  timeZone?: string;
  depositEnabled: boolean;
  owner: Owner;
}) {
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState({ name: "", phone: "", notes: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [addingPet, setAddingPet] = useState(false);

  const load = useCallback(async () => {
    try {
      const data: ClientDetail = await api("GET", `?email=${encodeURIComponent(email)}`);
      setClient(data);
      setProfile({ name: data.name ?? "", phone: data.phone ?? "", notes: data.notes ?? "" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this client.");
    }
  }, [api, email]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveProfile() {
    setSavingProfile(true);
    try {
      await api("POST", "", { action: "saveProfile", email, ...profile });
      setSavedAt(new Date().toLocaleTimeString());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSavingProfile(false);
    }
  }

  if (error) return <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>;
  if (!client) return <p className="text-sm text-gray-500">Loading…</p>;

  const now = Date.now();
  const past = client.visits.filter((v) => new Date(v.appointmentAt).getTime() <= now);
  const upcoming = client.visits.filter((v) => new Date(v.appointmentAt).getTime() > now).reverse();

  return (
    <div className="space-y-6">
      {/* ---------------- contact + notes ---------------- */}
      <section className="rounded-2xl border bg-white p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={label}>Name</label>
            <input className={input} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </div>
          <div>
            <label className={label}>Phone</label>
            <input className={input} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            <TextButtons
              phone={cleanPhone(profile.phone)}
              business={owner.businessName}
              clientName={profile.name}
              petName={client.pets[0]?.name}
              compact
            />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>Email</label>
            {hasRealEmail(client.email) ? (
              <a className="text-sm font-medium text-teal-700 underline" href={`mailto:${client.email}`}>
                {client.email}
              </a>
            ) : (
              <p className="text-sm text-gray-500">No email yet (imported by phone). Merged automatically when they book.</p>
            )}
          </div>
          <div className="sm:col-span-2">
            <label className={label}>Notes about this client</label>
            <textarea
              className={input}
              rows={3}
              placeholder="e.g. Prefers early mornings, gate code 1234, pays by e-transfer"
              value={profile.notes}
              onChange={(e) => setProfile({ ...profile, notes: e.target.value })}
            />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <button type="button" className={primary} onClick={saveProfile} disabled={savingProfile}>
            {savingProfile ? "Saving…" : "Save client"}
          </button>
          {savedAt && <span className="text-xs text-gray-500">Saved {savedAt}</span>}
        </div>
      </section>

      {/* ---------------- pets ---------------- */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold">Pets</h3>
          {!addingPet && (
            <button type="button" className="text-sm font-semibold text-teal-700" onClick={() => setAddingPet(true)}>
              + Add pet
            </button>
          )}
        </div>
        <div className="space-y-3">
          {client.pets.map((pet) => (
            <PetCard key={pet.id} pet={pet} email={email} api={api} onChanged={load} />
          ))}
          {addingPet && (
            <PetCard
              pet={EMPTY_PET}
              email={email}
              api={api}
              startEditing
              onChanged={() => { setAddingPet(false); load(); }}
              onCancel={() => setAddingPet(false)}
            />
          )}
          {client.pets.length === 0 && !addingPet && (
            <p className="rounded-xl border bg-white p-4 text-sm text-gray-500">No pets saved yet.</p>
          )}
        </div>
      </section>

      {/* ---------------- visits ---------------- */}
      {upcoming.length > 0 && (
        <section>
          <h3 className="mb-3 text-base font-semibold">Upcoming</h3>
          <div className="space-y-2">
            {upcoming.map((v) => (
              <VisitRow key={v.eventUID} visit={v} api={api} timeZone={timeZone} depositEnabled={depositEnabled} upcoming />
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 className="mb-3 text-base font-semibold">Visit history</h3>
        {past.length === 0 ? (
          <p className="rounded-xl border bg-white p-4 text-sm text-gray-500">No past visits yet.</p>
        ) : (
          <div className="space-y-2">
            {past.map((v) => (
              <VisitRow key={v.eventUID} visit={v} api={api} timeZone={timeZone} depositEnabled={depositEnabled} owner={owner} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* =====================================================
   Pet card
===================================================== */

function PetCard({
  pet,
  email,
  api,
  onChanged,
  onCancel,
  startEditing = false,
}: {
  pet: Pet;
  email: string;
  api: Api;
  onChanged: () => void;
  onCancel?: () => void;
  startEditing?: boolean;
}) {
  const [editing, setEditing] = useState(startEditing);
  // Vaccination records (an older single date shows as one record).
  const [form, setForm] = useState<Pet>({ ...pet, vaccines: petVaccines(pet) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof Pet) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [key]: e.target.value });

  async function save() {
    if (!form.name.trim()) {
      setError("Please enter the pet's name.");
      return;
    }
    setBusy(true);
    try {
      // Keep only complete records (name + date).
      const vaccines = (form.vaccines ?? []).filter((v) => v.name.trim() && v.expires);
      await api("POST", "", { action: "savePet", email, pet: { ...form, vaccines } });
      setEditing(false);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!pet.id || !confirm(`Remove ${pet.name} from this client?`)) return;
    setBusy(true);
    try {
      await api("POST", "", { action: "deletePet", id: pet.id });
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove.");
      setBusy(false);
    }
  }

  const records = petVaccines(pet);

  if (!editing) {
    const facts: [string, string | null][] = [
      ["Breed", pet.breed],
      ["Size", pet.size],
      ["Coat", pet.coat],
      ["Temperament", pet.temperament],
      ["Allergies / health", pet.allergies],
      ["Preferred cut", pet.preferred_cut],
    ];
    return (
      <div className="rounded-xl border bg-white p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-semibold">
              {pet.species === "cat" ? "🐱" : pet.species === "dog" ? "🐶" : "🐾"} {pet.name}
            </p>
            {records.length > 0 && (
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {records.map((v) => {
                  const state = vaccineState(v.expires);
                  return (
                    <li
                      key={v.name + v.expires}
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        state === "expired" ? "bg-red-100 text-red-800" : state === "soon" ? "bg-amber-100 text-amber-800" : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      💉 {v.name.replace(/ (.*)$/, "")} {state === "expired" ? "expired" : "until"} {shortDate(v.expires)}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <button type="button" className="text-sm font-semibold text-teal-700" onClick={() => setEditing(true)}>
            Edit
          </button>
        </div>
        <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {facts
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="flex gap-2">
                <dt className="text-gray-500">{k}:</dt>
                <dd className="text-gray-900">{v}</dd>
              </div>
            ))}
        </dl>
        {pet.notes && <p className="mt-2 whitespace-pre-line text-sm text-gray-700">{pet.notes}</p>}
      </div>
    );
  }

  const field = (key: keyof Pet, title: string, placeholder = "") => (
    <div>
      <label className={label}>{title}</label>
      <input className={input} placeholder={placeholder} value={(form[key] as string) ?? ""} onChange={set(key)} />
    </div>
  );

  return (
    <div className="rounded-xl border-2 border-teal-600 bg-white p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {field("name", "Name *", "Bella")}
        <div>
          <label className={label}>Type</label>
          <select
            className={input}
            value={form.species ?? ""}
            onChange={(e) => setForm({ ...form, species: e.target.value || null })}
          >
            <option value="">Not set</option>
            <option value="dog">Dog</option>
            <option value="cat">Cat</option>
            <option value="other">Other</option>
          </select>
        </div>
        {field("breed", "Breed", "Goldendoodle")}
        {field("size", "Size", "Medium (21–50 lb)")}
        {field("coat", "Coat", "Curly, mats behind ears")}
        {field("temperament", "Temperament", "Nervous with dryer")}
        {field("allergies", "Allergies / health", "Oatmeal shampoo only")}
        {field("preferred_cut", "Preferred cut", "Teddy bear, #7 blade body")}
        <div className="sm:col-span-2">
          <label className={label}>Vaccinations (name and expiry date)</label>
          <div className="space-y-2">
            {(form.vaccines ?? []).map((v, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  className={`${input.replace("w-full ", "")} min-w-0 flex-1`}
                  list="vaccine-names"
                  placeholder="Rabies"
                  value={v.name}
                  onChange={(e) => setForm({ ...form, vaccines: (form.vaccines ?? []).map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })}
                />
                <input
                  type="date"
                  className={`${input.replace("w-full ", "")} w-40 shrink-0`}
                  aria-label="Expires"
                  value={v.expires}
                  onChange={(e) => setForm({ ...form, vaccines: (form.vaccines ?? []).map((x, j) => (j === i ? { ...x, expires: e.target.value } : x)) })}
                />
                <button
                  type="button"
                  aria-label="Remove vaccine"
                  className="px-1 text-lg text-gray-400 hover:text-red-600"
                  onClick={() => setForm({ ...form, vaccines: (form.vaccines ?? []).filter((_, j) => j !== i) })}
                >
                  ×
                </button>
              </div>
            ))}
            <div className="flex flex-wrap gap-1.5">
              {(form.species === "cat" ? CAT_VACCINES : DOG_VACCINES)
                .filter((n) => !(form.vaccines ?? []).some((v) => v.name === n))
                .map((n) => (
                  <button
                    key={n}
                    type="button"
                    className="rounded-full border border-teal-600 px-2.5 py-0.5 text-xs font-medium text-teal-800 hover:bg-teal-50"
                    onClick={() => setForm({ ...form, vaccines: [...(form.vaccines ?? []), { name: n, expires: "" }] })}
                  >
                    + {n}
                  </button>
                ))}
              <button
                type="button"
                className="rounded-full border border-gray-300 px-2.5 py-0.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                onClick={() => setForm({ ...form, vaccines: [...(form.vaccines ?? []), { name: "", expires: "" }] })}
              >
                + Other
              </button>
            </div>
            <datalist id="vaccine-names">
              {[...new Set([...DOG_VACCINES, ...CAT_VACCINES])].map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Notes</label>
          <textarea className={input} rows={2} value={form.notes ?? ""} onChange={set("notes")} />
        </div>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className={primary} onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save pet"}
        </button>
        <button
          type="button"
          className={secondary}
          onClick={() => {
            setForm(pet);
            setEditing(false);
            onCancel?.();
          }}
        >
          Cancel
        </button>
        {pet.id && (
          <button type="button" className="ml-auto text-sm text-red-600" onClick={remove} disabled={busy}>
            Remove pet
          </button>
        )}
      </div>
    </div>
  );
}

/* =====================================================
   One visit
===================================================== */

function VisitRow({
  visit,
  api,
  timeZone,
  depositEnabled = false,
  upcoming = false,
  owner,
}: {
  owner?: Owner;
  visit: Visit;
  api: Api;
  timeZone?: string;
  depositEnabled?: boolean;
  upcoming?: boolean;
}) {
  const [status, setStatus] = useState(visit.status);
  const [depositPaid, setDepositPaid] = useState(visit.depositPaid);
  const [note, setNote] = useState(visit.note ?? "");
  const [savedNote, setSavedNote] = useState(visit.note ?? "");
  const [error, setError] = useState("");

  async function update(patch: { status?: Visit["status"]; note?: string; depositPaid?: boolean }) {
    try {
      setError("");
      await api("POST", "", { action: "updateVisit", eventUID: visit.eventUID, ...patch });
      if (patch.note !== undefined) setSavedNote(patch.note);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    }
  }

  return (
    <div className="rounded-xl border bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium text-gray-900">
            {visit.service}
            {visit.petName && <span className="text-gray-500"> · 🐾 {visit.petName}</span>}
          </p>
          <p className="text-sm text-gray-500">{formatWhen(visit.appointmentAt, timeZone)}</p>
          {visit.agreementAt && (
            <p className="text-xs text-emerald-700">✓ Agreed to your policy on {formatDay(visit.agreementAt, timeZone)}</p>
          )}
          {visit.location && (
            <p className="text-sm text-gray-500">
              📍{" "}
              <a
                className="underline hover:text-gray-800"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(visit.location)}`}
                target="_blank"
                rel="noreferrer"
              >
                {visit.location}
              </a>
              {visit.travelFee && <span> · travel fee {visit.travelFee}</span>}
            </p>
          )}
        </div>
        {!upcoming && (
          <select
            aria-label="Visit status"
            className={`rounded-lg border px-2 py-1.5 text-sm ${
              status === "done"
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : status === "no_show"
                  ? "border-red-300 bg-red-50 text-red-700"
                  : "border-gray-300"
            }`}
            value={status}
            onChange={(e) => {
              const next = e.target.value as Visit["status"];
              setStatus(next);
              update({ status: next });
            }}
          >
            <option value="confirmed">Not marked</option>
            <option value="done">Done</option>
            <option value="no_show">No-show</option>
          </select>
        )}
      </div>
      {(depositEnabled || depositPaid) && (
        <label
          className={`mt-3 inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm ${
            depositPaid ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-amber-300 bg-amber-50 text-amber-900"
          }`}
        >
          <input
            type="checkbox"
            checked={depositPaid}
            onChange={(e) => {
              setDepositPaid(e.target.checked);
              update({ depositPaid: e.target.checked });
            }}
          />
          {depositPaid ? "Deposit paid" : "Deposit not paid yet"}
        </label>
      )}
      <textarea
        className={`${input} mt-3`}
        rows={2}
        placeholder="Visit notes, e.g. used #7 blade, nervous with dryer"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => note !== savedNote && update({ note })}
      />
      {note !== savedNote && <p className="mt-1 text-xs text-gray-400">Saves when you click outside the box.</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      {/* Past visits: get paid (pay link / QR, tips) or charge a no-show fee */}
      {owner && !upcoming && (
        <PaymentControl siteId={owner.siteId} editToken={owner.editToken} eventUID={visit.eventUID} noShow={status === "no_show"} />
      )}
      {/* Past visits: photos + notes + next groom, emailed to the owner */}
      {owner && !upcoming && status !== "no_show" && (
        <ReportCardForm
          siteId={owner.siteId}
          editToken={owner.editToken}
          eventUID={visit.eventUID}
          petName={visit.petName}
          sentAt={visit.reportSentAt}
          defaultWeeks={owner.rebookWeeks}
        />
      )}
    </div>
  );
}
