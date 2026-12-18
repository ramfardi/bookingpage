/*
 * Vaccination records on a client's pet (client_pets.vaccines, see
 * supabase/sms_vaccines.sql): [{ name: "Rabies", expires: "2027-03-01" }].
 * The older single date (vaccination_expiry) still counts as one record.
 * Pure, safe in the browser.
 */

export type Vaccine = { name: string; expires: string }; // YYYY-MM-DD

export const DOG_VACCINES = ["Rabies", "DHPP (distemper combo)", "Bordetella (kennel cough)", "Leptospirosis"];
export const CAT_VACCINES = ["Rabies", "FVRCP (feline distemper combo)", "FeLV"];

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX = 10;

export function cleanVaccines(value: unknown): Vaccine[] {
  if (!Array.isArray(value)) return [];
  const out: Vaccine[] = [];
  for (const v of value) {
    const name = String((v as Vaccine)?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
    const expires = String((v as Vaccine)?.expires ?? "").trim();
    if (name && DATE.test(expires)) out.push({ name, expires });
    if (out.length >= MAX) break;
  }
  return out;
}

/* The earliest expiry, kept in vaccination_expiry for older screens. */
export const earliestExpiry = (list: Vaccine[]) =>
  list.length ? list.map((v) => v.expires).sort()[0] : null;

/* A pet's records, including the older single date. */
export function petVaccines(pet?: { vaccines?: unknown; vaccination_expiry?: string | null } | null): Vaccine[] {
  const list = cleanVaccines(pet?.vaccines);
  if (list.length) return list;
  const legacy = pet?.vaccination_expiry ?? "";
  return DATE.test(legacy) ? [{ name: "Vaccinations", expires: legacy }] : [];
}

const dayNumber = (date: string) => Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) / 86_400_000;

/* expired / due within 30 days / ok, compared with a day (default today). */
export function vaccineState(expires: string, onDate?: string): "expired" | "soon" | "ok" {
  const ref = onDate && DATE.test(onDate) ? onDate : new Date().toLocaleDateString("en-CA");
  const days = dayNumber(expires) - dayNumber(ref);
  if (days < 0) return "expired";
  if (days <= 30) return "soon";
  return "ok";
}

export function shortDate(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/*
 * For a visit: a vaccine that will have expired by the visit day (red),
 * or one expiring within 30 days of it (amber). Null if all is fine or
 * nothing is recorded.
 */
export function vaccineAlert(
  pet: { vaccines?: unknown; vaccination_expiry?: string | null } | null | undefined,
  visitDate: string
): { level: "expired" | "soon"; text: string } | null {
  const list = petVaccines(pet);
  const expired = list.filter((v) => vaccineState(v.expires, visitDate) === "expired");
  if (expired.length) {
    return { level: "expired", text: `${expired.map((v) => v.name.replace(/ \(.*\)$/, "")).join(", ")} expired ${shortDate(expired[0].expires)}` };
  }
  const soon = list.filter((v) => vaccineState(v.expires, visitDate) === "soon");
  if (soon.length) {
    return { level: "soon", text: `${soon.map((v) => v.name.replace(/ \(.*\)$/, "")).join(", ")} expires ${shortDate(soon[0].expires)}` };
  }
  return null;
}
