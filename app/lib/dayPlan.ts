import "server-only";

import crypto from "crypto";
import { Temporal } from "@js-temporal/polyfill";
import { getSupabase } from "@/app/lib/supabase";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getUpcoming } from "@/app/lib/upcoming";
import { normalizeEmail } from "@/app/lib/clients";
import { petCareLines } from "@/app/lib/petCare";
import { cleanOwnerInfo } from "@/app/lib/petProfile";
import { mapsUrl } from "@/app/lib/mobileService";
import { ownerLanguage, type OwnerLanguage } from "@/app/lib/i18n/owner";

/*
 * "My day" (pet grooming, Pro): everything a mobile groomer needs for a day,
 * used by the morning email (dayPlanEmail) and the offline Today screen
 * (/today/{siteId}). Settings: customer.dayPlan (editor, Upcoming tab area).
 */

export type DayVisit = {
  eventUID: string;
  groomer: string | null; // team: who the visit is with (null: no team)
  staffId: string;
  date: string; // business-local YYYY-MM-DD
  time: string;
  endTime: string;
  service: string;
  durationMinutes: number;
  clientName: string | null;
  phone: string | null;
  location: string | null;
  mapsUrl: string | null;
  petName: string | null;
  petType: string;
  pet: {
    breed: string | null;
    size: string | null;
    coat: string | null;
    allergies: string | null;
    preferredCut: string | null;
    medical: string | null;
    medications: string | null;
    vet: string | null;
    ownerNotes: string | null;
    behaviour: string | null; // "Bites / aggressive · Severe anxiety"
  };
  vaccineAlert: string | null;
  privateNotes: string[]; // groomer-only: difficulty, groom time, health, temperament, notes
  message: string | null; // the client's booking message
  total: string | null;
  depositPaid: boolean;
  shopItems: string[];
};

export type DayPlan = {
  businessName: string;
  lang?: OwnerLanguage; // the owner's language (app/lib/i18n/owner.ts): the Today screen shows in it
  timeZone: string | null;
  generatedAt: string; // ISO
  days: { date: string; visits: DayVisit[] }[];
};

const money = (cur: string, n: number) => `${cur}${n.toFixed(2).replace(/\.00$/, "")}`;

/* Business-local date, `offset` days from now. */
export function localDate(customer: CustomerConfig, offset = 0, now = Date.now()): string {
  const tz = customer.timeZone?.trim();
  try {
    const d = tz ? Temporal.Instant.fromEpochMilliseconds(now).toZonedDateTimeISO(tz).toPlainDate() : Temporal.PlainDate.from(new Date(now).toISOString().slice(0, 10));
    return d.add({ days: offset }).toString();
  } catch {
    return new Date(now + offset * 86_400_000).toISOString().slice(0, 10);
  }
}

export async function getDayPlan(
  siteId: string,
  customer: CustomerConfig,
  dates: string[],
  // staffId: one groomer's visits only (their "My day"); hidePhones: no client phone numbers.
  opts: { privateNotes: boolean; staffId?: string; hidePhones?: boolean } = { privateNotes: true }
): Promise<DayPlan> {
  const supabase = getSupabase();
  const list = await getUpcoming(siteId, customer);
  const wanted = list.appointments.filter((a) => dates.includes(a.date) && (!opts.staffId || a.staffId === opts.staffId));
  const team = list.groomers.length > 1;

  // Pet details and booking messages for these visits.
  const emails = [...new Set(wanted.map((a) => a.clientEmail))];
  const [petsRes, rowsRes] = await Promise.all([
    emails.length ? supabase.from("client_pets").select("*").eq("site_id", siteId).in("client_email", emails) : Promise.resolve({ data: [] }),
    wanted.length ? supabase.from("booking_appointments").select("event_uid, customer_message").eq("site_id", siteId).in("event_uid", wanted.map((a) => a.eventUID)) : Promise.resolve({ data: [] }),
  ]);
  const pets = (petsRes.data ?? []) as Record<string, unknown>[];
  const messages = new Map(((rowsRes.data ?? []) as { event_uid: string; customer_message: string | null }[]).map((r) => [r.event_uid, r.customer_message]));
  const txt = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

  const visits: DayVisit[] = wanted.map((a) => {
    const row = pets.find(
      (p) => normalizeEmail(String(p.client_email)) === a.clientEmail && a.petName && String(p.name).toLowerCase() === a.petName.toLowerCase()
    );
    const owner = cleanOwnerInfo(row?.owner_info);
    const behaviour = [owner.aggressive && "Bites / aggressive", owner.anxious && "Severe anxiety", owner.matted && "Matted / overdue"].filter(Boolean).join(" · ") || null;
    const privateNotes = opts.privateNotes
      ? [
          ...(a.petCare ? petCareLines(a.petCare) : []),
          txt(row?.temperament) && `Temperament: ${txt(row?.temperament)}`,
          txt(row?.notes) && `Notes: ${txt(row?.notes)}`,
        ].filter((x): x is string => Boolean(x))
      : [];
    return {
      eventUID: a.eventUID,
      date: a.date,
      time: a.time,
      endTime: a.endTime,
      service: a.service,
      durationMinutes: a.durationMinutes,
      clientName: a.clientName,
      phone: opts.hidePhones ? null : a.phone,
      groomer: team ? list.groomers.find((g) => g.id === a.staffId)?.name ?? null : null,
      staffId: a.staffId,
      location: a.location,
      mapsUrl: a.location ? mapsUrl(a.location) : null,
      petName: a.petName,
      petType: a.petType,
      pet: {
        breed: txt(row?.breed),
        size: txt(row?.size),
        coat: txt(row?.coat),
        allergies: txt(row?.allergies),
        preferredCut: txt(row?.preferred_cut),
        medical: owner.medical ?? null,
        medications: owner.medications ?? null,
        vet: [owner.vetName, owner.vetPhone].filter(Boolean).join(" · ") || null,
        ownerNotes: owner.ownerNotes ?? null,
        behaviour,
      },
      vaccineAlert: a.vaccineAlert?.text ?? null,
      privateNotes,
      message: txt(messages.get(a.eventUID)),
      total: a.total === null ? null : money(list.currency, a.total),
      depositPaid: a.depositPaid,
      shopItems: a.shopItems.map((s) => `${s.qty > 1 ? `${s.qty} × ` : ""}${s.name}`),
    };
  });

  return {
    businessName: customer.businessName || "Your business",
    lang: ownerLanguage(customer),
    timeZone: list.timeZone,
    generatedAt: new Date().toISOString(),
    days: dates.map((date) => ({ date, visits: visits.filter((v) => v.date === date) })),
  };
}

/*
 * Offline Today screen: each phone gets its own encryption key, derived on
 * the server from the device id. The phone keeps it only wrapped with the
 * groomer's PIN; with signal (and a verified owner session) the server
 * hands it back, so the PIN is only needed offline.
 */
export function deviceKey(siteId: string, deviceId: string): string {
  return crypto
    .createHmac("sha256", process.env.BOOKING_TOKEN_SECRET!)
    .update(`offline-day:${siteId}:${deviceId}`)
    .digest("base64");
}
