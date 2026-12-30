import "server-only";
import { onlySpecies } from "@/app/lib/petKinds";

import { SafeResend as Resend } from "@/app/lib/safeResend";
import { getSupabase } from "@/app/lib/supabase";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { clientLanguage } from "@/app/lib/i18n";
import { trackEmailUsage } from "@/app/lib/emailUsage";
import { earliestExpiry, petVaccines } from "@/app/lib/vaccines";
import { petProfileUrl, readPetProfileToken, type PetProfileRef } from "@/app/lib/petProfileLinks";
import { petProfileRequestEmail, petProfileUpdatedEmail } from "@/app/lib/email/appointmentEmails";
import type { IntakeAnswers } from "@/app/lib/serviceRules";
import {
  cleanOwnerInfo, cleanSharedPet, profileChanges, profileFromIntake,
  type GroomerPet, type ProfileVisit, type SharedPet,
} from "@/app/lib/petProfile";

/*
 * Shared pet profiles (see app/lib/petProfile.ts): load and save for the
 * /pet-profile page, the groomer's "owner changed the profile" email, and
 * the "fill in your pet's profile" email after a first booking.
 * SQL: supabase/pet_profiles.sql.
 */

const supabase = getSupabase();
const resend = () => new Resend(process.env.RESEND_API_KEY!);

export class ProfileError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

const exact = (value: string) => value.replace(/[\\%_]/g, (c) => "\\" + c);
const norm = (email: string) => email.trim().toLowerCase();
const MISSING_SQL = /owner_info|owner_updated_at|profile_requested_at/i;

async function loadSite(siteId: string): Promise<CustomerConfig | null> {
  const { data } = await supabase.from("sites").select("data").eq("site_id", siteId).maybeSingle();
  return (data?.data as CustomerConfig | undefined) ?? null;
}

type Resolved = {
  ref: PetProfileRef;
  customer: CustomerConfig;
  email: string;
  petName: string;
  petType: string | null;
  row: Record<string, unknown> | null;
};

async function findPet(siteId: string, email: string, petName: string) {
  if (!petName) return null;
  const { data } = await supabase
    .from("client_pets")
    .select("*")
    .eq("site_id", siteId)
    .eq("client_email", norm(email))
    .ilike("name", exact(petName))
    .limit(1);
  return (data?.[0] as Record<string, unknown> | undefined) ?? null;
}

async function resolve(token: string | null | undefined): Promise<Resolved> {
  const ref = readPetProfileToken(token);
  if (!ref) throw new ProfileError("This link isn't valid. Please use the link from your latest email.", 404);
  const customer = await loadSite(ref.siteId);
  if (!customer) throw new ProfileError("This business couldn't be found.", 404);

  let email: string;
  let petName: string;
  let petType: string | null = null;
  if ("eventUID" in ref) {
    const { data } = await supabase
      .from("booking_appointments")
      .select("*")
      .eq("site_id", ref.siteId)
      .eq("event_uid", ref.eventUID)
      .maybeSingle();
    if (!data) throw new ProfileError("We couldn't find this appointment. It may have been cancelled.", 404);
    email = norm(String(data.customer_email ?? ""));
    petName = String(data.pet_name ?? "").trim();
    petType = (data.pet_type as string | null) ?? null;
  } else {
    email = norm(ref.email);
    petName = ref.petName.trim();
  }
  return { ref, customer, email, petName, petType, row: await findPet(ref.siteId, email, petName) };
}

function sharedFrom(row: Record<string, unknown> | null, petName: string, petType: string | null): SharedPet {
  const species = (row?.species ?? petType) as string | null;
  return {
    id: (row?.id as string | undefined) ?? null,
    name: String(row?.name ?? petName ?? ""),
    species: species === "dog" || species === "cat" || species === "other" ? species : null,
    breed: String(row?.breed ?? ""),
    size: String(row?.size ?? ""),
    coat: String(row?.coat ?? ""),
    allergies: String(row?.allergies ?? ""),
    preferred_cut: String(row?.preferred_cut ?? ""),
    vaccines: petVaccines(row as { vaccines?: unknown; vaccination_expiry?: string | null } | null),
    owner: cleanOwnerInfo(row?.owner_info),
  };
}

function groomerFrom(row: Record<string, unknown> | null): GroomerPet {
  const d = row?.difficulty;
  return {
    temperament: String(row?.temperament ?? ""),
    notes: String(row?.notes ?? ""),
    difficulty: d === "easy" || d === "medium" || d === "hard" ? d : null,
    groom_minutes: row?.groom_minutes != null ? Number(row.groom_minutes) : null,
    health_issues: Boolean(row?.health_issues),
    health_notes: String(row?.health_notes ?? ""),
  };
}

async function visitsFor(siteId: string, customer: CustomerConfig, email: string, petName: string): Promise<ProfileVisit[]> {
  if (!petName) return [];
  const { data } = await supabase
    .from("booking_appointments")
    .select("appointment_at, service, status")
    .eq("site_id", siteId)
    .ilike("customer_email", exact(email))
    .ilike("pet_name", exact(petName))
    .order("appointment_at", { ascending: false })
    .limit(60);
  const tz = customer.timeZone?.trim() || undefined;
  const now = Date.now();
  return (data ?? []).map((r) => {
    const at = new Date(String(r.appointment_at));
    let date: string;
    try {
      date = at.toLocaleDateString("en-CA", tz ? { timeZone: tz } : {});
    } catch {
      date = at.toISOString().slice(0, 10);
    }
    const status = String(r.status ?? "confirmed");
    return {
      date,
      service: String(r.service ?? ""),
      status: status === "done" ? "done" : status === "no_show" ? "no_show" : at.getTime() > now ? "upcoming" : "confirmed",
    };
  });
}

/* ---------------- read ---------------- */

export async function getPetProfile(token: string | null | undefined) {
  const r = await resolve(token);
  const business = {
    name: r.customer.businessName || "Your groomer",
    logoUrl: r.customer.branding?.logoUrl || null,
    phone: r.customer.contact?.phone?.trim() || null,
    // The pet's owner sees the profile in the site's client language.
    language: clientLanguage(r.customer),
    // Dogs only / cats only (app/lib/petKinds.ts): no dog / cat choice on the profile.
    onlySpecies: onlySpecies(r.customer),
  };
  if (r.ref.groomer && !(await ownerCanAccess(r.ref.siteId))) {
    return { role: "groomer" as const, needsVerify: true, siteId: r.ref.siteId, business };
  }
  return {
    role: r.ref.groomer ? ("groomer" as const) : ("owner" as const),
    needsVerify: false,
    siteId: r.ref.siteId,
    business,
    clientEmail: r.ref.groomer ? r.email : null,
    pet: sharedFrom(r.row, r.petName, r.petType),
    groomer: r.ref.groomer ? groomerFrom(r.row) : null,
    ownerUpdatedAt: r.ref.groomer ? ((r.row?.owner_updated_at as string | null) ?? null) : null,
    visits: await visitsFor(r.ref.siteId, r.customer, r.email, r.row ? String(r.row.name) : r.petName),
  };
}

/* ---------------- save ---------------- */

export async function savePetProfile(token: string | null | undefined, body: { pet?: unknown; groomer?: unknown }) {
  const r = await resolve(token);
  const isGroomer = r.ref.groomer;
  if (isGroomer && !(await ownerCanAccess(r.ref.siteId))) throw new ProfileError("Please verify it's you first.", 403);

  const next = cleanSharedPet(body.pet);
  if (!next.name) throw new ProfileError("Please enter your pet's name.");
  const before = sharedFrom(r.row, r.petName, r.petType);

  const fields: Record<string, unknown> = {
    name: next.name,
    breed: next.breed || null,
    size: next.size || null,
    coat: next.coat || null,
    allergies: next.allergies || null,
    preferred_cut: next.preferred_cut || null,
    vaccines: next.vaccines,
    vaccination_expiry: earliestExpiry(next.vaccines),
    owner_info: next.owner,
    updated_at: new Date().toISOString(),
    ...(next.species ? { species: next.species } : {}),
  };
  if (!isGroomer) fields.owner_updated_at = new Date().toISOString();
  if (isGroomer && body.groomer && typeof body.groomer === "object") {
    const g = body.groomer as Record<string, unknown>;
    const d = g.difficulty;
    const m = g.groom_minutes === null || g.groom_minutes === "" ? null : Math.round(Number(g.groom_minutes));
    Object.assign(fields, {
      temperament: String(g.temperament ?? "").trim().slice(0, 200) || null,
      notes: String(g.notes ?? "").trim().slice(0, 4000) || null,
      difficulty: d === "easy" || d === "medium" || d === "hard" ? d : null,
      groom_minutes: m !== null && m >= 5 && m <= 720 ? m : null,
      health_issues: g.health_issues === true,
      health_notes: String(g.health_notes ?? "").trim().slice(0, 2000) || null,
    });
  }

  const result = r.row
    ? await supabase.from("client_pets").update(fields).eq("id", String(r.row.id)).eq("site_id", r.ref.siteId)
    : await supabase.from("client_pets").insert({ ...fields, site_id: r.ref.siteId, client_email: r.email });
  if (result.error) {
    if (MISSING_SQL.test(result.error.message)) throw new ProfileError("Pet profiles aren't set up yet (run supabase/pet_profiles.sql).", 500);
    throw new ProfileError("Could not save the profile. Please try again.", 500);
  }

  // New or renamed pet: keep the visit history attached to it.
  const oldName = r.row ? String(r.row.name) : r.petName;
  if (oldName && oldName.toLowerCase() !== next.name.toLowerCase()) {
    await supabase
      .from("booking_appointments")
      .update({ pet_name: next.name })
      .eq("site_id", r.ref.siteId)
      .ilike("customer_email", exact(r.email))
      .ilike("pet_name", exact(oldName));
  } else if (!oldName && "eventUID" in r.ref) {
    await supabase.from("booking_appointments").update({ pet_name: next.name }).eq("site_id", r.ref.siteId).eq("event_uid", r.ref.eventUID);
  }

  // The pet's owner changed something: tell the groomer what.
  if (!isGroomer) {
    const changes = profileChanges(before, next);
    const to = r.customer.email?.bookingNotifications?.trim();
    if (changes.length && to) {
      const groomerUrl = petProfileUrl({ siteId: r.ref.siteId, email: r.email, petName: next.name, groomer: true });
      const email = petProfileUpdatedEmail({ customer: r.customer, petName: next.name, clientEmail: r.email, changes, profileUrl: groomerUrl, isNew: !r.row });
      const { error } = await resend().emails.send({
        from: "SimpleBookMe <booking@simplebookme.com>",
        to,
        replyTo: r.email,
        subject: email.subject,
        html: email.html,
        text: email.text,
        tags: [{ name: "category", value: "pet_profile_updated" }],
      });
      if (error) console.error("Pet profile update email failed:", error);
      else await trackEmailUsage(r.ref.siteId);
    }
  }
  return { ok: true };
}

/* ---------------- after a first booking ---------------- */

/*
 * Booking answers (Service rules) go straight onto the pet's profile, only
 * where it's still empty, so the owner is never asked the same thing twice.
 */
export async function applyIntakeToPet(siteId: string, email: string, petName: string, intake: IntakeAnswers | null) {
  if (!intake || !petName.trim()) return;
  const row = await findPet(siteId, email, petName.trim());
  if (!row) return;
  const p = profileFromIntake(intake);
  const update: Record<string, unknown> = {};
  if (p.species && !row.species) update.species = p.species;
  if (p.breed && !row.breed) update.breed = p.breed;
  if (p.size && !row.size) update.size = p.size;
  if (p.coat && !row.coat) update.coat = p.coat;
  update.owner_info = { ...p.owner, ...cleanOwnerInfo(row.owner_info) };
  const { error } = await supabase.from("client_pets").update(update).eq("id", String(row.id));
  if (error && MISSING_SQL.test(error.message)) {
    delete update.owner_info;
    if (Object.keys(update).length) await supabase.from("client_pets").update(update).eq("id", String(row.id));
  }
}

/* "Tell us about {pet}": emailed once per pet, after its first booking is confirmed. */
export async function sendPetProfileRequest(input: {
  siteId: string;
  customer: CustomerConfig;
  eventUID: string;
  clientEmail: string;
  clientName?: string;
  petName: string;
  prefilled: boolean; // the booking questions were answered
}) {
  const petName = input.petName.trim();
  const row = petName ? await findPet(input.siteId, input.clientEmail, petName) : null;
  if (row?.profile_requested_at) return; // already asked
  const email = petProfileRequestEmail({
    customer: input.customer,
    clientName: input.clientName,
    petName,
    prefilled: input.prefilled,
    profileUrl: petProfileUrl({ siteId: input.siteId, eventUID: input.eventUID, groomer: false }),
  });
  const replyTo = input.customer.email?.replyTo?.trim() || input.customer.contact?.email?.trim() || input.customer.email?.bookingNotifications?.trim();
  const { error } = await resend().emails.send(
    {
      from: `${(input.customer.businessName || "Booking").replace(/[<>"]/g, "").slice(0, 60)} <booking@simplebookme.com>`,
      to: input.clientEmail,
      ...(replyTo ? { replyTo } : {}),
      subject: email.subject,
      html: email.html,
      text: email.text,
      tags: [{ name: "category", value: "pet_profile_request" }],
    },
    { idempotencyKey: `pet-profile-request/${input.eventUID}`.slice(0, 256) }
  );
  if (error) {
    console.error("Pet profile request email failed:", error);
    return;
  }
  await trackEmailUsage(input.siteId);
  if (row) await supabase.from("client_pets").update({ profile_requested_at: new Date().toISOString() }).eq("id", String(row.id));
}
