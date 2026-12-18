import "server-only";

import { getSupabase } from "@/app/lib/supabase";
import { cleanPetType, type PetType } from "@/app/lib/petType";
import { cleanPhone } from "@/app/lib/phone";

/*
 * Client profiles for a business (Clients tab in the editor).
 *
 * - Visit history comes from confirmed appointments (booking_appointments),
 *   grouped by client email.
 * - client_profiles / client_pets hold the groomer's own notes.
 * SQL: supabase/client_profiles.sql. Only reachable through API routes
 * that check the site's edit token.
 */

const supabase = getSupabase();

export const VISIT_STATUSES = ["confirmed", "done", "no_show"] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];

export type Visit = {
  eventUID: string;
  service: string;
  appointmentAt: string;
  petName: string | null;
  status: VisitStatus;
  note: string | null;
  depositPaid: boolean;
  location: string | null; // mobile visit address
  travelFee: string | null; // "$6.50"
  agreementAt: string | null; // grooming policy accepted (ISO)
  reportSentAt: string | null; // grooming report card emailed (ISO)
};

export type ClientPet = {
  id: string;
  name: string;
  breed: string | null;
  size: string | null;
  coat: string | null;
  temperament: string | null;
  allergies: string | null;
  preferred_cut: string | null;
  vaccination_expiry: string | null; // YYYY-MM-DD
  notes: string | null;
  species?: string | null; // dog / cat / other (supabase/route_map.sql)
};

export type ClientSummary = {
  email: string;
  name: string | null;
  phone: string | null;
  pets: string[];
  visits: number;
  lastVisit: string | null;
  nextVisit: string | null;
  noShows: number;
};

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/* Case-insensitive exact match: escape the LIKE wildcards (% _) in emails/names. */
const exact = (value: string) => value.replace(/[\\%_]/g, (c) => "\\" + c);

const text = (value: unknown, max: number): string | null => {
  const s = String(value ?? "").trim().slice(0, max);
  return s || null;
};

function toVisit(row: Record<string, unknown>): Visit {
  const status = String(row.status ?? "confirmed");
  return {
    eventUID: String(row.event_uid),
    service: String(row.service ?? ""),
    appointmentAt: String(row.appointment_at),
    petName: (row.pet_name as string | null) ?? null,
    status: (VISIT_STATUSES as readonly string[]).includes(status) ? (status as VisitStatus) : "confirmed",
    note: (row.visit_note as string | null) ?? null,
    depositPaid: Boolean(row.deposit_paid),
    location: (row.client_location as string | null) ?? null,
    agreementAt: (row.agreement_accepted_at as string | null) ?? null,
    reportSentAt: (row.report_sent_at as string | null) ?? null,
    travelFee:
      row.travel_fee !== null && row.travel_fee !== undefined && Number(row.travel_fee) > 0
        ? `${String(row.travel_currency ?? "$")}${Number(row.travel_fee).toFixed(2).replace(/\.00$/, "")}`
        : null,
  };
}

function check<T>(result: { data: T; error: { message: string } | null }, what: string): T {
  if (result.error) {
    throw new Error(`${what}: ${result.error.message}`);
  }
  return result.data;
}

/* ---------------- list ---------------- */

export async function listClients(siteId: string): Promise<ClientSummary[]> {
  const [appointments, profiles, pets] = await Promise.all([
    supabase
      .from("booking_appointments")
      .select("customer_email, customer_name, appointment_at, pet_name, status")
      .eq("site_id", siteId)
      .order("appointment_at", { ascending: false })
      .limit(5000),
    supabase.from("client_profiles").select("client_email, client_name, phone").eq("site_id", siteId),
    supabase.from("client_pets").select("client_email, name").eq("site_id", siteId),
  ]);

  const now = Date.now();
  const byEmail = new Map<string, ClientSummary>();
  const get = (email: string) => {
    const key = normalizeEmail(email);
    let c = byEmail.get(key);
    if (!c) {
      c = { email: key, name: null, phone: null, pets: [], visits: 0, lastVisit: null, nextVisit: null, noShows: 0 };
      byEmail.set(key, c);
    }
    return c;
  };
  const addPet = (c: ClientSummary, name?: string | null) => {
    const n = name?.trim();
    if (n && !c.pets.some((p) => p.toLowerCase() === n.toLowerCase())) c.pets.push(n);
  };

  for (const row of check(appointments, "appointments") ?? []) {
    if (!row.customer_email) continue;
    const c = get(row.customer_email);
    c.name = c.name || row.customer_name || null;
    addPet(c, row.pet_name);
    const at = new Date(row.appointment_at).getTime();
    if (at > now) {
      // Rows are newest first, so the last one seen is the soonest.
      c.nextVisit = row.appointment_at;
    } else {
      if (row.status === "no_show") c.noShows += 1;
      else c.visits += 1;
      c.lastVisit = c.lastVisit ?? row.appointment_at;
    }
  }

  for (const p of check(profiles, "profiles") ?? []) {
    const c = get(p.client_email);
    c.name = p.client_name || c.name;
    c.phone = p.phone || null;
  }

  for (const p of check(pets, "pets") ?? []) addPet(get(p.client_email), p.name);

  return [...byEmail.values()].sort((a, b) =>
    (b.lastVisit ?? b.nextVisit ?? "").localeCompare(a.lastVisit ?? a.nextVisit ?? "")
  );
}

/* ---------------- one client ---------------- */

export async function getClient(siteId: string, email: string) {
  const key = normalizeEmail(email);

  const [appointments, profile, pets] = await Promise.all([
    supabase
      .from("booking_appointments")
      // "*": the mobile columns only exist after supabase/mobile_services.sql.
      .select("*")
      .eq("site_id", siteId)
      .ilike("customer_email", exact(key))
      .order("appointment_at", { ascending: false })
      .limit(500),
    supabase.from("client_profiles").select("*").eq("site_id", siteId).eq("client_email", key).maybeSingle(),
    supabase
      .from("client_pets")
      .select("*")
      .eq("site_id", siteId)
      .eq("client_email", key)
      .order("created_at", { ascending: true }),
  ]);

  const rows = check(appointments, "appointments") ?? [];
  const p = check(profile, "profile");

  return {
    email: key,
    name: p?.client_name || rows.find((r) => r.customer_name)?.customer_name || null,
    phone: p?.phone ?? null,
    notes: p?.notes ?? null,
    pets: (check(pets, "pets") ?? []) as ClientPet[],
    visits: rows.map(toVisit),
  };
}

/* ---------------- updates ---------------- */

export async function saveProfile(
  siteId: string,
  email: string,
  input: { name?: unknown; phone?: unknown; notes?: unknown }
) {
  check(
    await supabase.from("client_profiles").upsert(
      {
        site_id: siteId,
        client_email: normalizeEmail(email),
        client_name: text(input.name, 100),
        phone: text(input.phone, 40),
        notes: text(input.notes, 4000),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "site_id,client_email" }
    ),
    "save profile"
  );
}

export async function savePet(siteId: string, email: string, pet: Record<string, unknown>) {
  const name = text(pet.name, 60);
  if (!name) throw new Error("Pet name is required.");

  const expiry = String(pet.vaccination_expiry ?? "").trim();
  const fields = {
    name,
    breed: text(pet.breed, 80),
    size: text(pet.size, 40),
    coat: text(pet.coat, 80),
    temperament: text(pet.temperament, 200),
    allergies: text(pet.allergies, 300),
    preferred_cut: text(pet.preferred_cut, 300),
    vaccination_expiry: /^\d{4}-\d{2}-\d{2}$/.test(expiry) ? expiry : null,
    notes: text(pet.notes, 4000),
    updated_at: new Date().toISOString(),
  };

  const species = cleanPetType(pet.species);
  const id = text(pet.id, 64);
  const write = (extra: object) =>
    id
      ? supabase.from("client_pets").update({ ...fields, ...extra }).eq("id", id).eq("site_id", siteId)
      : supabase.from("client_pets").insert({ ...fields, ...extra, site_id: siteId, client_email: normalizeEmail(email) });

  let result = await write(species ? { species } : {});
  // species column not added yet (supabase/route_map.sql): save the rest.
  if (result.error && species && /species/i.test(result.error.message)) result = await write({});
  check(result, id ? "update pet" : "add pet");
}

export async function deletePet(siteId: string, id: string) {
  check(await supabase.from("client_pets").delete().eq("id", id).eq("site_id", siteId), "delete pet");
}

export async function updateVisit(
  siteId: string,
  eventUID: string,
  input: { status?: unknown; note?: unknown; depositPaid?: unknown }
) {
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (input.status !== undefined) {
    const status = String(input.status);
    if (!(VISIT_STATUSES as readonly string[]).includes(status)) throw new Error("Invalid status.");
    update.status = status;
  }
  if (input.note !== undefined) update.visit_note = text(input.note, 2000);
  if (input.depositPaid !== undefined) update.deposit_paid = input.depositPaid === true;

  check(
    await supabase.from("booking_appointments").update(update).eq("event_uid", eventUID).eq("site_id", siteId),
    "update visit"
  );
}

/*
 * Client's mobile number from the booking: saved on the appointment
 * (supabase/client_phone.sql) and on the client's profile if it has none.
 * Best-effort.
 */
export async function recordClientPhone(input: {
  siteId: string;
  eventUID: string;
  clientEmail: string;
  clientName?: string | null;
  phone: unknown;
}) {
  const phone = cleanPhone(input.phone);
  if (!phone) return;
  await supabase
    .from("booking_appointments")
    .update({ customer_phone: phone })
    .eq("event_uid", input.eventUID)
    .eq("site_id", input.siteId);

  const email = normalizeEmail(input.clientEmail);
  const { data: profile } = await supabase
    .from("client_profiles")
    .select("phone")
    .eq("site_id", input.siteId)
    .eq("client_email", email)
    .maybeSingle();
  if (!profile) {
    await supabase.from("client_profiles").insert({
      site_id: input.siteId,
      client_email: email,
      client_name: input.clientName?.trim() || null,
      phone,
    });
  } else if (!profile.phone) {
    await supabase.from("client_profiles").update({ phone }).eq("site_id", input.siteId).eq("client_email", email);
  }
}

/*
 * Grooming policy accepted at booking: saved on the appointment when it's
 * confirmed (supabase/phase3.sql). Best-effort.
 */
export async function recordAgreement(input: { siteId: string; eventUID: string; agreement: unknown }) {
  const a = input.agreement as { at?: unknown; version?: unknown } | null | undefined;
  const at = typeof a?.at === "string" && !Number.isNaN(Date.parse(a.at)) ? new Date(a.at).toISOString() : null;
  const version = typeof a?.version === "string" ? a.version.slice(0, 16) : null;
  if (!at || !version) return;
  await supabase
    .from("booking_appointments")
    .update({ agreement_accepted_at: at, agreement_version: version })
    .eq("event_uid", input.eventUID)
    .eq("site_id", input.siteId);
}

/*
 * Called when an appointment is confirmed: saves the pet's name on the
 * appointment and adds the pet to the client's profile if it's new.
 * Best-effort; never blocks the confirmation.
 */
export async function recordAppointmentPet(input: {
  siteId: string;
  eventUID: string;
  clientEmail: string;
  petName?: string | null;
  petType?: PetType | null;
}) {
  // Dog / cat on the visit (for the Route map). Separate update: the
  // column may not exist yet, and that must not lose the pet name.
  if (input.petType) {
    await supabase
      .from("booking_appointments")
      .update({ pet_type: input.petType })
      .eq("event_uid", input.eventUID)
      .eq("site_id", input.siteId);
  }

  const petName = input.petName?.trim().slice(0, 60);
  if (!petName) return;

  await supabase
    .from("booking_appointments")
    .update({ pet_name: petName })
    .eq("event_uid", input.eventUID)
    .eq("site_id", input.siteId);

  const email = normalizeEmail(input.clientEmail);
  const { data: existing } = await supabase
    .from("client_pets")
    .select("*")
    .eq("site_id", input.siteId)
    .eq("client_email", email)
    .ilike("name", exact(petName))
    .limit(1);

  if (!existing?.length) {
    const pet: Record<string, unknown> = { site_id: input.siteId, client_email: email, name: petName };
    const { error } = await supabase
      .from("client_pets")
      .insert(input.petType ? { ...pet, species: input.petType } : pet);
    if (error && input.petType) await supabase.from("client_pets").insert(pet);
  } else if (input.petType && "species" in existing[0] && !existing[0].species) {
    await supabase.from("client_pets").update({ species: input.petType }).eq("id", existing[0].id);
  }
}
