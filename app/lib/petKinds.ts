import type { CustomerConfig } from "./customerConfig";

/*
 * Which pets a groomer works with (customer.petsGroomed): "dogs", "cats" or
 * "both" (the default, also for sites made before the question). With one
 * kind, every dog / cat choice is hidden (booking form, new-pet questions,
 * pet profile, Clients, owner bookings, service rules) and filled in, and
 * search titles say "Dog Grooming" or "Cat Grooming". Pure, browser-safe.
 */

export type PetsGroomed = "dogs" | "cats" | "both";

export const petsGroomed = (c: Pick<CustomerConfig, "petsGroomed"> | null | undefined): PetsGroomed =>
  c?.petsGroomed === "dogs" || c?.petsGroomed === "cats" ? c.petsGroomed : "both";

/* The only species, when the groomer does just one; null when both. */
export const onlySpecies = (c: Pick<CustomerConfig, "petsGroomed"> | null | undefined): "dog" | "cat" | null => {
  const p = petsGroomed(c);
  return p === "dogs" ? "dog" : p === "cats" ? "cat" : null;
};

/* Services that are only about cats / dogs, by name ("Cat Groom", "Puppy's first groom"). */
export const isCatService = (name: string) => /\b(cats?|kittens?|feline)\b/i.test(name);
export const isDogService = (name: string) => /\b(dogs?|pupp(y|ies)|canine|doodle)\b/i.test(name);
