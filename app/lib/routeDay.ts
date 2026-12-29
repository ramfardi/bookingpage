import "server-only";

import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { getServiceDuration } from "@/app/lib/bookingSlots";
import { localToEpoch } from "@/app/lib/bookingConflicts";
import { visitOptions } from "@/app/lib/mobileService";
import { resolveBase } from "@/app/lib/mobileTravel";
import { resolvePetType, type PetType } from "@/app/lib/petType";
import { normalizeEmail } from "@/app/lib/clients";
import { vaccineAlert } from "@/app/lib/vaccines";
import { petCareFrom, type PetCare } from "@/app/lib/petCare";
import { cleanLines, type ShopLine } from "@/app/lib/shop";
import { hasTeam, staffIdFor } from "@/app/lib/staff";
import { loadGroomers } from "@/app/lib/staffServer";

/*
 * One day of appointments for the editor's Route map (mobile groomers).
 * Personal data: only reachable through the owner-verified API route.
 */

export type RouteStop = {
  eventUID: string;
  start: string; // ISO
  time: string; // business-local HH:MM
  endTime: string;
  durationMinutes: number;
  service: string;
  clientName: string | null;
  clientEmail: string;
  phone: string | null;
  petName: string | null;
  petType: PetType;
  petTypeGuessed: boolean;
  mobile: boolean; // done at the client's place
  location: string | null;
  lat: number | null;
  lon: number | null;
  distance: number | null;
  unit: string | null;
  driveMinutes: number | null;
  fee: number | null;
  currency: string | null;
  status: string;
  note: string | null;
  depositPaid: boolean;
  vaccineAlert: { level: "expired" | "soon"; text: string } | null;
  cancelRequested: boolean; // the client asked to cancel
  petCare: PetCare | null; // pet card: difficulty, groom time, health
  shopItems: ShopLine[]; // shop items to bring
  staffId: string; // team: the groomer (OWNER_STAFF_ID for the owner)
};

export type RouteDay = {
  date: string;
  timeZone: string | null;
  base: { lat: number; lon: number; label: string } | null;
  stops: RouteStop[];
  // Team (app/lib/staff.ts): everyone who can have visits, and whose day this is (null: everyone).
  groomers: { id: string; name: string; color: string }[];
  staffId: string | null;
};

const toNum = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

function localTime(ms: number, timeZone: string | null): string {
  if (!timeZone) {
    const d = new Date(ms);
    return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  }
  return Temporal.Instant.fromEpochMilliseconds(ms)
    .toZonedDateTimeISO(timeZone)
    .toPlainTime()
    .toString({ smallestUnit: "minute" });
}

/* Today's date where the business is. */
export function todayFor(timeZone?: string | null): string {
  try {
    return Temporal.Now.plainDateISO(timeZone || "UTC").toString();
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/* staffId (teams): only that groomer's visits, their own route. */
export async function getRouteDay(siteId: string, customer: CustomerConfig, date: string, staffId: string | null = null): Promise<RouteDay> {
  const supabase = getSupabase();
  const groomers = await loadGroomers(siteId, customer);
  const team = hasTeam(groomers);
  const only = team && staffId && groomers.some((g) => g.id === staffId) ? staffId : null;
  const timeZone = customer.timeZone?.trim() || null;

  let fromIso: string, toIso: string;
  let dayRows: Record<string, unknown>[];

  if (timeZone) {
    const start = localToEpoch(date, "00:00", timeZone) ?? localToEpoch(date, "01:00", timeZone);
    if (start === null) throw new Error("Invalid date.");
    const next = Temporal.PlainDate.from(date).add({ days: 1 }).toString();
    const end = localToEpoch(next, "00:00", timeZone) ?? start + 24 * 3600 * 1000;
    fromIso = new Date(start).toISOString();
    toIso = new Date(end).toISOString();
  } else {
    // No time zone: appointment_date is the business-local date.
    fromIso = new Date(`${date}T00:00:00Z`).toISOString();
    toIso = new Date(new Date(fromIso).getTime() + 86400000).toISOString();
  }

  // "*": mobile / pet_type columns only exist after their SQL is run.
  const query = supabase.from("booking_appointments").select("*").eq("site_id", siteId);
  const { data, error } = timeZone
    ? await query.gte("appointment_at", fromIso).lt("appointment_at", toIso).order("appointment_at").limit(200)
    : await query.eq("appointment_date", date).order("appointment_at").limit(200);
  if (error) throw new Error(`appointments: ${error.message}`);
  dayRows = ((data ?? []) as Record<string, unknown>[]).filter(
    (r) => !only || staffIdFor(groomers, r.staff_id as string | null | undefined) === only
  );

  const emails = [...new Set(dayRows.map((r) => normalizeEmail(String(r.customer_email ?? ""))).filter(Boolean))];

  const [profiles, pets] = emails.length
    ? await Promise.all([
        supabase.from("client_profiles").select("client_email, client_name, phone").eq("site_id", siteId).in("client_email", emails),
        supabase.from("client_pets").select("*").eq("site_id", siteId).in("client_email", emails),
      ])
    : [{ data: [] }, { data: [] }];

  const profileBy = new Map<string, { client_name?: string | null; phone?: string | null }>();
  for (const p of (profiles.data ?? []) as { client_email: string; client_name?: string; phone?: string }[]) {
    profileBy.set(p.client_email, p);
  }
  const petsBy = (email: string) =>
    ((pets.data ?? []) as { client_email: string; name: string; species?: string | null }[]).filter(
      (p) => p.client_email === email
    );

  const stops: RouteStop[] = dayRows.map((r) => {
    const email = normalizeEmail(String(r.customer_email ?? ""));
    const service = String(r.service ?? "");
    const startMs = new Date(String(r.appointment_at)).getTime();
    const durationMinutes = getServiceDuration(customer, service);
    const petName = (r.pet_name as string | null) || null;
    const profilePet = petsBy(email).find((p) => petName && p.name.toLowerCase() === petName.toLowerCase());
    const pet = resolvePetType({ petType: r.pet_type, species: profilePet?.species, service });
    const profile = profileBy.get(email);
    const location = (r.client_location as string | null) || null;

    return {
      eventUID: String(r.event_uid),
      start: new Date(startMs).toISOString(),
      time: timeZone ? localTime(startMs, timeZone) : String(r.appointment_time ?? "").slice(0, 5),
      endTime: timeZone
        ? localTime(startMs + durationMinutes * 60000, timeZone)
        : localTime(new Date(`${date}T${String(r.appointment_time ?? "00:00").slice(0, 5)}:00Z`).getTime() + durationMinutes * 60000, null),
      durationMinutes,
      service,
      clientName: profile?.client_name || (r.customer_name as string | null) || null,
      clientEmail: email,
      phone: profile?.phone || (r.customer_phone as string | null) || null,
      petName,
      petType: pet.type,
      petTypeGuessed: pet.guessed,
      // A home visit has a location; a home-only service without one still counts (salon or client's choice: only with a location).
      mobile: Boolean(location) || (visitOptions(customer, service).mobile && !visitOptions(customer, service).salon),
      location,
      lat: toNum(r.client_lat),
      lon: toNum(r.client_lon),
      distance: toNum(r.travel_distance),
      unit: (r.travel_unit as string | null) || null,
      driveMinutes: toNum(r.travel_minutes),
      fee: toNum(r.travel_fee),
      currency: (r.travel_currency as string | null) || null,
      status: String(r.status ?? "confirmed"),
      note: (r.visit_note as string | null) || null,
      depositPaid: Boolean(r.deposit_paid),
      vaccineAlert: vaccineAlert(profilePet as { vaccines?: unknown; vaccination_expiry?: string | null } | undefined, date),
      cancelRequested: Boolean(r.cancel_requested_at),
      petCare: petCareFrom(profilePet as Record<string, unknown> | undefined),
      shopItems: cleanLines(r.shop_items),
      staffId: staffIdFor(groomers, r.staff_id as string | null | undefined),
    };
  });

  let base: RouteDay["base"] = null;
  try {
    base = await resolveBase(siteId, customer);
  } catch {
    base = null;
  }

  return {
    date,
    timeZone,
    base,
    stops,
    groomers: team ? groomers.map((g) => ({ id: g.id, name: g.name, color: g.color })) : [],
    staffId: only,
  };
}
