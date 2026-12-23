/*
 * Shared pet profile (pet grooming): one profile per pet that both the
 * pet's owner and the groomer can open from booking emails and edit.
 *
 * - Shared fields live in client_pets' own columns (name, species, breed,
 *   size, coat, allergies, preferred cut, vaccines), the same ones the
 *   groomer edits in Clients.
 * - What only the owner tells us (birthday, vet, health, medications...)
 *   is in client_pets.owner_info (supabase/pet_profiles.sql).
 * - Groomer-only fields (difficulty, groom time, health issues, groomer
 *   notes, temperament) are never sent to the owner.
 *
 * Pure, safe in the browser.
 */

import { cleanVaccines, type Vaccine } from "./vaccines";
import { AGES, COATS, WEIGHTS, type AgeGroup, type IntakeAnswers } from "./serviceRules";

export type OwnerInfo = {
  birthday?: string; // YYYY-MM-DD (approximate is fine)
  ageGroup?: AgeGroup; // from the booking questions
  sex?: "male" | "female";
  fixed?: boolean; // spayed / neutered
  medical?: string; // conditions, injuries, skin issues
  medications?: string;
  vetName?: string;
  vetPhone?: string;
  emergencyContact?: string;
  ownerNotes?: string; // "anything we should know"
  // From the booking questions (Service rules), editable here.
  aggressive?: boolean;
  anxious?: boolean;
  matted?: boolean;
};

/* What the pet's owner sees and edits. */
export type SharedPet = {
  id: string | null;
  name: string;
  species: "dog" | "cat" | "other" | null;
  breed: string;
  size: string;
  coat: string;
  allergies: string;
  preferred_cut: string;
  vaccines: Vaccine[];
  owner: OwnerInfo;
};

/* The groomer also sees and edits these. */
export type GroomerPet = {
  temperament: string;
  notes: string;
  difficulty: "easy" | "medium" | "hard" | null;
  groom_minutes: number | null;
  health_issues: boolean;
  health_notes: string;
};

export type ProfileVisit = { date: string; service: string; status: "upcoming" | "done" | "no_show" | "confirmed" };

export const SIZE_OPTIONS = WEIGHTS.map((w) => w.label);
export const COAT_OPTIONS = COATS.map((c) => c.label);

const str = (v: unknown, max: number) => String(v ?? "").replace(/\s+$/g, "").trim().slice(0, max);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function cleanOwnerInfo(raw: unknown): OwnerInfo {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: OwnerInfo = {};
  const birthday = str(r.birthday, 10);
  if (DATE.test(birthday)) out.birthday = birthday;
  if (AGES.some((a) => a.id === r.ageGroup)) out.ageGroup = r.ageGroup as AgeGroup;
  if (r.sex === "male" || r.sex === "female") out.sex = r.sex;
  if (typeof r.fixed === "boolean") out.fixed = r.fixed;
  for (const [k, max] of [["medical", 1000], ["medications", 600], ["vetName", 100], ["vetPhone", 40], ["emergencyContact", 160], ["ownerNotes", 2000]] as const) {
    const v = str(r[k], max);
    if (v) out[k] = v;
  }
  for (const k of ["aggressive", "anxious", "matted"] as const) if (typeof r[k] === "boolean") out[k] = r[k] as boolean;
  return out;
}

export function cleanSharedPet(raw: unknown): Omit<SharedPet, "id"> {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const species = r.species === "dog" || r.species === "cat" || r.species === "other" ? r.species : null;
  return {
    name: str(r.name, 60),
    species,
    breed: str(r.breed, 80),
    size: str(r.size, 40),
    coat: str(r.coat, 80),
    allergies: str(r.allergies, 300),
    preferred_cut: str(r.preferred_cut, 300),
    vaccines: cleanVaccines(r.vaccines),
    owner: cleanOwnerInfo(r.owner),
  };
}

/* The booking answers (Service rules) as profile values, so they're never asked twice. */
export function profileFromIntake(a: IntakeAnswers): { species?: "dog" | "cat"; breed?: string; size?: string; coat?: string; owner: OwnerInfo } {
  return {
    species: a.species,
    breed: a.breed,
    size: WEIGHTS.find((w) => w.id === a.weight)?.label,
    coat: COATS.find((c) => c.id === a.coat)?.label,
    owner: cleanOwnerInfo({ ageGroup: a.age, aggressive: a.aggressive, anxious: a.anxious, matted: a.matted }),
  };
}

const LABELS: Record<string, string> = {
  name: "Name", species: "Dog / cat", breed: "Breed", size: "Size", coat: "Coat", allergies: "Allergies",
  preferred_cut: "Preferred cut", vaccines: "Vaccinations",
  birthday: "Birthday", ageGroup: "Age", sex: "Sex", fixed: "Spayed / neutered", medical: "Health conditions",
  medications: "Medications", vetName: "Vet", vetPhone: "Vet phone", emergencyContact: "Emergency contact",
  ownerNotes: "Notes from the owner", aggressive: "Bites / aggressive", anxious: "Severe anxiety", matted: "Matted / overdue",
};

const show = (v: unknown): string => {
  if (v === undefined || v === null || v === "") return "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) return v.length ? v.map((x: Vaccine) => `${x.name} (expires ${x.expires})`).join(", ") : "—";
  return String(v);
};

/* "Breed: Poodle → Goldendoodle" lines for the groomer's notification email. */
export function profileChanges(before: Omit<SharedPet, "id">, after: Omit<SharedPet, "id">): string[] {
  const out: string[] = [];
  const cmp = (key: string, a: unknown, b: unknown) => {
    if (JSON.stringify(a ?? "") !== JSON.stringify(b ?? "")) out.push(`${LABELS[key] ?? key}: ${show(a)} → ${show(b)}`);
  };
  for (const k of ["name", "species", "breed", "size", "coat", "allergies", "preferred_cut", "vaccines"] as const) cmp(k, before[k], after[k]);
  const keys = new Set([...Object.keys(before.owner), ...Object.keys(after.owner)]);
  for (const k of keys) cmp(k, before.owner[k as keyof OwnerInfo], after.owner[k as keyof OwnerInfo]);
  return out;
}
