"use client";
import { useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerClientFor, ownerLocale, ownerMonthYear, type OwnerLanguage } from "@/app/lib/i18n/owner";

import { useCallback, useEffect, useMemo, useState, createContext, useContext } from "react";
import OwnerVerify from "./OwnerVerify";
import ReportCardForm from "./ReportCardForm";
import TextButtons from "./TextButtons";
import { cleanPhone } from "@/app/lib/phone";
import PaymentControl from "./PaymentControl";
import ImportClients from "./ImportClients";
import CancelAppointment from "./CancelAppointment";
import PetCareBadges from "./PetCareBadges";
import BringItems from "./BringItems";
import { mapsUrl } from "@/app/lib/mobileService";
import type { ShopLine } from "@/app/lib/shop";
import { petCareFrom } from "@/app/lib/petCare";
import { TAG_INFO, TAG_ORDER, clientFor, monthYear, type ClientTag } from "@/app/lib/clientInsights";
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
  firstVisit?: string | null;
  spent?: number;
  cancellations?: number;
  tags?: ClientTag[];
};

type Pet = {
  id?: string;
  name: string;
  profileUrl?: string; // shared pet profile (groomer link)
  owner_updated_at?: string | null;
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
  difficulty?: Difficulty | null;
  groom_minutes?: number | null;
  groom_minutes_at?: string | null;
  health_issues?: boolean;
  health_notes?: string | null;
};

type Difficulty = "easy" | "medium" | "hard";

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
  cancelRequested?: boolean;
  shopItems?: ShopLine[];
};

type Stats = {
  visits: number;
  noShows: number;
  cancellations: number;
  firstVisit: string | null;
  spent: number;
  tags: ClientTag[];
};

type Cancelled = {
  event_uid: string;
  service: string | null;
  pet_name: string | null;
  appointment_at: string | null;
  cancelled_by: string;
  reason: string | null;
};

type ClientDetail = {
  email: string;
  name: string | null;
  phone: string | null;
  notes: string | null;
  pets: Pet[];
  visits: Visit[];
  stats?: Stats;
  cancelled?: Cancelled[];
};

/* Small coloured tag chips. */
/* Dogs only / cats only (app/lib/petKinds.ts): the one species, for the nested forms; null = both. */
const OnlySpecies = createContext<"dog" | "cat" | null>(null);

function Tags({ tags, small = false }: { tags?: ClientTag[]; small?: boolean }) {
  const t = useT();
  const list = TAG_ORDER.filter((t) => tags?.includes(t));
  if (!list.length) return null;
  return (
    <span className="inline-flex flex-wrap gap-1">
      {list.map((tag) => (
        <span
          key={tag}
          title={t(TAG_INFO[tag].help)}
          className={`rounded-full font-semibold ${TAG_INFO[tag].cls} ${small ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-xs"}`}
        >
          {TAG_INFO[tag].emoji} {t(TAG_INFO[tag].label)}
        </span>
      ))}
    </span>
  );
}

/* The groomer's language for the date and money helpers (set by ClientsPanel on each render). */
let LANG: OwnerLanguage = "en";
const moneyText = (n: number, sym: string) => `${sym}${Math.round(n).toLocaleString(ownerLocale(LANG))}`;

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
    return d.toLocaleString(ownerLocale(LANG), {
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
    return new Date(iso).toLocaleDateString(ownerLocale(LANG), {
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
  currency = "$",
  onClose,
  onlySpecies = null,
}: {
  onlySpecies?: "dog" | "cat" | null;
  siteId: string;
  editToken: string;
  timeZone?: string;
  depositEnabled?: boolean;
  initialEmail?: string | null; // open this client's profile straight away
  rebookWeeks?: number; // default "next groom in" for report cards
  businessName?: string; // signs "Text client" messages
  currency?: string;
  onClose: () => void;
}) {
  const t = useT();
  const lang = useOwnerLanguage();
  LANG = lang;
  const [clients, setClients] = useState<ClientSummary[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(initialEmail);
  // Client details need an emailed code once per device (30 days).
  const [needsVerify, setNeedsVerify] = useState(false);
  const [importing, setImporting] = useState(false);
  const [adding, setAdding] = useState(false);
  const [tagFilter, setTagFilter] = useState<ClientTag | null>(null);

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
    const tagged = tagFilter ? clients.filter((c) => c.tags?.includes(tagFilter)) : clients;
    if (!q) return tagged;
    // Phone numbers by digits: "604 555", "(604) 555-0100" and "+1 604..." all match.
    const digits = q.replace(/\D/g, "");
    return tagged.filter(
      (c) =>
        [c.name, c.email, ...c.pets].some((v) => v?.toLowerCase().includes(q)) ||
        (digits.length >= 3 && (c.phone ?? "").replace(/\D/g, "").includes(digits))
    );
  }, [clients, query, tagFilter]);

  const tagCounts = useMemo(() => {
    const counts = new Map<ClientTag, number>();
    for (const c of clients ?? []) for (const t of c.tags ?? []) counts.set(t, (counts.get(t) ?? 0) + 1);
    return counts;
  }, [clients]);

  return (
    <OnlySpecies.Provider value={onlySpecies}>
    <div className="fixed inset-0 z-[10000] flex flex-col bg-gray-50" role="dialog" aria-modal="true" aria-label={t("Clients")}>
      <header className="flex items-center justify-between border-b bg-white px-5 py-3">
        <div className="flex items-center gap-3">
          {selected && (
            <button type="button" className="text-sm font-medium text-teal-700" onClick={() => { setSelected(null); loadList(); }}>
              {t("← All clients")}
            </button>
          )}
          <h2 className="text-lg font-semibold">{selected ? t("Client profile") : t("Clients")}</h2>
        </div>
        <div className="flex items-center gap-2">
          {clients && !needsVerify && (
            <button type="button" onClick={logOut} className="text-sm text-gray-500 hover:text-gray-800">
              {t("Lock on this device")}
            </button>
          )}
          <button type="button" onClick={onClose} className={secondary}>
            {t("Close")}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl p-5">
          {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{t(error)}</p>}

          {needsVerify ? (
            <OwnerVerify siteId={siteId} onVerified={loadList} />
          ) : selected ? (
            <ClientProfile
              email={selected}
              api={api}
              timeZone={timeZone}
              depositEnabled={depositEnabled}
              currency={currency}
              owner={{ siteId, editToken, rebookWeeks, businessName }}
              onRemoved={() => {
                setSelected(null);
                loadList();
              }}
            />
          ) : adding ? (
            <AddClient
              api={api}
              onCancel={() => setAdding(false)}
              onAdded={(email) => {
                setAdding(false);
                setSelected(email);
              }}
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
              <div className="mb-3 flex flex-wrap justify-end gap-2">
                <button type="button" className={primary} onClick={() => setAdding(true)}>
                  {t("+ Add client")}
                </button>
                <button type="button" className={secondary} onClick={() => setImporting(true)}>
                  {t("⬆ Import from CSV")}
                </button>
              </div>
              <p className="mb-4 text-sm text-gray-600">
                {t("Everyone with a confirmed appointment appears here, plus clients you add or import. Click a client to add notes about them and their pets, mark visits done or no-show, or remove them. Only you can see this.")}
              </p>

              {/* Filter by tag */}
              {clients && clients.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTagFilter(null)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${tagFilter ? "border-gray-300 bg-white text-gray-700" : "border-teal-700 bg-teal-700 text-white"}`}
                  >
                    {t("All")} ({clients.length})
                  </button>
                  {TAG_ORDER.filter((tag) => tagCounts.get(tag)).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      title={t(TAG_INFO[tag].help)}
                      onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${tagFilter === tag ? "border-teal-700 bg-teal-700 text-white" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"}`}
                    >
                      {TAG_INFO[tag].emoji} {t(TAG_INFO[tag].label)} ({tagCounts.get(tag)})
                    </button>
                  ))}
                </div>
              )}
              <input
                className={`${input} mb-4`}
                placeholder={t("Search by name, email, phone or pet")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />

              {!clients && !error && <p className="text-sm text-gray-500">{t("Loading clients…")}</p>}

              {clients && filtered.length === 0 && (
                <p className="rounded-xl border bg-white p-6 text-center text-sm text-gray-500">
                  {clients.length === 0
                    ? t("No clients yet. They'll appear here after you confirm their first appointment.") : t("No clients match your search.")}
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
                        <p className="flex flex-wrap items-center gap-2 font-semibold text-gray-900">
                          {c.name || (hasRealEmail(c.email) ? c.email : c.phone || t("No email"))}
                          <Tags tags={c.tags} small />
                        </p>
                        <p className="truncate text-sm text-gray-500">
                          {c.name ? (hasRealEmail(c.email) ? c.email : c.phone ? `${c.phone} · ${t("no email")}` : t("No email")) : ""}
                          {c.pets.length > 0 && `${c.name ? " · " : ""}🐾 ${c.pets.join(", ")}`}
                        </p>
                      </div>
                      <div className="text-right text-xs text-gray-500">
                        <p>
                          {t(c.visits === 1 ? "1 visit" : "{n} visits", { n: c.visits })}
                          {c.noShows > 0 && <span className="text-red-600"> · {t(c.noShows === 1 ? "1 no-show" : "{n} no-shows", { n: c.noShows })}</span>}
                        </p>
                        {(c.spent ?? 0) > 0 && <p className="font-medium text-gray-700">{t("{amount} spent", { amount: moneyText(c.spent ?? 0, currency) })}</p>}
                        <p>{t("Last:")} {formatDay(c.lastVisit, timeZone)}</p>
                        {c.nextVisit && <p className="font-medium text-teal-700">{t("Next:")} {formatDay(c.nextVisit, timeZone)}</p>}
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
    </OnlySpecies.Provider>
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
  currency,
  onRemoved,
}: {
  email: string;
  api: Api;
  timeZone?: string;
  depositEnabled: boolean;
  owner: Owner;
  currency: string;
  onRemoved: () => void;
}) {
  const t = useT();
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState({ name: "", phone: "", notes: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [addingPet, setAddingPet] = useState(false);
  const [removeError, setRemoveError] = useState("");
  const [removing, setRemoving] = useState(false);

  async function removeThisClient() {
    if (!confirm(t("Remove this client from your list? Their past visits stay in your reports, and they come back automatically if they book again."))) return;
    setRemoving(true);
    setRemoveError("");
    try {
      await api("POST", "", { action: "removeClient", email });
      onRemoved();
    } catch (e) {
      setRemoveError(e instanceof Error ? e.message : "Could not remove this client.");
      setRemoving(false);
    }
  }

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
  if (!client) return <p className="text-sm text-gray-500">{t("Loading…")}</p>;

  const now = Date.now();
  const past = client.visits.filter((v) => new Date(v.appointmentAt).getTime() <= now);
  const upcoming = client.visits.filter((v) => new Date(v.appointmentAt).getTime() > now).reverse();

  const s = client.stats;
  return (
    <div className="space-y-6">
      {/* ---------------- at a glance ---------------- */}
      {s && (
        <section className="rounded-2xl border bg-white p-4">
          <Tags tags={s.tags} />
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-gray-500">{t("Visits")}</dt>
              <dd className="text-lg font-bold text-gray-900">{s.visits}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500">{t("Client for")}</dt>
              <dd className="text-lg font-bold text-gray-900">{s.firstVisit ? ownerClientFor(s.firstVisit, LANG) : t("New")}</dd>
              {s.firstVisit && <dd className="text-xs text-gray-500">{t("since {date}", { date: ownerMonthYear(s.firstVisit, LANG) })}</dd>}
            </div>
            <div>
              <dt className="text-xs text-gray-500">{t("Spent")}</dt>
              <dd className="text-lg font-bold text-gray-900">{moneyText(s.spent, currency)}</dd>
              <dd className="text-xs text-gray-500">{t("invoices, or listed prices")}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500">{t("No-shows · cancelled")}</dt>
              <dd className={`text-lg font-bold ${s.noShows ? "text-red-600" : "text-gray-900"}`}>
                {s.noShows} · {s.cancellations}
              </dd>
            </div>
          </dl>
        </section>
      )}

      {/* ---------------- contact + notes ---------------- */}
      <section className="rounded-2xl border bg-white p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={label}>{t("Name")}</label>
            <input className={input} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </div>
          <div>
            <label className={label}>{t("Phone")}</label>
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
            <label className={label}>{t("Email")}</label>
            {hasRealEmail(client.email) ? (
              <a className="text-sm font-medium text-teal-700 underline" href={`mailto:${client.email}`}>
                {client.email}
              </a>
            ) : (
              <p className="text-sm text-gray-500">{t("No email yet (imported by phone). Merged automatically when they book.")}</p>
            )}
          </div>
          <div className="sm:col-span-2">
            <label className={label}>{t("Notes about this client")}</label>
            <textarea
              className={input}
              rows={3}
              placeholder={t("e.g. Prefers early mornings, gate code 1234, pays by e-transfer")}
              value={profile.notes}
              onChange={(e) => setProfile({ ...profile, notes: e.target.value })}
            />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <button type="button" className={primary} onClick={saveProfile} disabled={savingProfile}>
            {savingProfile ? t("Saving…") : t("Save client")}
          </button>
          {savedAt && <span className="text-xs text-gray-500">{t("Saved")} {savedAt}</span>}
        </div>
      </section>

      {/* ---------------- pets ---------------- */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold">{t("Pets")}</h3>
          {!addingPet && (
            <button type="button" className="text-sm font-semibold text-teal-700" onClick={() => setAddingPet(true)}>
              {t("+ Add pet")}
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
            <p className="rounded-xl border bg-white p-4 text-sm text-gray-500">{t("No pets saved yet.")}</p>
          )}
        </div>
      </section>

      {/* ---------------- visits ---------------- */}
      {upcoming.length > 0 && (
        <section>
          <h3 className="mb-3 text-base font-semibold">{t("Upcoming")}</h3>
          <div className="space-y-2">
            {upcoming.map((v) => (
              <VisitRow
                key={v.eventUID}
                visit={v}
                api={api}
                timeZone={timeZone}
                depositEnabled={depositEnabled}
                upcoming
                owner={owner}
                onChanged={load}
                care={petCareFrom(
                  client.pets.find((p) => v.petName && p.name.toLowerCase() === v.petName.toLowerCase()) as Record<string, unknown> | undefined
                )}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 className="mb-3 text-base font-semibold">{t("Visit history")}</h3>
        {past.length === 0 ? (
          <p className="rounded-xl border bg-white p-4 text-sm text-gray-500">{t("No past visits yet.")}</p>
        ) : (
          <div className="space-y-2">
            {past.map((v) => (
              <VisitRow key={v.eventUID} visit={v} api={api} timeZone={timeZone} depositEnabled={depositEnabled} owner={owner} />
            ))}
          </div>
        )}
      </section>

      {client.cancelled && client.cancelled.length > 0 && (
        <section>
          <h3 className="mb-3 text-base font-semibold">{t("Cancelled")}</h3>
          <ul className="space-y-2">
            {client.cancelled.map((c) => (
              <li key={c.event_uid} className="rounded-xl border bg-white p-3 text-sm">
                <p className="font-medium text-gray-700">
                  <span className="line-through">{c.service || t("Appointment")}</span>
                  {c.pet_name && <span className="text-gray-500"> · 🐾 {c.pet_name}</span>}
                </p>
                <p className="text-gray-500">
                  {formatWhen(c.appointment_at, timeZone)} · {c.cancelled_by === "client" ? t("cancelled at the client's request") : t("cancelled by you")}
                  {c.reason ? ` · “${c.reason}”` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-2xl border border-red-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-gray-900">{t("Remove client")}</h3>
        <p className="mt-1 text-sm text-gray-600">
          {t("Hides them from your client list. Their past visits stay in your reports, and they come back automatically if they book again.")}
        </p>
        {removeError && <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">{removeError}</p>}
        <button
          type="button"
          onClick={removeThisClient}
          disabled={removing}
          className="mt-3 rounded-lg border border-red-300 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          {removing ? t("Removing…") : t("Remove client")}
        </button>
      </section>
    </div>
  );
}

/* =====================================================
   Add a client by hand
===================================================== */

function AddClient({ api, onCancel, onAdded }: { api: Api; onCancel: () => void; onAdded: (email: string) => void }) {
  const t = useT();
  const only = useContext(OnlySpecies);
  const [form, setForm] = useState({ name: "", email: "", phone: "", notes: "", petName: "", petSpecies: "", petBreed: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.value });

  async function save() {
    setError("");
    if (!form.name.trim()) return setError(t("Please enter the client's name."));
    if (!form.email.trim() && !form.phone.trim()) return setError(t("Add an email or a phone number."));
    setBusy(true);
    try {
      const res = await api("POST", "", {
        action: "addClient",
        name: form.name,
        email: form.email,
        phone: form.phone,
        notes: form.notes,
        pet: form.petName.trim() ? { name: form.petName, species: only ?? (form.petSpecies || null), breed: form.petBreed } : null,
      });
      onAdded(res.email);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add this client.");
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border-2 border-teal-600 bg-white p-5">
      <h3 className="text-base font-semibold">{t("Add a client")}</h3>
      <p className="mt-1 text-sm text-gray-600">
        {t("For clients who book by phone or text. When they book online with the same email, it all joins up.")}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className={label}>{t("Name *")}</label>
          <input className={input} value={form.name} onChange={set("name")} placeholder="Priya Sandhu" />
        </div>
        <div>
          <label className={label}>{t("Phone")}</label>
          <input className={input} value={form.phone} onChange={set("phone")} placeholder="604-555-0156" />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>{t("Email")}</label>
          <input className={input} type="email" value={form.email} onChange={set("email")} placeholder="priya@example.com" />
          <p className="mt-1 text-xs text-gray-500">{t("Email or phone is required. Email lets them get reminders and invoices.")}</p>
        </div>
        <div>
          <label className={label}>{t("Pet name")}</label>
          <input className={input} value={form.petName} onChange={set("petName")} placeholder="Bella" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {!only && (
            <div>
              <label className={label}>{t("Type")}</label>
              <select className={input} value={form.petSpecies} onChange={set("petSpecies")}>
                <option value="">{t("Not set")}</option>
                <option value="dog">{t("Dog")}</option>
                <option value="cat">{t("Cat")}</option>
                <option value="other">{t("Other")}</option>
              </select>
            </div>
          )}
          <div>
            <label className={label}>{t("Breed")}</label>
            <input className={input} value={form.petBreed} onChange={set("petBreed")} placeholder="Goldendoodle" />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className={label}>{t("Notes")}</label>
          <textarea className={input} rows={2} value={form.notes} onChange={set("notes")} placeholder="e.g. Gate code 2468, prefers mornings" />
        </div>
      </div>
      {error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      <div className="mt-4 flex gap-2">
        <button type="button" className={primary} onClick={save} disabled={busy}>
          {busy ? t("Adding…") : t("Add client")}
        </button>
        <button type="button" className={secondary} onClick={onCancel}>
          {t("Cancel")}
        </button>
      </div>
    </section>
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
  const t = useT();
  const [editing, setEditing] = useState(startEditing);
  // Vaccination records (an older single date shows as one record).
  const [form, setForm] = useState<Pet>({ ...pet, vaccines: petVaccines(pet) });
  const only = useContext(OnlySpecies);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof Pet) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [key]: e.target.value });

  async function save() {
    if (!form.name.trim()) {
      setError(t("Please enter the pet's name."));
      return;
    }
    setBusy(true);
    try {
      // Keep only complete records (name + date).
      const vaccines = (form.vaccines ?? []).filter((v) => v.name.trim() && v.expires);
      await api("POST", "", { action: "savePet", email, pet: { ...form, species: only ?? form.species, vaccines } });
      setEditing(false);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!pet.id || !confirm(t("Remove {name} from this client?", { name: pet.name }))) return;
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
      [t("Breed"), pet.breed],
      [t("Size"), pet.size],
      [t("Coat"), pet.coat],
      [t("Temperament"), pet.temperament],
      [t("Allergies / health"), pet.allergies],
      [t("Preferred cut"), pet.preferred_cut],
    ];
    return (
      <div className="rounded-xl border bg-white p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-semibold">
              {pet.species === "cat" ? "🐱" : pet.species === "dog" ? "🐶" : "🐾"} {pet.name}
            </p>
            {pet.profileUrl && (
              <a href={pet.profileUrl} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-block text-xs font-semibold text-indigo-700 hover:underline">
                {t("Full profile (shared with the owner) ↗")}
              </a>
            )}
            {pet.owner_updated_at && (
              <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                {t("Owner updated")} {new Date(pet.owner_updated_at).toLocaleDateString(ownerLocale(LANG))}
              </span>
            )}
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
                      💉 {v.name.replace(/ (.*)$/, "")} {state === "expired" ? t("expired") : t("until")} {shortDate(v.expires)}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <button type="button" className="text-sm font-semibold text-teal-700" onClick={() => setEditing(true)}>
            {t("Edit")}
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
        {pet.id && <PetCare pet={pet} api={api} />}
      </div>
    );
  }

  const field = (key: keyof Pet, title: string, placeholder = "") => (
    <div>
      <label className={label}>{t(title)}</label>
      <input className={input} placeholder={t(placeholder)} value={(form[key] as string) ?? ""} onChange={set(key)} />
    </div>
  );

  return (
    <div className="rounded-xl border-2 border-teal-600 bg-white p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {field("name", "Name *", "Bella")}
        {!only && (
          <div>
            <label className={label}>{t("Type")}</label>
            <select
              className={input}
              value={form.species ?? ""}
              onChange={(e) => setForm({ ...form, species: e.target.value || null })}
            >
              <option value="">{t("Not set")}</option>
              <option value="dog">{t("Dog")}</option>
              <option value="cat">{t("Cat")}</option>
              <option value="other">{t("Other")}</option>
            </select>
          </div>
        )}
        {field("breed", "Breed", "Goldendoodle")}
        {field("size", "Size", "Medium (21–50 lb)")}
        {field("coat", "Coat", "Curly, mats behind ears")}
        {field("temperament", "Temperament", "Nervous with dryer")}
        {field("allergies", "Allergies / health", "Oatmeal shampoo only")}
        {field("preferred_cut", "Preferred cut", "Teddy bear, #7 blade body")}
        <div className="sm:col-span-2">
          <label className={label}>{t("Vaccinations (name and expiry date)")}</label>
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
                  aria-label={t("Expires")}
                  value={v.expires}
                  onChange={(e) => setForm({ ...form, vaccines: (form.vaccines ?? []).map((x, j) => (j === i ? { ...x, expires: e.target.value } : x)) })}
                />
                <button
                  type="button"
                  aria-label={t("Remove vaccine")}
                  className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-300 disabled:cursor-not-allowed disabled:opacity-40"
                  onClick={() => setForm({ ...form, vaccines: (form.vaccines ?? []).filter((_, j) => j !== i) })}
                >
                  {t("Remove")}
                </button>
              </div>
            ))}
            <div className="flex flex-wrap gap-1.5">
              {((only ?? form.species) === "cat" ? CAT_VACCINES : DOG_VACCINES)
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
                {t("+ Other")}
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
          <label className={label}>{t("Notes")}</label>
          <textarea className={input} rows={2} value={form.notes ?? ""} onChange={set("notes")} />
        </div>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{t(error)}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className={primary} onClick={save} disabled={busy}>
          {busy ? t("Saving…") : t("Save pet")}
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
          {t("Cancel")}
        </button>
        {pet.id && (
          <button type="button" className="ml-auto text-sm text-red-600" onClick={remove} disabled={busy}>
            {t("Remove pet")}
          </button>
        )}
      </div>
    </div>
  );
}

/* =====================================================
   Pet care: difficulty, groom time, health (saved on tap)
===================================================== */

const DIFFICULTY: { id: Difficulty; label: string; on: string }[] = [
  { id: "easy", label: "Easy", on: "bg-emerald-500 border-emerald-600" },
  { id: "medium", label: "Medium", on: "bg-amber-400 border-amber-500" },
  { id: "hard", label: "Hard", on: "bg-red-500 border-red-600" },
];

const GROOM_TIMES = Array.from({ length: 32 }, (_, i) => (i + 1) * 15); // 15 min .. 8 h

function minutesText(m: number) {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return [h ? `${h} h` : "", r ? `${r} min` : ""].filter(Boolean).join(" ");
}

function PetCare({ pet, api }: { pet: Pet; api: Api }) {
  const t = useT();
  const [difficulty, setDifficulty] = useState<Difficulty | null>(pet.difficulty ?? null);
  const [minutes, setMinutes] = useState<number | null>(pet.groom_minutes ?? null);
  const [minutesAt, setMinutesAt] = useState<string | null>(pet.groom_minutes_at ?? null);
  const [health, setHealth] = useState(Boolean(pet.health_issues));
  const [notes, setNotes] = useState(pet.health_notes ?? "");
  const [savedNotes, setSavedNotes] = useState(pet.health_notes ?? "");
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function save(patch: Record<string, unknown>, undo: () => void) {
    setStatus(null);
    try {
      await api("POST", "", { action: "updatePetCare", id: pet.id, ...patch });
      setStatus({ tone: "ok", text: t("Saved") });
      setTimeout(() => setStatus((s) => (s?.tone === "ok" ? null : s)), 1500);
    } catch (e) {
      undo();
      setStatus({ tone: "error", text: e instanceof Error ? e.message : "Couldn't save." });
    }
  }

  const pickDifficulty = (d: Difficulty) => {
    const before = difficulty;
    const next = difficulty === d ? null : d; // tap again to clear
    setDifficulty(next);
    save({ difficulty: next }, () => setDifficulty(before));
  };

  return (
    <div className="mt-3 space-y-3 rounded-lg border border-gray-100 bg-gray-50 p-3 text-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        {/* Difficulty: three squares, grey until the groomer picks one */}
        <div>
          <p className="mb-1 text-xs font-medium text-gray-500">{t("Groom difficulty")}</p>
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label={t("Groom difficulty for {name}", { name: pet.name })}>
            {DIFFICULTY.map((d) => {
              const on = difficulty === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  title={on ? t("{level} (tap to clear)", { level: t(d.label) }) : t(d.label)}
                  onClick={() => pickDifficulty(d.id)}
                  className={`h-7 w-7 rounded-md border-2 transition ${on ? d.on : "border-gray-300 bg-gray-200 hover:bg-gray-300"}`}
                >
                  <span className="sr-only">{t(d.label)}</span>
                </button>
              );
            })}
            <span className={`ml-2 font-semibold ${difficulty === "hard" ? "text-red-600" : difficulty === "medium" ? "text-amber-600" : difficulty === "easy" ? "text-emerald-700" : "text-gray-400"}`}>
              {t(DIFFICULTY.find((d) => d.id === difficulty)?.label ?? "Not rated")}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-gray-400">{t("Green easy · yellow medium · red hard")}</p>
        </div>

        {/* Groom time: update it after a visit */}
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500" htmlFor={`groom-time-${pet.id}`}>
            {t("Groom time")}
          </label>
          <select
            id={`groom-time-${pet.id}`}
            className="w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm"
            value={minutes ?? ""}
            onChange={(e) => {
              const before = [minutes, minutesAt] as const;
              const next = e.target.value ? Number(e.target.value) : null;
              setMinutes(next);
              setMinutesAt(next ? new Date().toISOString() : null);
              save({ groomMinutes: next }, () => {
                setMinutes(before[0]);
                setMinutesAt(before[1]);
              });
            }}
          >
            <option value="">{t("Not set")}</option>
            {Array.from(new Set([...GROOM_TIMES, ...(minutes ? [minutes] : [])]))
              .sort((a, b) => a - b)
              .map((m) => (
                <option key={m} value={m}>
                  {minutesText(m)}
                </option>
              ))}
          </select>
          <p className="mt-1 text-[11px] text-gray-400">
            {minutesAt ? t("Updated {date}. Change it after a visit.", { date: formatDay(minutesAt) }) : t("How long this pet's groom takes. Update it after a visit.")}
          </p>
        </div>
      </div>

      {/* Known health issues: off by default; on shows a note */}
      <div>
        <label className="flex cursor-pointer items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={health}
            onClick={() => {
              const next = !health;
              setHealth(next);
              save({ healthIssues: next }, () => setHealth(!next));
            }}
            className={`relative h-5 w-9 shrink-0 rounded-full transition ${health ? "bg-red-500" : "bg-gray-300"}`}
          >
            <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${health ? "left-[18px]" : "left-0.5"}`} />
          </button>
          <span className={`font-medium ${health ? "text-red-700" : "text-gray-700"}`}>{t("Known health issues")}</span>
        </label>
        {health && (
          <>
            <textarea
              className="mt-2 w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm focus:border-red-400 focus:outline-none"
              rows={2}
              maxLength={2000}
              placeholder={t("e.g. Heart murmur, keep sessions short. Sensitive skin on the back legs.")}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={() => {
                if (notes === savedNotes) return;
                const before = savedNotes;
                setSavedNotes(notes);
                save({ healthNotes: notes }, () => setSavedNotes(before));
              }}
            />
            {notes !== savedNotes && <p className="text-[11px] text-gray-400">{t("Saves when you click outside the box.")}</p>}
          </>
        )}
      </div>

      {status && (
        <p className={`text-xs ${status.tone === "ok" ? "text-emerald-700" : "text-red-600"}`}>
          {status.tone === "ok" ? "✓ " : ""}
          {status.text}
        </p>
      )}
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
  onChanged,
  care = null,
}: {
  care?: ReturnType<typeof petCareFrom>;
  owner?: Owner;
  visit: Visit;
  api: Api;
  timeZone?: string;
  depositEnabled?: boolean;
  upcoming?: boolean;
  onChanged?: () => void;
}) {
  const t = useT();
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
          {upcoming && <PetCareBadges care={care} />}
          <BringItems items={visit.shopItems} />
          {visit.agreementAt && (
            <p className="text-xs text-emerald-700">✓ {t("Agreed to your policy on {date}", { date: formatDay(visit.agreementAt, timeZone) })}</p>
          )}
          {visit.location && (
            <p className="text-sm text-gray-500">
              📍{" "}
              <a
                className="underline hover:text-gray-800"
                href={mapsUrl(visit.location)}
                target="_blank"
                rel="noreferrer"
              >
                {visit.location}
              </a>
              {visit.travelFee && <span> · {t("travel fee")} {visit.travelFee}</span>}
            </p>
          )}
        </div>
        {!upcoming && (
          <select
            aria-label={t("Visit status")}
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
            <option value="confirmed">{t("Not marked")}</option>
            <option value="done">{t("Done")}</option>
            <option value="no_show">{t("No-show")}</option>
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
          {depositPaid ? t("Deposit paid") : t("Deposit not paid yet")}
        </label>
      )}
      <textarea
        className={`${input} mt-3`}
        rows={2}
        placeholder={t("Visit notes, e.g. used #7 blade, nervous with dryer")}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => note !== savedNote && update({ note })}
      />
      {note !== savedNote && <p className="mt-1 text-xs text-gray-400">{t("Saves when you click outside the box.")}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      {/* Past visits: get paid (pay link / QR, tips) or charge a no-show fee */}
      {owner && !upcoming && (
        <PaymentControl siteId={owner.siteId} editToken={owner.editToken} eventUID={visit.eventUID} noShow={status === "no_show"} />
      )}
      {/* Upcoming visits: cancel (or approve the client's request) */}
      {owner && upcoming && (
        <CancelAppointment
          siteId={owner.siteId}
          editToken={owner.editToken}
          eventUID={visit.eventUID}
          what={`${visit.service}${visit.petName ? ` ${t("for")} ${visit.petName}` : ""}, ${formatWhen(visit.appointmentAt, timeZone)}`}
          cancelRequest={visit.cancelRequested ? { note: null } : null}
          onCancelled={() => onChanged?.()}
        />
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
