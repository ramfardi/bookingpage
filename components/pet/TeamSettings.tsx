"use client";
import { useT } from "@/components/OwnerLanguage";

import { useCallback, useEffect, useState } from "react";
import type { ScheduleConfig, ScheduleDay } from "@/app/lib/customerConfig";
import type { Entitlements } from "@/app/lib/petPlans";
import { supabaseBrowser } from "@/app/lib/supabase-browser";
import TeamEarnings from "./TeamEarnings";
import TeamHours from "./TeamHours";
import OwnerVerify from "./OwnerVerify";
import { prepareOwnerPhoto } from "@/app/lib/ownerPhoto";
import {
  MAX_STAFF,
  STAFF_COLORS,
  STAFF_PRICE,
  STAFF_REPLY_PRICE,
  staffReplyPriceText,
  TIME_CLOCK,
  TRIAL_STAFF_SEATS,
  hourlyOn,
  newStaffId,
  staffPriceText,
  rateOn,
  type HourlyRate,
  type PayRate,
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
 * are kept but can't be booked until the plan has a seat for them. On a
 * paid Pro / Pro Plus plan the owner buys or drops seats here
 * (/api/billing/staff, prorated).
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
  siteId,
  editToken,
  onSeatsChange,
  staff,
  services,
  schedule,
  businessName,
  aboutPhoto,
  seats,
  locked,
  onUpgrade,
  onChange,
  hasProPlus = false,
}: {
  /* Pro Plus (texts): groomers' cells get their clients' replies. */
  hasProPlus?: boolean;
  siteId: string;
  editToken: string;
  onSeatsChange: (seats: number) => void; // after buying / dropping seats
  staff: StaffConfig | undefined;
  services: string[];
  schedule: ScheduleConfig | undefined;
  businessName: string;
  aboutPhoto?: string; // the About page photo, used for the owner unless they upload another
  seats: number;
  locked: boolean;
  onUpgrade: () => void;
  onChange: (next: StaffConfig) => void;
}) {
  const t = useT();
  const team: StaffConfig = staff ?? { members: [] };
  const visible = team.members.filter((m) => !m.hidden);
  const removed = team.members.filter((m) => m.hidden);
  const step = schedule?.intervalMinutes && schedule.intervalMinutes > 0 ? schedule.intervalMinutes : 30;
  const [open, setOpen] = useState<string | null>(null);

  // Each groomer's private "My day" link (for the saved team; needs the owner session).
  const [links, setLinks] = useState<Record<string, string> | null>(null);
  const [linksNeedVerify, setLinksNeedVerify] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const loadLinks = useCallback(async () => {
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/staff-links`, {
        headers: { "x-edit-token": editToken },
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (json?.code === "OWNER_VERIFICATION_REQUIRED") return setLinksNeedVerify(true);
      if (res.ok) {
        setLinksNeedVerify(false);
        setLinks(json.links ?? {});
      }
    } catch {
      // Offline: no links shown.
    }
  }, [siteId, editToken]);
  useEffect(() => {
    if (!locked && visible.length) loadLinks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked, loadLinks]);

  // Plan details (paid or free start) for the seat controls.
  const [plan, setPlan] = useState<Pick<Entitlements, "source" | "plan" | "staffSeats"> | null>(null);
  const [busy, setBusy] = useState(false);
  const [seatError, setSeatError] = useState("");
  // Seat changes need the emailed code (subscription): shown inline, then retried.
  const [seatVerify, setSeatVerify] = useState<(() => void) | null>(null);
  const loadPlan = useCallback(async () => {
    try {
      const res = await fetch(`/api/billing/status?site=${encodeURIComponent(siteId)}`, {
        headers: { "x-edit-token": editToken },
        cache: "no-store",
      });
      if (res.ok) setPlan(await res.json());
    } catch {
      // Offline: no seat controls.
    }
  }, [siteId, editToken]);
  useEffect(() => {
    if (!locked) loadPlan();
  }, [locked, loadPlan]);

  const paid = plan?.source === "subscription" && (plan.plan === "pro" || plan.plan === "proplus");
  async function setSeats(next: number) {
    setBusy(true);
    setSeatError("");
    try {
      const res = await fetch("/api/billing/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ siteId, seats: next }),
      });
      const json = await res.json().catch(() => null);
      if (json?.code === "OWNER_VERIFICATION_REQUIRED") {
        setSeatVerify(() => () => setSeats(next));
        return;
      }
      if (!res.ok) throw new Error(json?.error || t("Couldn't change your seats."));
      onSeatsChange(next);
      await loadPlan();
    } catch (e) {
      setSeatError(e instanceof Error ? e.message : "Couldn't change your seats.");
    } finally {
      setBusy(false);
    }
  }
  // $8 seats on Pro Plus with "groomers can reply", else $5.
  const replySeats = plan?.plan === "proplus" && team.groomerReplies === true;
  const seatPrice = replySeats ? STAFF_REPLY_PRICE : STAFF_PRICE;
  const money = (n: number) => `$${(n * seatPrice).toFixed(2).replace(/\.00$/, "")}`;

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
          {t("👥 Team")} <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">{t("Pro 🔒")}</span>
        </h3>
        <p className="mt-1 text-sm text-gray-600">
          {t("Add the groomers who work with you. Clients pick a groomer (or anyone available) and each groomer has their own hours and calendar.")}
        </p>
        <button type="button" onClick={onUpgrade} className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
          {t("Upgrade to Pro to add your team")}
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border bg-white p-4">
        <h3 className="font-medium">{t("👥 Team")}</h3>
        <p className="mt-1 text-sm text-gray-600">
          {t("The first card is you, the owner. Below it, add the groomers who work for you: each one gets their own hours and calendar, and clients can choose who grooms their pet. Working solo? Leave your team empty.")}
        </p>
        <p className="mt-3 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">
          {t(seats === 1 ? "{used} of 1 groomer seat used (you're not counted)." : "{used} of {n} groomer seats used (you're not counted).", { used: visible.length, n: seats })}
          {visible.length > seats && " " + t("Groomers past your seats are saved but can't be booked yet.")}
          {plan?.source === "trial" &&
            " " + t("Free during your free start (up to {n}). On Pro, each groomer is {price}/month.", { n: TRIAL_STAFF_SEATS, price: staffPriceText() })}
          {paid && " " + t("You pay {price}/month per groomer.", { price: replySeats ? staffReplyPriceText() : staffPriceText() })}
        </p>
        {paid && visible.length > seats && (
          <button
            type="button"
            disabled={busy || visible.length > MAX_STAFF}
            onClick={() => {
              const more = visible.length - seats;
              if (window.confirm(t(more === 1 ? "Add 1 seat for +{price}/month? You pay only for the rest of this month now (prorated)." : "Add {n} seats for +{price}/month? You pay only for the rest of this month now (prorated).", { n: more, price: money(more) }))) setSeats(visible.length);
            }}
            className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? t("Saving…") : t(visible.length - seats === 1 ? "Add 1 seat (+{price}/month)" : "Add {n} seats (+{price}/month)", { n: visible.length - seats, price: money(visible.length - seats) })}
          </button>
        )}
        {paid && visible.length < seats && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              const fewer = seats - visible.length;
              if (window.confirm(t(fewer === 1 ? "Remove 1 unused seat? You save {price}/month (credited, prorated)." : "Remove {n} unused seats? You save {price}/month (credited, prorated).", { n: fewer, price: money(fewer) }))) setSeats(visible.length);
            }}
            className="mt-3 rounded-xl border px-4 py-2 text-sm font-semibold text-gray-800 disabled:opacity-60"
          >
            {busy ? t("Saving…") : t(seats - visible.length === 1 ? "Remove 1 unused seat (−{price}/month)" : "Remove {n} unused seats (−{price}/month)", { n: seats - visible.length, price: money(seats - visible.length) })}
          </button>
        )}
        {seatError && <p className="mt-2 text-sm text-red-700">{t(seatError)}</p>}
        {seatVerify && (
          <OwnerVerify
            siteId={siteId}
            title={t("Confirm it's you")}
            reason={t("Changes to your subscription need a quick check, so no one else can change it with your edit link.")}
            onVerified={() => {
              const retry = seatVerify;
              setSeatVerify(null);
              retry();
            }}
          />
        )}
      </div>

      {/* ---------- The owner ---------- */}
      <div className="rounded-2xl border-2 border-teal-600 bg-white p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">{t("Owner")}</p>
        <h4 className="font-medium">{t("You ({name})", { name: team.ownerName?.trim() || businessName || t("the owner") })}</h4>
        <div className="mt-3 flex items-center gap-3">
          {team.ownerPhoto || aboutPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={team.ownerPhoto || aboutPhoto} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
          ) : (
            <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-700 text-lg font-semibold text-white">
              {(team.ownerName?.trim() || businessName || "?").charAt(0).toUpperCase()}
            </span>
          )}
          <p className="text-xs text-gray-600">
            {team.ownerPhoto
              ? t("Your own photo for booking.") : aboutPhoto ? t("Using your About page photo. Upload another to use a different one for booking.") : t("No photo yet: add one here or on the About tab.")}
          </p>
        </div>
        <div className="mt-2">
          <PhotoPicker photo={team.ownerPhoto} onChange={(ownerPhoto) => set({ ownerPhoto })} />
        </div>
        <label className="mt-3 block text-sm font-medium text-gray-700">
          {t("Your name as clients see it")}
          <input
            type="text"
            value={team.ownerName ?? ""}
            placeholder={businessName || t("Your name")}
            maxLength={60}
            onChange={(e) => set({ ownerName: e.target.value })}
            className="mt-1 w-full rounded-xl border p-2.5"
          />
        </label>
        <ServicesPicker services={services} value={team.ownerServices} onChange={(ownerServices) => set({ ownerServices })} />
        <p className="mt-3 text-xs text-gray-500">{t("Your hours are the business hours (Schedule tab).")}</p>
        {visible.length > 0 && (
          <label className="mt-3 flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={team.ownerBookable !== false}
              onChange={(e) => set({ ownerBookable: e.target.checked ? undefined : false })}
            />
            <span>
              <span className="font-medium text-gray-900">{t("I take bookings myself")}</span>
              <span className="block text-gray-600">
                {t("Untick if you only manage the salon: clients then book your team only. Visits from removed groomers still come to you.")}
              </span>
            </span>
          </label>
        )}
      </div>

      {visible.length > 0 && <h4 className="px-1 pt-2 font-medium text-gray-900">{t("Your team")}</h4>}

      {/* ---------- Groomers ---------- */}
      {visible.map((m, i) => {
        const bookable = i < seats;
        const expanded = open === m.id;
        return (
          <div key={m.id} className="rounded-2xl border bg-white p-4">
            <div className="flex items-center gap-3">
              {m.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.photo} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold text-white"
                  style={{ backgroundColor: m.color || STAFF_COLORS[(i + 1) % STAFF_COLORS.length] }}
                >
                  {m.name.trim().charAt(0).toUpperCase() || "?"}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{m.name.trim() || t("Groomer {n}", { n: i + 2 })}</p>
                <p className={`text-xs ${bookable ? "text-gray-500" : "text-amber-700"}`}>
                  {bookable ? (m.services?.length ? t(m.services.length === 1 ? "1 service" : "{n} services", { n: m.services.length }) : t("All services")) : t("Can't be booked: no seat left on your plan")}
                  {" · "}
                  {m.days ? t("Own hours") : t("Business hours")}
                </p>
              </div>
              <button type="button" onClick={() => setOpen(expanded ? null : m.id)} className="rounded-lg border px-3 py-1.5 text-sm">
                {expanded ? t("Done") : t("Edit")}
              </button>
            </div>

            {expanded && (
              <div className="mt-4 space-y-4 border-t pt-4">
                <label className="block text-sm font-medium text-gray-700">
                  {t("Name")}
                  <input
                    type="text"
                    value={m.name}
                    placeholder={t("e.g. Sam")}
                    maxLength={60}
                    onChange={(e) => setMember(m.id, { name: e.target.value })}
                    className="mt-1 w-full rounded-xl border p-2.5"
                  />
                </label>

                <PhotoPicker photo={m.photo} onChange={(photo) => setMember(m.id, { photo })} />

                <div>
                  <p className="text-sm font-medium text-gray-700">{t("Calendar colour")}</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {STAFF_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={t("Colour {c}", { c })}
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

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {t("Email")} <span className="font-normal text-gray-500">{t("(optional, for their morning email)")}</span>
                    <input
                      type="email"
                      value={m.email ?? ""}
                      placeholder="sam@example.com"
                      maxLength={200}
                      onChange={(e) => setMember(m.id, { email: e.target.value || undefined })}
                      className="mt-1 w-full rounded-xl border p-2.5"
                    />
                  </label>
                  <label className="mt-2 flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      disabled={!m.email}
                      checked={Boolean(m.email) && m.morningEmail !== false}
                      onChange={(e) => setMember(m.id, { morningEmail: e.target.checked ? undefined : false })}
                    />
                    {t("Email them their day every morning (only their visits)")}
                  </label>
                </div>

                {hasProPlus && (
                  <label className="block text-sm font-medium text-gray-700">
                    {t("Cell for their clients' text replies")} <span className="font-normal text-gray-500">{t("(private)")}</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={m.cell ?? ""}
                      placeholder="604 555 0100"
                      maxLength={20}
                      onChange={(e) => setMember(m.id, { cell: e.target.value || undefined })}
                      className="mt-1 w-full rounded-xl border p-2.5"
                    />
                    <span className="mt-1 block text-xs font-normal text-gray-500">
                      {t("🔒 Never on your website. When one of their clients answers a text, it's forwarded here.")}{" "}
                      {team.groomerReplies
                        ? t("They can answer by replying.") : t("They can't answer by replying: they call or text the client from their own phone (the forwarded text says so).")}
                    </span>
                  </label>
                )}

                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-sm font-medium text-gray-700">{t("Their private “My day” page")}</p>
                  <p className="mt-1 text-xs text-gray-600">
                    {t("Today's and tomorrow's visits with pet details, plus their earnings this month. No login: send them this link. They only see their own visits.")}
                  </p>
                  {linksNeedVerify ? (
                    <div className="mt-2">
                      <OwnerVerify siteId={siteId} onVerified={loadLinks} />
                    </div>
                  ) : links?.[m.id] ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <input readOnly value={links[m.id]} aria-label={t("My day link")} className="min-w-0 flex-1 rounded-lg border bg-white p-1.5 text-xs" />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(links[m.id]).then(() => {
                            setCopied(m.id);
                            setTimeout(() => setCopied(null), 2000);
                          });
                        }}
                        className="rounded-lg border bg-white px-3 py-1.5 text-xs font-semibold"
                      >
                        {copied === m.id ? t("Copied") : t("Copy")}
                      </button>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-gray-600">{t("Save your changes to get their link.")}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t("Make a new link? The old one stops working once you save."))) {
                        setMember(m.id, { linkVersion: (m.linkVersion ?? 0) + 1 });
                        setLinks((l) => (l ? Object.fromEntries(Object.entries(l).filter(([k]) => k !== m.id)) : l));
                      }
                    }}
                    className="mt-2 text-xs font-medium text-gray-700 underline"
                  >
                    {t("Reset link (if it was shared by mistake)")}
                  </button>
                </div>

                <PayEditor pay={m.pay} onChange={(pay) => setMember(m.id, { pay })} />

                <HourlyEditor hourly={m.hourly} onChange={(hourly) => setMember(m.id, { hourly })} />

                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(t("Remove {name}? Their upcoming appointments will show as yours.", { name: m.name.trim() || t("this groomer") }))) {
                      setMember(m.id, { hidden: true });
                      setOpen(null);
                    }
                  }}
                  className="text-sm font-medium text-red-700"
                >
                  {t("Remove from team")}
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
        {t("+ Add a groomer")}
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
            <span className="font-medium text-gray-900">{t("Clients choose their groomer")}</span>
            <span className="block text-gray-600">
              {t("Off: clients just pick a time and each request goes to a groomer who's free (closest one for mobile visits, otherwise the least busy that day).")}
            </span>
          </span>
        </label>
      )}

      {hasProPlus && visible.length > 0 && (
        <GroomerReplies
          siteId={siteId}
          editToken={editToken}
          team={team}
          paidSeats={paid ? seats : 0}
          onChange={(patch) => onChange({ ...team, ...patch })}
        />
      )}

      {visible.length > 0 && (
        <label className="flex items-start gap-3 rounded-2xl border bg-white p-4 text-sm">
          <input type="checkbox" className="mt-1" checked={team.showPhones === true} onChange={(e) => set({ showPhones: e.target.checked || undefined })} />
          <span>
            <span className="font-medium text-gray-900">{t("Groomers see clients' phone numbers")}</span>
            <span className="block text-gray-600">
              {t("On their “My day” page and morning email. Off: they see the address and pet details, but call through you.")}
            </span>
          </span>
        </label>
      )}

      {/* Clock in/out on: groomers clock in. Off: the owner enters hours for groomers paid by the hour. */}
      {(visible.length > 0 || removed.length > 0) && (TIME_CLOCK || team.members.some((m) => m.hourly?.length)) && (
        <TeamHours siteId={siteId} editToken={editToken} members={team.members} manual={!TIME_CLOCK} />
      )}

      {(visible.length > 0 || removed.length > 0) && <TeamEarnings siteId={siteId} editToken={editToken} />}

      {removed.length > 0 && (
        <details className="rounded-2xl border bg-white p-4 text-sm">
          <summary className="cursor-pointer font-medium">{t("Removed groomers")} ({removed.length})</summary>
          <ul className="mt-3 space-y-2">
            {removed.map((m) => (
              <li key={m.id} className="flex items-center justify-between">
                <span>{m.name.trim() || t("Unnamed groomer")}</span>
                <button
                  type="button"
                  disabled={visible.length >= MAX_STAFF}
                  onClick={() => setMember(m.id, { hidden: undefined })}
                  className="rounded-lg border px-3 py-1"
                >
                  {t("Bring back")}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

/* Optional groomer photo (shown on the booking page). Compressed in the browser, public "gallery" bucket. */
function PhotoPicker({ photo, onChange }: { photo?: string; onChange: (next: string | undefined) => void }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      const { blob, ext } = await prepareOwnerPhoto(file);
      const path = `staff/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabaseBrowser.storage
        .from("gallery")
        .upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
      if (uploadError) throw new Error("Upload failed. Please try again.");
      onChange(supabaseBrowser.storage.from("gallery").getPublicUrl(path).data.publicUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <p className="text-sm font-medium text-gray-700">
        {t("Photo")} <span className="font-normal text-gray-500">{t("(optional, shown when clients choose a groomer)")}</span>
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center rounded-lg border px-3 py-1.5 text-sm font-medium">
          {busy ? t("Optimizing…") : photo ? t("Change photo") : t("Upload photo")}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) upload(file);
            }}
          />
        </label>
        {photo && (
          <button type="button" onClick={() => onChange(undefined)} className="text-sm text-gray-600 underline">
            {t("Remove photo")}
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-sm text-red-700">{t(error)}</p>}
    </div>
  );
}

/*
 * Commission history: "50% from Jan 1". A new rate starts on its date;
 * earlier visits keep the rate they had (earnings never change backwards).
 */
function PayEditor({ pay, onChange }: { pay: PayRate[] | undefined; onChange: (next: PayRate[] | undefined) => void }) {
  const t = useT();
  const list = [...(pay ?? [])].sort((a, b) => a.from.localeCompare(b.from));
  const todayIso = new Date().toLocaleDateString("en-CA");
  const [from, setFrom] = useState(todayIso);
  const [percent, setPercent] = useState("");
  const current = rateOn(list, todayIso);
  const add = () => {
    const p = Math.round(Number(percent) * 100) / 100;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !(p >= 0 && p <= 100) || percent.trim() === "") return;
    onChange([...list.filter((r) => r.from !== from), { from, percent: p }].sort((a, b) => a.from.localeCompare(b.from)));
    setPercent("");
  };
  return (
    <div>
      <p className="text-sm font-medium text-gray-700">
        {t("Commission")} {current !== null && <span className="font-normal text-gray-500">({t("now")} {current}%)</span>}
      </p>
      {list.length > 0 && (
        <ul className="mt-1 space-y-1 text-sm">
          {list.map((r) => (
            <li key={r.from} className="flex items-center justify-between rounded-lg bg-gray-50 px-2 py-1">
              <span>
                {t("{p}% from {date}", { p: r.percent, date: r.from })}
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = list.filter((x) => x.from !== r.from);
                  onChange(next.length ? next : undefined);
                }}
                className="text-xs text-gray-600 underline"
              >
                {t("Remove")}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap items-end gap-2 text-sm">
        <label className="flex flex-col">
          {t("Rate (%)")}
          <input
            type="number"
            min={0}
            max={100}
            step="0.5"
            value={percent}
            placeholder="50"
            onChange={(e) => setPercent(e.target.value)}
            className="w-24 rounded-lg border p-1.5"
          />
        </label>
        <label className="flex flex-col">
          {t("Starting")}
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border p-1.5" />
        </label>
        <button type="button" onClick={add} className="rounded-lg border px-3 py-1.5 font-semibold">
          {list.length ? t("Add new rate") : t("Set rate")}
        </button>
      </div>
      <p className="mt-1 text-xs text-gray-500">{t("Of your listed service price. A new rate never changes earlier visits.")}</p>
    </div>
  );
}

/*
 * Hourly pay for clocked hours (optional, on top of commission): "$18/h
 * from Jan 1". Earlier shifts keep the rate they had.
 */
function HourlyEditor({ hourly, onChange }: { hourly: HourlyRate[] | undefined; onChange: (next: HourlyRate[] | undefined) => void }) {
  const t = useT();
  const list = [...(hourly ?? [])].sort((a, b) => a.from.localeCompare(b.from));
  const todayIso = new Date().toLocaleDateString("en-CA");
  const [from, setFrom] = useState(todayIso);
  const [rate, setRate] = useState("");
  const current = hourlyOn(list, todayIso);
  const add = () => {
    const r = Math.round(Number(rate) * 100) / 100;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !(r >= 0 && r <= 10_000) || rate.trim() === "") return;
    onChange([...list.filter((x) => x.from !== from), { from, rate: r }].sort((a, b) => a.from.localeCompare(b.from)));
    setRate("");
  };
  return (
    <div>
      <p className="text-sm font-medium text-gray-700">
        {t("Hourly pay")} {current !== null && <span className="font-normal text-gray-500">({t("now")} {current}/h)</span>}
      </p>
      {list.length > 0 && (
        <ul className="mt-1 space-y-1 text-sm">
          {list.map((r) => (
            <li key={r.from} className="flex items-center justify-between rounded-lg bg-gray-50 px-2 py-1">
              <span>
                {t("{rate}/h from {date}", { rate: r.rate, date: r.from })}
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = list.filter((x) => x.from !== r.from);
                  onChange(next.length ? next : undefined);
                }}
                className="text-xs text-gray-600 underline"
              >
                {t("Remove")}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap items-end gap-2 text-sm">
        <label className="flex flex-col">
          {t("Per hour")}
          <input
            type="number"
            min={0}
            step="0.25"
            value={rate}
            placeholder="18"
            onChange={(e) => setRate(e.target.value)}
            className="w-24 rounded-lg border p-1.5"
          />
        </label>
        <label className="flex flex-col">
          {t("Starting")}
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border p-1.5" />
        </label>
        <button type="button" onClick={add} className="rounded-lg border px-3 py-1.5 font-semibold">
          {list.length ? t("Add new rate") : t("Set rate")}
        </button>
      </div>
      <p className="mt-1 text-xs text-gray-500">
        {TIME_CLOCK
          ? t("Optional. Paid on clocked hours, on top of any commission. Leave empty for commission only.")
          : t("Optional. Paid on the hours you add under Hours worked, on top of any commission. Leave empty for commission only.")}
      </p>
    </div>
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
  const t = useT();
  const all = !value?.length;
  if (!services.length) return null;
  return (
    <fieldset className="mt-3">
      <legend className="text-sm font-medium text-gray-700">{t("Services")}</legend>
      <label className="mt-1 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={all} onChange={(e) => onChange(e.target.checked ? undefined : [...services])} />
        {t("All services")}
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
  const t = useT();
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
      <legend className="text-sm font-medium text-gray-700">{t("Hours")}</legend>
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
        {t("Same as the business hours")}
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
                                    {t(d.label)}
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
                    <span>{t("to")}</span>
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
                  <span className="text-gray-400">{t("Off")}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}

/*
 * Pro Plus: clients' text replies go to their groomer's cell. Receive-only
 * ($5 a groomer) or groomers can also answer by replying ($8 a groomer).
 * The switch changes the seat price in Stripe and saves the setting at once
 * (/api/billing/staff { groomerReplies }).
 */
function GroomerReplies({
  siteId,
  editToken,
  team,
  paidSeats,
  onChange,
}: {
  siteId: string;
  editToken: string;
  team: StaffConfig;
  paidSeats: number;
  onChange: (patch: Partial<StaffConfig>) => void;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const on = team.groomerReplies === true;
  // Needs the emailed code (subscription): the choice waiting to be retried.
  const [replyVerify, setReplyVerify] = useState<boolean | null>(null);

  async function choose(next: boolean, confirmed = false) {
    if (next === on) return;
    const diff = Math.abs(STAFF_REPLY_PRICE - STAFF_PRICE) * paidSeats;
    if (!confirmed && paidSeats > 0 && !window.confirm(next
      ? t(paidSeats === 1 ? "Groomers can reply: seats go from {from} to {to} a month (+${diff}/month for 1 seat, prorated). Continue?" : "Groomers can reply: seats go from {from} to {to} a month (+${diff}/month for {n} seats, prorated). Continue?", { from: staffPriceText(), to: staffReplyPriceText(), diff: diff.toFixed(2), n: paidSeats }) : t("Back to receive-only: seats go from {from} to {to} a month (-${diff}/month). Continue?", { from: staffReplyPriceText(), to: staffPriceText(), diff: diff.toFixed(2) }))) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/billing/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ siteId, groomerReplies: next }),
      });
      const json = await res.json().catch(() => null);
      if (json?.code === "OWNER_VERIFICATION_REQUIRED") {
        setReplyVerify(next);
        return;
      }
      if (!res.ok) throw new Error(json?.error || t("Couldn't change it."));
      onChange({ groomerReplies: next || undefined });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't change it.");
    } finally {
      setBusy(false);
    }
  }

  const option = (value: boolean, title: string, text: string) => (
    <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${on === value ? "border-teal-600 bg-teal-50" : "border-gray-200"}`}>
      <input type="radio" name="groomer-replies" className="mt-1" checked={on === value} disabled={busy} onChange={() => choose(value)} />
      <span>
        <span className="font-medium text-gray-900">{t(title)}</span>
        <span className="block text-xs text-gray-600">{t(text)}</span>
      </span>
    </label>
  );

  return (
    <div className="space-y-2 rounded-2xl border bg-white p-4">
      <p className="font-medium text-gray-900">{t("💬 Clients' text replies")}</p>
      <p className="text-sm text-gray-600">
        {t("Clients get every text from your business number. When they answer, it goes to the groomer they're booked with (add each groomer's cell above). No cell, or no groomer: it comes to you.")}
      </p>
      {option(
        false,
        t("Forward to the groomer: {price} a groomer", { price: staffPriceText() }),
        "The groomer sees the reply on their phone. The forwarded text tells them replying won't reach the client: they call or text the client from their own phone."
      )}
      {option(
        true,
        t("Groomers can reply: {price} a groomer", { price: staffReplyPriceText() }),
        "The groomer answers by replying, and the client gets it from your business number, in the same conversation. More texts included per groomer."
      )}
      {busy && <p className="text-xs text-gray-500">{t("Saving…")}</p>}
      {error && <p className="text-xs text-red-700">{t(error)}</p>}
      {replyVerify !== null && (
        <OwnerVerify
          siteId={siteId}
          title={t("Confirm it's you")}
          reason={t("Changes to your subscription need a quick check, so no one else can change it with your edit link.")}
          onVerified={() => {
            const next = replyVerify;
            setReplyVerify(null);
            choose(next, true);
          }}
        />
      )}
      <label className="flex items-start gap-2 pt-1 text-sm">
        <input type="checkbox" className="mt-1" checked={team.ownerCopyReplies === true} onChange={(e) => onChange({ ownerCopyReplies: e.target.checked || undefined })} />
        <span>
          {t("Send me a copy of replies forwarded to my groomers")}
          <span className="block text-xs text-gray-500">{t("To your own cell (Bookings, emails and texts). 1 text each.")}</span>
        </span>
      </label>
    </div>
  );
}
