"use client";

import { useCallback, useEffect, useState } from "react";

import OwnerVerify from "./OwnerVerify";
import NotifyButtons from "./NotifyButtons";
import RepeatControl from "./RepeatControl";
import TextButtons from "./TextButtons";
import WaitlistSection from "./WaitlistSection";
import PaymentControl from "./PaymentControl";
import CancelAppointment from "./CancelAppointment";
import PetCareBadges from "./PetCareBadges";
import BringItems from "./BringItems";
import CalendarView from "./CalendarView";
import { shownEmail } from "@/app/lib/clientIdentity";
import OwnerBookingForm from "./OwnerBookingForm";
import { rich, useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerHour, ownerLocale, ownerText, ownerTime, type OwnerLanguage } from "@/app/lib/i18n/owner";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { directionsUrl } from "@/app/lib/mobileService";
import { linesTotal, type ShopLine } from "@/app/lib/shop";
import type { PetCare } from "@/app/lib/petCare";
import { PET_TYPE_ICON, type PetType } from "@/app/lib/petType";

/*
 * Upcoming tab in the website editor: confirmed appointments that
 * haven't finished, soonest first, with service + travel = total (before
 * tax). Finished appointments, and ones marked done / no-show in
 * Clients, drop off. Data: /api/site/{siteId}/upcoming.
 *
 * Views: List, or the built-in calendar (CalendarView): Day, Week, Month,
 * past visits included. Teams (app/lib/staff.ts): each visit shows its
 * groomer (and colour) and can be moved to another one; filter by groomer.
 */

type Appointment = {
  eventUID: string;
  start: string;
  end: string;
  date: string;
  time: string;
  endTime: string;
  inProgress: boolean;
  service: string;
  durationMinutes: number;
  clientName: string | null;
  clientEmail: string;
  phone: string | null;
  petName: string | null;
  vaccineAlert?: { level: "expired" | "soon"; text: string } | null;
  petType: PetType;
  location: string | null;
  servicePrice: number | null;
  servicePriceText: string | null;
  priceApproximate: boolean;
  travelFee: number | null;
  total: number | null;
  depositPaid: boolean;
  seriesId?: string | null;
  recurrenceWeeks?: number | null;
  cancelRequest?: { at: string; note: string | null } | null;
  petCare?: PetCare | null;
  shopItems?: ShopLine[];
  staffId?: string;
};

type Groomer = { id: string; name: string; color: string };

type Upcoming = {
  currency: string;
  timeZone: string | null;
  appointments: Appointment[];
  total: number;
  missingPrices: number;
  groomers?: Groomer[];
};

const secondary =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50";


/* The groomer's language for the date and time helpers below (set by the component on each render). */
let LANG: OwnerLanguage = "en";

function displayTime(time: string) {
  return ownerTime(time, LANG);
}

function dayHeading(date: string, today: string, tomorrow: string) {
  if (date === today) return ownerText(LANG, "Today");
  if (date === tomorrow) return ownerText(LANG, "Tomorrow");
  return new Date(`${date}T12:00:00Z`).toLocaleDateString(ownerLocale(LANG), {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function localToday(timeZone: string | null, offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  try {
    return d.toLocaleDateString("en-CA", timeZone ? { timeZone } : undefined); // YYYY-MM-DD
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export default function UpcomingPanel({
  siteId,
  editToken,
  onClose,
  onOpenClient,
  rebookWeeks = 6,
  businessName = "Your groomer",
  customer,
  bookMode = false,
}: {
  customer?: CustomerConfig; // + New appointment (services, team, messages)
  /* "📅 Book client" (editor toolbar / home-screen shortcut): opens on the form. */
  bookMode?: boolean;
  rebookWeeks?: number;
  businessName?: string;
  siteId: string;
  editToken: string;
  onClose: () => void;
  onOpenClient?: (email: string) => void;
}) {
  const [data, setData] = useState<Upcoming | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [needsVerify, setNeedsVerify] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/upcoming`, {
        headers: { "x-edit-token": editToken },
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (json?.code === "OWNER_VERIFICATION_REQUIRED") {
        setNeedsVerify(true);
        return;
      }
      if (!res.ok) throw new Error(json?.error || "Couldn't load your appointments.");
      setNeedsVerify(false);
      setData(json as Upcoming);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your appointments.");
    } finally {
      setLoading(false);
    }
  }, [siteId, editToken]);

  useEffect(() => {
    load();
  }, [load]);

  // Drop appointments as they finish, without reloading.
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Team: filter by groomer, list or day view, move a visit to another groomer.
  const groomers = data?.groomers ?? [];
  const team = groomers.length > 1;
  const [only, setOnly] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "day" | "week" | "month">("list");
  const [reloadKey, setReloadKey] = useState(0);
  // + New appointment (the owner books a client themselves).
  const [adding, setAdding] = useState(bookMode);
  const [formKey, setFormKey] = useState(0); // a fresh form after each booking (book mode)
  const [editing, setEditing] = useState<string | null>(null); // the appointment being changed
  const [notice, setNotice] = useState("");
  const t = useT();
  LANG = useOwnerLanguage();
  const [moving, setMoving] = useState<string | null>(null);
  async function assign(eventUID: string, staffId: string, force = false) {
    setMoving(eventUID);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ action: "assign", eventUID, staffId, force }),
      });
      const json = await res.json().catch(() => null);
      if (json?.code === "GROOMER_BUSY" && !force) {
        if (window.confirm(`${json.error} Give them this visit anyway?`)) return assign(eventUID, staffId, true);
        return;
      }
      if (!res.ok) throw new Error(json?.error || "Couldn't change the groomer.");
      setData((d) => d && { ...d, appointments: d.appointments.map((a) => (a.eventUID === eventUID ? { ...a, staffId } : a)) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't change the groomer.");
    } finally {
      setMoving(null);
    }
  }

  const money = (n: number) => `${data?.currency ?? "$"}${n.toFixed(2)}`;
  const now = Date.now();
  const list = (data?.appointments ?? []).filter((a) => new Date(a.end).getTime() > now && (!team || !only || a.staffId === only));
  const refresh = () => {
    load();
    setReloadKey((k) => k + 1);
  };
  const total = Math.round(list.reduce((s, a) => s + (a.total ?? 0), 0) * 100) / 100;
  const missing = list.filter((a) => a.total === null).length;

  const today = localToday(data?.timeZone ?? null);
  const tomorrow = localToday(data?.timeZone ?? null, 1);
  const days: { date: string; items: Appointment[] }[] = [];
  for (const a of list) {
    const last = days[days.length - 1];
    if (last && last.date === a.date) last.items.push(a);
    else days.push({ date: a.date, items: [a] });
  }

  return (
    <div className="fixed inset-0 z-[10000] flex flex-col bg-gray-50" role="dialog" aria-modal="true" aria-label={t("Upcoming appointments")}>
      <header className="flex items-center justify-between border-b bg-white px-5 py-3">
        <h2 className="text-lg font-semibold">{bookMode ? t("📅 Book a client") : t("Upcoming appointments")}</h2>
        <div className="flex items-center gap-2">
          {!needsVerify && (
            <button type="button" onClick={refresh} className={secondary}>
              {t("Refresh")}
            </button>
          )}
          <button type="button" onClick={onClose} className={secondary}>
            {t("Close")}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className={`mx-auto p-5 ${view === "week" || view === "month" ? "max-w-5xl" : "max-w-3xl"}`}>
          {needsVerify ? (
            <OwnerVerify siteId={siteId} onVerified={load} />
          ) : (
            <>
              {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{t(error)}</p>}

              {data && (
                <div className="mb-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border bg-white p-4">
                    <p className="text-sm text-gray-500">{t("Confirmed appointments")}</p>
                    <p className="text-2xl font-bold text-gray-900">{list.length}</p>
                  </div>
                  <div className="rounded-2xl border bg-white p-4">
                    <p className="text-sm text-gray-500">{t("Expected total (before tax)")}</p>
                    <p className="text-2xl font-bold text-teal-700">{money(total)}</p>
                    {missing > 0 && (
                      <p className="mt-1 text-xs text-amber-700">
                        {missing === 1 ? t("1 appointment has no price in your price list and isn't counted.") : t("{n} appointments have no price in your price list and aren't counted.", { n: missing })}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {notice && (
                <p className="mb-4 flex items-start justify-between gap-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
                  <span>{t(notice)}</span>
                  <button type="button" onClick={() => setNotice("")} aria-label={t("Dismiss")} className="text-emerald-700">
                    ✕
                  </button>
                </p>
              )}

              {bookMode && <PhoneShortcut />}

              {data && customer && (
                <div className="mb-4">
                  {adding ? (
                    <OwnerBookingForm
                      key={formKey}
                      siteId={siteId}
                      editToken={editToken}
                      customer={customer}
                      onOpenClient={onOpenClient}
                      groomers={groomers.length ? groomers : [{ id: "owner", name: businessName }]}
                      onCancel={() => (bookMode ? onClose() : setAdding(false))}
                      onDone={(message) => {
                        // Book mode: straight to a fresh form for the next client.
                        if (bookMode) setFormKey((k) => k + 1);
                        else setAdding(false);
                        setNotice(message);
                        refresh();
                      }}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setNotice("");
                        setAdding(true);
                      }}
                      className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                      {t("+ New appointment")}
                    </button>
                  )}
                </div>
              )}

              {data && (
                <div className="mb-5 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-full border bg-white p-0.5 text-sm">
                      {(["list", "day", "week", "month"] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          aria-pressed={view === v}
                          onClick={() => setView(v)}
                          className={`rounded-full px-3 py-1 font-medium ${view === v ? "bg-slate-900 text-white" : "text-gray-700"}`}
                        >
                          {t(v === "list" ? "List" : v === "day" ? "Day" : v === "week" ? "Week" : "Month")}
                        </button>
                      ))}
                    </div>
                    {team && (
                      <>
                        <button
                          type="button"
                          aria-pressed={!only}
                          onClick={() => setOnly(null)}
                          className={`rounded-full border px-3 py-1 text-sm ${!only ? "border-slate-900 bg-slate-900 text-white" : "bg-white"}`}
                        >
                          {t("Everyone")}
                        </button>
                        {groomers.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            aria-pressed={only === g.id}
                            onClick={() => setOnly(only === g.id ? null : g.id)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${only === g.id ? "border-slate-900 bg-slate-900 text-white" : "bg-white"}`}
                          >
                            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                            {g.name}
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                  {view !== "list" && (
                    <CalendarView
                      siteId={siteId}
                      editToken={editToken}
                      mode={view}
                      today={today}
                      only={team ? only : null}
                      reloadKey={reloadKey}
                      onPickDay={() => setView("day")}
                      onOpenInList={(uid) => {
                        setView("list");
                        setOnly(null);
                        setTimeout(() => document.getElementById(`appt-${uid}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
                      }}
                      onOpenClient={onOpenClient}
                    />
                  )}
                </div>
              )}

              {loading && !data && <p className="text-sm text-gray-500">{t("Loading…")}</p>}

              {data && view === "list" && list.length === 0 && (
                <p className="rounded-xl border bg-white p-6 text-center text-sm text-gray-500">
                  {t("No upcoming appointments. Confirmed bookings will show up here.")}
                </p>
              )}

              <div className={`space-y-6 ${view !== "list" ? "hidden" : ""}`}>
                {days.map((day) => (
                  <section key={day.date}>
                    <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
                      {dayHeading(day.date, today, tomorrow)}
                    </h3>
                    <ul className="space-y-2">
                      {day.items.map((a) => (
                        <li key={a.eventUID} id={`appt-${a.eventUID}`} className="scroll-mt-24 rounded-xl border bg-white p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-teal-700">
                                {displayTime(a.time)} – {displayTime(a.endTime)}
                                {a.inProgress && (
                                  <span className="ml-2 rounded-full bg-teal-100 px-2 py-0.5 text-xs font-semibold text-teal-800">
                                    {t("In progress")}
                                  </span>
                                )}
                                {a.cancelRequest && (
                                  <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                                    {t("Asked to cancel")}
                                  </span>
                                )}
                              </p>
                              <p className="mt-0.5 text-base font-semibold text-gray-900">{a.service}</p>
                              <p className="text-sm text-gray-800">
                                {a.clientName || shownEmail(a.clientEmail) || a.phone}
                                {a.petName && (
                                  <span className="text-gray-500">
                                    {" "}
                                    · {PET_TYPE_ICON[a.petType]} {a.petName}
                                  </span>
                                )}
                              </p>
                              {a.location && <p className="mt-0.5 truncate text-xs text-gray-500">📍 {a.location}</p>}
                              {team && (
                                <label className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-gray-600">
                                  <span
                                    aria-hidden="true"
                                    className="h-2.5 w-2.5 rounded-full"
                                    style={{ backgroundColor: groomers.find((g) => g.id === a.staffId)?.color ?? groomers[0].color }}
                                  />
                                  <span className="sr-only">{t("Groomer")}</span>
                                  <select
                                    value={a.staffId ?? groomers[0].id}
                                    disabled={moving === a.eventUID}
                                    onChange={(e) => assign(a.eventUID, e.target.value)}
                                    className="rounded-md border bg-white px-1.5 py-0.5 text-xs"
                                  >
                                    {groomers.map((g) => (
                                      <option key={g.id} value={g.id}>
                                        {g.name}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              )}
                              <PetCareBadges care={a.petCare} />
                              <BringItems items={a.shopItems} currency={data?.currency} />
                              {a.vaccineAlert && (
                                <p className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${a.vaccineAlert.level === "expired" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                                  💉 {a.vaccineAlert.text}
                                </p>
                              )}
                            </div>

                            <div className="text-right text-sm">
                              {a.total !== null ? (
                                <>
                                  <p className="text-lg font-bold text-gray-900">
                                    {a.priceApproximate ? t("from") + " " : ""}
                                    {money(a.total)}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {t("Service")} {money(a.servicePrice ?? 0)}
                                    {a.travelFee ? ` + ${t("travel")} ${money(a.travelFee)}` : ""}
                                    {a.shopItems?.length ? ` + ${t("items")} ${money(linesTotal(a.shopItems))}` : ""}
                                  </p>
                                </>
                              ) : (
                                <p className="text-xs text-amber-700">
                                  {t("No price set")}
                                  {a.travelFee ? ` · ${t("travel")} ${money(a.travelFee)}` : ""}
                                </p>
                              )}
                              {a.depositPaid && <p className="mt-1 text-xs font-medium text-emerald-700">{t("Deposit paid")}</p>}
                            </div>
                          </div>

                          {/* Today: take payment (pay link / QR in the van, tips) */}
                          {(a.inProgress || a.date === today) && (
                            <PaymentControl siteId={siteId} editToken={editToken} eventUID={a.eventUID} />
                          )}

                          {/* Repeat every N weeks (recurring appointments) */}
                          {/* Text the client from the groomer's own phone */}
                          <TextButtons
                            phone={a.phone}
                            business={businessName}
                            clientName={a.clientName}
                            petName={a.petName}
                            time={a.time}
                            compact
                          />

                          <RepeatControl
                            siteId={siteId}
                            editToken={editToken}
                            eventUID={a.eventUID}
                            seriesId={a.seriesId ?? null}
                            recurrenceWeeks={a.recurrenceWeeks ?? null}
                            defaultWeeks={rebookWeeks}
                            onChanged={load}
                          />

                          {/* Today's mobile visits: tell the client you're on the way / late */}
                          {a.location && a.date === today && (
                            <div className="mt-3">
                              <NotifyButtons siteId={siteId} editToken={editToken} eventUID={a.eventUID} compact />
                            </div>
                          )}

                          <div className="mt-3 flex flex-wrap gap-2 text-sm">
                            {a.location && (
                              <a
                                className="font-semibold text-teal-700 hover:underline"
                                href={directionsUrl(a.location)}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {t("Directions")}
                              </a>
                            )}
                            {a.phone && (
                              <a className="font-semibold text-teal-700 hover:underline" href={`tel:${a.phone.replace(/[^\d+]/g, "")}`}>
                                {t("Call")}
                              </a>
                            )}
                            {shownEmail(a.clientEmail) && (
                              <a className="font-semibold text-teal-700 hover:underline" href={`mailto:${a.clientEmail}`}>
                                {t("Email")}
                              </a>
                            )}
                            {onOpenClient && (
                              <button
                                type="button"
                                className="font-semibold text-teal-700 hover:underline"
                                onClick={() => onOpenClient(a.clientEmail)}
                              >
                                {t("Client profile")}
                              </button>
                            )}
                          </div>

                          {/* Change the time, service, groomer or details: everything scheduled moves with it. */}
                          {!a.inProgress && customer && (
                            editing === a.eventUID ? (
                              <div className="mt-3">
                                <OwnerBookingForm
                                  siteId={siteId}
                                  editToken={editToken}
                                  customer={customer}
                                  groomers={groomers.length ? groomers : [{ id: "owner", name: businessName }]}
                                  existing={{
                                    eventUID: a.eventUID,
                                    service: a.service,
                                    date: a.date,
                                    time: a.time,
                                    staffId: a.staffId ?? null,
                                    clientName: a.clientName,
                                    clientEmail: a.clientEmail,
                                    phone: a.phone,
                                    petName: a.petName,
                                    petType: a.petType,
                                    location: a.location,
                                  }}
                                  onCancel={() => setEditing(null)}
                                  onDone={(message) => {
                                    setEditing(null);
                                    setNotice(message);
                                    refresh();
                                  }}
                                />
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setEditing(a.eventUID)}
                                className="mt-3 me-2 rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                              >
                                {t("✏️ Change")}
                              </button>
                            )
                          )}
                          {!a.inProgress && (
                            <CancelAppointment
                              siteId={siteId}
                              editToken={editToken}
                              eventUID={a.eventUID}
                              what={`${a.service}${a.petName ? ` ${t("for")} ${a.petName}` : ""},  ${dayHeading(a.date, today, tomorrow)} ${displayTime(a.time)}`}
                              cancelRequest={a.cancelRequest ?? null}
                              onCancelled={load}
                            />
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>

              {data && <WaitlistSection siteId={siteId} editToken={editToken} />}

              {data && list.length > 0 && (
                <p className="mt-6 text-xs text-gray-500">
                  {t("Totals are your listed service price plus the travel fee, before tax. “From” prices count as their lowest amount. Appointments leave this list when they end, or when you mark them done or no-show in Clients.")}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/*
 * Book mode: put the booking screen on the phone's home screen. It's this
 * editor link with ?book=1 (the private edit link + the emailed code, as
 * always), which opens straight on the booking form.
 */
function PhoneShortcut() {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const link = (() => {
    if (typeof window === "undefined") return "";
    const u = new URL(window.location.href);
    u.searchParams.set("book", "1");
    return u.toString();
  })();
  return (
    <details className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-900">
      <summary className="cursor-pointer font-semibold">{t("📱 Put this booking screen on your phone")}</summary>
      <ol className="mt-2 list-decimal space-y-1 pl-5">
        <li>{t("Open this link on your phone (copy it, or email it to yourself).")}</li>
        <li>
          {rich(t("**iPhone:** tap Share → Add to Home Screen. **Android:** tap ⋮ → Add to Home screen."))}
        </li>
        <li>{t("One tap on the new icon opens this screen, ready to book.")}</li>
      </ol>
      <div className="mt-2 flex gap-2">
        <input readOnly value={link} className="min-w-0 flex-1 rounded-lg border border-indigo-200 bg-white p-2 text-xs" onFocus={(e) => e.target.select()} />
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(link).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="shrink-0 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white"
        >
          {copied ? t("✓ Copied") : t("Copy link")}
        </button>
      </div>
      <p className="mt-2 text-xs text-indigo-800">{t("It's your private edit link: keep it to yourself. Anyone with it still needs the code we email you.")}</p>
    </details>
  );
}
