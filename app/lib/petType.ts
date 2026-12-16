/*
 * Dog / cat / other (pet grooming). Chosen on the booking form, saved on
 * the appointment (pet_type) and the pet's profile (client_pets.species).
 * SQL: supabase/route_map.sql. Pure, safe in the browser.
 */

export const PET_TYPES = ["dog", "cat", "other"] as const;
export type PetType = (typeof PET_TYPES)[number];

export const PET_TYPE_LABEL: Record<PetType, string> = { dog: "Dog", cat: "Cat", other: "Other" };
export const PET_TYPE_ICON: Record<PetType, string> = { dog: "🐶", cat: "🐱", other: "🐾" };

export function cleanPetType(value: unknown): PetType | null {
  const v = String(value ?? "").trim().toLowerCase();
  return (PET_TYPES as readonly string[]).includes(v) ? (v as PetType) : null;
}

/*
 * Best guess for the map icon: what the client chose, else the pet's
 * profile, else the service name ("Cat Groom" -> cat), else dog.
 */
export function resolvePetType(input: {
  petType?: unknown;
  species?: unknown;
  service?: string | null;
}): { type: PetType; guessed: boolean } {
  const chosen = cleanPetType(input.petType) ?? cleanPetType(input.species);
  if (chosen) return { type: chosen, guessed: false };
  if (/\b(cat|cats|kitten|kittens|feline)\b/i.test(input.service ?? "")) return { type: "cat", guessed: true };
  return { type: "dog", guessed: true };
}
