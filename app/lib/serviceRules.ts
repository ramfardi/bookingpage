/*
 * Pet grooming "Service rules": questions a client answers before booking a
 * NEW pet (species, weight, breed, coat, matting, age, behaviour), and per
 * service rules the owner sets in the editor (Service rules tab) that decide
 * whether that service can be booked online for this pet.
 *
 * The booking page asks "Is this your pet's first groom with us?"; on "yes"
 * it shows the questions (components/booking/NewPetCheck.tsx). If any picked
 * service isn't allowed, online booking stops and the client is asked to
 * contact the groomer. /api/send-booking-email checks the answers again and
 * adds them to the booking message for the groomer.
 *
 * A rule left empty allows everything; only questions the owner asks count.
 * Pure, safe in the browser.
 */

import type { CustomerConfig } from "./customerConfig";
import { splitCombo } from "./serviceCombo";

export type Species = "dog" | "cat";
export type WeightTier = "xs" | "s" | "m" | "l";
export type Coat = "short" | "double" | "long" | "curly";
export type AgeGroup = "young" | "adult" | "senior";
export type QuestionId = "species" | "weight" | "breed" | "coat" | "matting" | "age" | "behaviour";

export type ServiceRule = {
  species?: Species[]; // allowed (empty = all)
  weights?: WeightTier[]; // allowed (empty = all)
  coats?: Coat[]; // allowed (empty = all)
  breedsBlocked?: string[]; // not allowed
  matted?: boolean; // heavily matted / 3+ months overdue allowed (default yes)
  young?: boolean; // puppies / kittens allowed (default yes)
  senior?: boolean; // seniors allowed (default yes)
  aggressive?: boolean; // bites / aggressive allowed (default yes)
  anxious?: boolean; // severe anxiety allowed (default yes)
};

export type ServiceRulesConfig = {
  enabled: boolean;
  ask?: Partial<Record<QuestionId, boolean>>; // default: every question asked
  rules?: Record<string, ServiceRule>; // by service name
};

export type IntakeAnswers = {
  species?: Species;
  weight?: WeightTier;
  breed?: string;
  coat?: Coat;
  matted?: boolean;
  age?: AgeGroup;
  aggressive?: boolean;
  anxious?: boolean;
};

export const QUESTIONS: { id: QuestionId; label: string }[] = [
  { id: "species", label: "Dog or cat" },
  { id: "weight", label: "Approximate weight" },
  { id: "breed", label: "Breed (or main mix)" },
  { id: "coat", label: "Coat type" },
  { id: "matting", label: "Matting / overdue for a groom" },
  { id: "age", label: "Age (puppy / kitten, senior)" },
  { id: "behaviour", label: "Behaviour (biting, aggression, severe anxiety)" },
];

export const SPECIES: { id: Species; label: string; emoji: string }[] = [
  { id: "dog", label: "Dog", emoji: "🐕" },
  { id: "cat", label: "Cat", emoji: "🐈" },
];

export const WEIGHTS: { id: WeightTier; label: string }[] = [
  { id: "xs", label: "Under 20 lb (under 9 kg)" },
  { id: "s", label: "20–45 lb (9–20 kg)" },
  { id: "m", label: "45–80 lb (20–36 kg)" },
  { id: "l", label: "Over 80 lb (over 36 kg)" },
];

export const COATS: { id: Coat; label: string }[] = [
  { id: "short", label: "Short / smooth" },
  { id: "double", label: "Double coat (heavy shedding)" },
  { id: "long", label: "Long / silky" },
  { id: "curly", label: "Curly / doodle" },
];

export const AGES: { id: AgeGroup; label: string; cat: string }[] = [
  { id: "young", label: "Puppy (under 6 months)", cat: "Kitten (under 6 months)" },
  { id: "adult", label: "Adult", cat: "Adult" },
  { id: "senior", label: "Senior (10+ years)", cat: "Senior (10+ years)" },
];

export const MIXED = "Mixed breed / not sure";

export const DOG_BREEDS = [
  "Afghan Hound", "Airedale Terrier", "Akita", "Alaskan Malamute", "Australian Cattle Dog", "Australian Shepherd",
  "Basset Hound", "Beagle", "Bernedoodle", "Bernese Mountain Dog", "Bichon Frise", "Border Collie", "Boston Terrier",
  "Boxer", "Bulldog", "Cairn Terrier", "Cavalier King Charles Spaniel", "Cavapoo", "Chihuahua", "Chow Chow",
  "Cockapoo", "Cocker Spaniel", "Collie", "Corgi", "Dachshund", "Dalmatian", "Doberman", "French Bulldog",
  "German Shepherd", "Golden Retriever", "Goldendoodle", "Great Dane", "Great Pyrenees", "Havanese", "Husky",
  "Jack Russell Terrier", "Labradoodle", "Labrador Retriever", "Lhasa Apso", "Maltese", "Maltipoo", "Mastiff",
  "Miniature Schnauzer", "Newfoundland", "Old English Sheepdog", "Papillon", "Pekingese", "Pit Bull / Staffy",
  "Pomeranian", "Poodle (standard)", "Poodle (toy / miniature)", "Portuguese Water Dog", "Pug", "Rottweiler",
  "Saint Bernard", "Samoyed", "Schnauzer (standard / giant)", "Scottish Terrier", "Sheepdog / Sheltie", "Shih Tzu",
  "Soft Coated Wheaten Terrier", "Springer Spaniel", "West Highland Terrier", "Yorkshire Terrier",
];

export const CAT_BREEDS = [
  "Domestic Shorthair", "Domestic Medium Hair", "Domestic Longhair", "Abyssinian", "Bengal", "British Shorthair",
  "Devon Rex", "Exotic Shorthair", "Himalayan", "Maine Coon", "Norwegian Forest Cat", "Persian", "Ragdoll",
  "Russian Blue", "Scottish Fold", "Siamese", "Siberian", "Sphynx",
];

export const breedsFor = (species?: Species) => (species === "cat" ? CAT_BREEDS : DOG_BREEDS);

/* The questions the owner asks (all of them unless switched off). */
export function askedQuestions(cfg?: ServiceRulesConfig | null): QuestionId[] {
  return QUESTIONS.map((q) => q.id).filter((id) => cfg?.ask?.[id] !== false);
}

/* Pet sites with the rules switched on and at least one question asked. */
export function rulesActive(customer: Pick<CustomerConfig, "templateId" | "serviceRules">): boolean {
  return customer.templateId === "pet" && customer.serviceRules?.enabled === true && askedQuestions(customer.serviceRules).length > 0;
}

/* Every asked drop-down question has an answer (on/off ones are always answered). */
export function answersComplete(cfg: ServiceRulesConfig | undefined, a: IntakeAnswers): boolean {
  const asked = new Set(askedQuestions(cfg));
  return (
    (!asked.has("species") || Boolean(a.species)) &&
    (!asked.has("weight") || Boolean(a.weight)) &&
    (!asked.has("breed") || Boolean(a.breed)) &&
    (!asked.has("coat") || Boolean(a.coat)) &&
    (!asked.has("age") || Boolean(a.age))
  );
}

const norm = (s: string) => s.trim().toLowerCase();

export function ruleFor(cfg: ServiceRulesConfig | undefined, service: string): ServiceRule | null {
  const rules = cfg?.rules ?? {};
  const key = Object.keys(rules).find((k) => norm(k) === norm(service));
  return key ? rules[key] : null;
}

/* Does the rule allow this pet? Only asked questions count. */
export function ruleAllows(rule: ServiceRule | null, a: IntakeAnswers, asked: QuestionId[]): boolean {
  if (!rule) return true;
  const q = new Set(asked);
  const inList = <T,>(list: T[] | undefined, v: T | undefined) => !list?.length || v === undefined || list.includes(v);
  if (q.has("species") && !inList(rule.species, a.species)) return false;
  if (q.has("weight") && !inList(rule.weights, a.weight)) return false;
  if (q.has("coat") && !inList(rule.coats, a.coat)) return false;
  if (q.has("breed") && a.breed && (rule.breedsBlocked ?? []).some((b) => norm(b) === norm(a.breed!))) return false;
  if (q.has("matting") && a.matted && rule.matted === false) return false;
  if (q.has("age") && a.age === "young" && rule.young === false) return false;
  if (q.has("age") && a.age === "senior" && rule.senior === false) return false;
  if (q.has("behaviour") && a.aggressive && rule.aggressive === false) return false;
  if (q.has("behaviour") && a.anxious && rule.anxious === false) return false;
  return true;
}

/* The booked services (one, or several joined with " + ") this pet can't have online. */
export function blockedServices(customer: CustomerConfig, service: string, a: IntakeAnswers): string[] {
  const cfg = customer.serviceRules;
  const asked = askedQuestions(cfg);
  return splitCombo(customer, service).filter((s) => !ruleAllows(ruleFor(cfg, s), a, asked));
}

/* Answers from the browser, checked (anything unknown is dropped). */
export function cleanAnswers(raw: unknown): IntakeAnswers | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const pick = <T extends string>(v: unknown, ok: readonly T[]) => (ok.includes(v as T) ? (v as T) : undefined);
  const species = pick(r.species, ["dog", "cat"] as const);
  const breed = typeof r.breed === "string" ? r.breed.replace(/\s+/g, " ").trim().slice(0, 60) : "";
  return {
    species,
    weight: pick(r.weight, ["xs", "s", "m", "l"] as const),
    breed: breed || undefined,
    coat: pick(r.coat, ["short", "double", "long", "curly"] as const),
    matted: r.matted === true,
    age: pick(r.age, ["young", "adult", "senior"] as const),
    aggressive: r.aggressive === true,
    anxious: r.anxious === true,
  };
}

/* The answers as text for the groomer (top of the booking message). */
export function intakeSummary(cfg: ServiceRulesConfig | undefined, a: IntakeAnswers): string {
  const asked = new Set(askedQuestions(cfg));
  const label = <T extends string>(list: { id: T; label: string }[], v?: T) => list.find((x) => x.id === v)?.label;
  const lines = [
    asked.has("species") && a.species && `Pet: ${label(SPECIES, a.species)}`,
    asked.has("weight") && a.weight && `Weight: ${label(WEIGHTS, a.weight)}`,
    asked.has("breed") && a.breed && `Breed: ${a.breed}`,
    asked.has("coat") && a.coat && `Coat: ${label(COATS, a.coat)}`,
    asked.has("matting") && `Heavily matted / 3+ months overdue: ${a.matted ? "Yes" : "No"}`,
    asked.has("age") && a.age && `Age: ${AGES.find((x) => x.id === a.age)?.[a.species === "cat" ? "cat" : "label"]}`,
    asked.has("behaviour") && `Bites / aggressive: ${a.aggressive ? "Yes" : "No"}`,
    asked.has("behaviour") && `Severe anxiety: ${a.anxious ? "Yes" : "No"}`,
  ].filter(Boolean) as string[];
  return lines.length ? ["New pet (first groom):", ...lines.map((l) => `• ${l}`)].join("\n") : "";
}
