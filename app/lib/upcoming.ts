import "server-only";

import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { getServiceDuration } from "@/app/lib/bookingSlots";
import { normalizeEmail } from "@/app/lib/clients";
import { resolvePetType, type PetType } from "@/app/lib/petType";
import { currencySymbol, servicePrice } from "@/app/lib/servicePrice";
import { vaccineAlert } from "@/app/lib/vaccines";
import { petCareFrom, type PetCare } from "@/app/lib/petCare";
import { cleanLines, linesTotal, type ShopLine } from "@/app/lib/shop";
import { staffIdFor } from "@/app/lib/staff";
import { loadGroomers } from "@/app/lib/staffServer";

/*
 * Upcoming tab in the editor: confirmed appointments that haven't
 * finished yet (end = start + service duration), soonest first, with the
 * cost before tax = service price + travel fee. Appointments marked done
 * or no-show in Clients drop off too.
 * Personal data: only reachable through the owner-verified API route.
 */

export type UpcomingAppointment = {
  eventUID: string;
  start: string; // ISO
  end: string; // ISO
  date: string; // business-local YYYY-MM-DD
  time: string; // business-local HH:MM
  endTime: string;
  inProgress: boolean;
  service: string;
  durationMinutes: number;
  clientName: string | null;
  clientEmail: string;
  phone: string | null;
  petName: string | null;
  petType: PetType;
  location: string | null;
  servicePrice: number | null;
  servicePriceText: string | null;
  priceApproximate: boolean;
  travelFee: number | null;
  total: number | null; // service + travel, before tax
  depositPaid: boolean;
  seriesId: string | null; // repeats (recurring appointments)
  recurrenceWeeks: number | null;
  // Vaccination expired by the visit day / expiring soon (client profile).
  vaccineAlert: { level: "expired" | "soon"; text: string } | null;
  // The client asked to cancel (link in their emails); waiting for the groomer.
  cancelRequest: { at: string; note: string | null } | null;
  // Pet card: difficulty, usual groom time, health issues (null: none set).
  petCare: PetCare | null;
  // Shop items to bring (already in total).
  shopItems: ShopLine[];
  // Team (app/lib/staff.ts): the groomer's id (OWNER_STAFF_ID for the owner).
  staffId: string;
};

/* A groomer as the editor shows them (Upcoming, day view). */
export type UpcomingGroomer = { id: string; name: string; color: string };

export type UpcomingList = {
  currency: string;
  timeZone: string | null;
  appointments: UpcomingAppointment[];
  total: number; // sum of known totals
  missingPrices: number; // appointments without a price in the price list
  groomers: UpcomingGroomer[]; // the owner + bookable groomers (one entry: no team)
};

const MINUTE = 60_000;
/* Longest service we allow (bookingSlots cleanDuration). */
const MAX_DURATION_MS = 24 * 60 * MINUTE;

const round2 = (n: number) => Math.round(n * 100) / 100;

function local(ms: number, timeZone: string | null) {
  if (!timeZone) {
    const iso = new Date(ms).toISOString();
    return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
  }
  const z = Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(timeZone);
  return { date: z.toPlainDate().toString(), time: z.toPlainTime().toString({ smallestUnit: "minute" }) };
}

/* ---------------- calendar (day / week / month views) ---------------- */

/* One visit on the calendar: past ones too, with how they ended. */
export type CalendarVisit = {
  eventUID: string;
  date: string; // business-local YYYY-MM-DD
  time: string; // HH:MM
  endTime: string;
  durationMinutes: number;
  service: string;
  clientName: string | null;
  clientEmail: string;
  petName: string | null;
  petType: PetType;
  staffId: string;
  status: "confirmed" | "done" | "no_show";
  past: boolean; // finished
};

export type CalendarRange = {
  timeZone: string | null;
  from: string;
  to: string;
  visits: CalendarVisit[];
  groomers: UpcomingGroomer[];
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
/* Longest range one request may load (a month view shows up to 6 weeks). */
export const CALENDAR_MAX_DAYS = 62;

/* Confirmed appointments that start between `from` and `to` (business-local dates, inclusive). */
export async function getCalendar(
  siteId: string,
  customer: CustomerConfig,
  from: string,
  to: string,
  now = Date.now()
): Promise<CalendarRange> {
  if (!DATE.test(from) || !DATE.test(to) || from > to) throw new Error("Invalid dates.");
  const timeZone = customer.timeZone?.trim() || null;
  const next = Temporal.PlainDate.from(to).add({ days: 1 }).toString();
  const edge = (date: string) => {
    if (timeZone) {
      try {
        return Temporal.PlainDate.from(date).toZonedDateTime({ timeZone }).epochMilliseconds;
      } catch {
        // Unknown time zone: UTC below.
      }
    }
    return Date.parse(`${date}T00:00:00Z`);
  };

  const team = await loadGroomers(siteId, customer);
  const { data, error } = await getSupabase()
    .from("booking_appointments")
    .select("*") // staff_id / pet_type / status come from optional SQL files
    .eq("site_id", siteId)
    .gte("appointment_at", new Date(edge(from)).toISOString())
    .lt("appointment_at", new Date(edge(next)).toISOString())
    .order("appointment_at", { ascending: true })
    .limit(3000);
  if (error) throw new Error(`appointments: ${error.message}`);

  const visits: CalendarVisit[] = [];
  for (const r of (data ?? []) as Record<string, unknown>[]) {
    const startMs = new Date(String(r.appointment_at)).getTime();
    if (Number.isNaN(startMs)) continue;
    const service = String(r.service ?? "");
    const durationMinutes = getServiceDuration(customer, service);
    const start = local(startMs, timeZone);
    const date = timeZone ? start.date : String(r.appointment_date ?? start.date);
    const time = timeZone ? start.time : String(r.appointment_time ?? start.time).slice(0, 5);
    const endMin = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) + durationMinutes;
    const status = String(r.status ?? "confirmed");
    visits.push({
      eventUID: String(r.event_uid),
      date,
      time,
      endTime: `${String(Math.floor(endMin / 60) % 24).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`,
      durationMinutes,
      service,
      clientName: (r.customer_name as string | null) || null,
      clientEmail: normalizeEmail(String(r.customer_email ?? "")),
      petName: (r.pet_name as string | null) || null,
      petType: resolvePetType({ petType: r.pet_type, service }).type,
      staffId: staffIdFor(team, r.staff_id as string | null | undefined),
      status: status === "done" || status === "no_show" ? status : "confirmed",
      past: startMs + durationMinutes * MINUTE <= now,
    });
  }

  return { timeZone, from, to, visits, groomers: team.map((g) => ({ id: g.id, name: g.name, color: g.color })) };
}

export async function getUpcoming(
  siteId: string,
  customer: CustomerConfig,
  now = Date.now()
): Promise<UpcomingList> {
  const supabase = getSupabase();
  // Team: a removed groomer's visits show as the owner's.
  const team = await loadGroomers(siteId, customer);
  const timeZone = customer.timeZone?.trim() || null;

  // Anything that started up to a day ago may still be running.
  const { data, error } = await supabase
    .from("booking_appointments")
    .select("*")
    .eq("site_id", siteId)
    .gte("appointment_at", new Date(now - MAX_DURATION_MS).toISOString())
    .order("appointment_at", { ascending: true })
    .limit(500);
  if (error) throw new Error(`appointments: ${error.message}`);

  const rows = ((data ?? []) as Record<string, unknown>[]).filter((r) => {
    const status = String(r.status ?? "confirmed");
    return status !== "done" && status !== "no_show";
  });

  const emails = [...new Set(rows.map((r) => normalizeEmail(String(r.customer_email ?? ""))).filter(Boolean))];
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
  const petList = (pets.data ?? []) as { client_email: string; name: string; species?: string | null }[];

  const appointments: UpcomingAppointment[] = [];
  for (const r of rows) {
    const startMs = new Date(String(r.appointment_at)).getTime();
    if (Number.isNaN(startMs)) continue;
    const service = String(r.service ?? "");
    const durationMinutes = getServiceDuration(customer, service);
    const endMs = startMs + durationMinutes * MINUTE;
    if (endMs <= now) continue; // finished

    const email = normalizeEmail(String(r.customer_email ?? ""));
    const petName = (r.pet_name as string | null) || null;
    const profilePet = petList.find(
      (p) => p.client_email === email && petName && p.name.toLowerCase() === petName.toLowerCase()
    );
    const price = servicePrice(customer, service);
    const fee = r.travel_fee === null || r.travel_fee === undefined ? null : Number(r.travel_fee);
    const travelFee = fee !== null && Number.isFinite(fee) ? fee : null;
    const shopItems = cleanLines(r.shop_items);
    const total = price.amount === null ? null : round2(price.amount + (travelFee ?? 0) + linesTotal(shopItems));
    const start = local(startMs, timeZone);
    const profile = profileBy.get(email);

    appointments.push({
      eventUID: String(r.event_uid),
      start: new Date(startMs).toISOString(),
      end: new Date(endMs).toISOString(),
      date: timeZone ? start.date : String(r.appointment_date ?? start.date),
      time: timeZone ? start.time : String(r.appointment_time ?? start.time).slice(0, 5),
      endTime: local(timeZone ? endMs : new Date(`${r.appointment_date}T${String(r.appointment_time).slice(0, 5)}:00Z`).getTime() + durationMinutes * MINUTE, timeZone).time,
      inProgress: startMs <= now,
      service,
      durationMinutes,
      clientName: profile?.client_name || (r.customer_name as string | null) || null,
      clientEmail: email,
      phone: profile?.phone || (r.customer_phone as string | null) || null,
      petName,
      petType: resolvePetType({ petType: r.pet_type, species: profilePet?.species, service }).type,
      location: (r.client_location as string | null) || null,
      servicePrice: price.amount,
      servicePriceText: price.text,
      priceApproximate: price.approximate,
      travelFee,
      total,
      depositPaid: Boolean(r.deposit_paid),
      seriesId: (r.series_id as string | null) ?? null,
      recurrenceWeeks: r.recurrence_weeks == null ? null : Number(r.recurrence_weeks),
      vaccineAlert: vaccineAlert(profilePet as { vaccines?: unknown; vaccination_expiry?: string | null } | undefined, timeZone ? start.date : String(r.appointment_date ?? start.date)),
      petCare: petCareFrom(profilePet as Record<string, unknown> | undefined),
      shopItems,
      staffId: staffIdFor(team, r.staff_id as string | null | undefined),
      cancelRequest: r.cancel_requested_at
        ? { at: String(r.cancel_requested_at), note: (r.cancel_request_note as string | null) ?? null }
        : null,
    });
  }

  appointments.sort((a, b) => a.start.localeCompare(b.start));

  return {
    currency: currencySymbol(customer),
    timeZone,
    appointments,
    total: round2(appointments.reduce((sum, a) => sum + (a.total ?? 0), 0)),
    missingPrices: appointments.filter((a) => a.total === null).length,
    groomers: team.map((g) => ({ id: g.id, name: g.name, color: g.color })),
  };
}
