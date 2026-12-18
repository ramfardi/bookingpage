/*
 * Importing clients from a CSV file (MoeGo, Gingr, Square, a spreadsheet...).
 * Read in the browser: parse, guess which column is which, and turn rows
 * into clients with their pets. The server (clients.ts importClients)
 * merges them into client_profiles / client_pets. Pure, safe in the browser.
 *
 * Client profiles are keyed by email. A client with only a phone number
 * gets a stand-in key (phone-16045550142@no-email.invalid), shown as
 * "No email" in the Clients tab.
 */

import { cleanPhone } from "./phone";
import { cleanVaccines, type Vaccine } from "./vaccines";

export const IMPORT_FIELDS = [
  ["name", "Client name"],
  ["firstName", "First name"],
  ["lastName", "Last name"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["address", "Address"],
  ["petName", "Pet name(s)"],
  ["petType", "Dog / cat"],
  ["breed", "Breed"],
  ["notes", "Notes"],
  ["rabies", "Rabies expiry"],
  ["vaccination", "Other vaccination expiry"],
] as const;

export type ImportField = (typeof IMPORT_FIELDS)[number][0];
export type Mapping = Partial<Record<ImportField, number>>; // field -> column index

export type ImportPet = {
  name: string;
  species: "dog" | "cat" | "other" | null;
  breed: string | null;
  vaccines: Vaccine[];
};

export type ImportClient = {
  email: string; // real (lowercase) or stand-in
  name: string | null;
  phone: string | null;
  notes: string | null;
  pets: ImportPet[];
};

export const NO_EMAIL_DOMAIN = "@no-email.invalid";
export const hasRealEmail = (email: string) => !email.endsWith(NO_EMAIL_DOMAIN);

/* RFC 4180-ish: quotes, "" escapes, commas / semicolons / tabs, CRLF. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const counts = [",", ";", "\t"].map((d) => [d, firstLine.split(d).length] as const);
  const delimiter = counts.sort((a, b) => b[1] - a[1])[0][0];

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === delimiter) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ""));
}

const key = (h: string) => h.toLowerCase().replace(/[^a-z]/g, "");

const GUESS: [ImportField, (k: string) => boolean][] = [
  ["email", (k) => k.includes("email")],
  ["phone", (k) => /phone|mobile|cell|^tel/.test(k)],
  ["firstName", (k) => /^(first|given)|firstname/.test(k) && !k.includes("pet")],
  ["lastName", (k) => /^(last|sur|family)|lastname|surname/.test(k) && !k.includes("pet")],
  ["rabies", (k) => k.includes("rabies")],
  ["vaccination", (k) => k.includes("vaccin") || k.includes("vax")],
  ["breed", (k) => k.includes("breed")],
  ["petType", (k) => /^(pettype|species|animaltype|type|animal|kind)$/.test(k)],
  ["petName", (k) => /^(pet|pets|petname|petsname|dogname|catname|dog|cat|animalname|petnames)$/.test(k)],
  ["address", (k) => /address|street/.test(k)],
  ["notes", (k) => /note|comment|memo/.test(k)],
  ["name", (k) => /^(name|fullname|clientname|customername|ownername|client|customer|owner|contactname)$/.test(k)],
];

/* Best guess at which column holds what (each column used once). */
export function guessMapping(headers: string[]): Mapping {
  const mapping: Mapping = {};
  const used = new Set<number>();
  for (const [field, test] of GUESS) {
    const i = headers.findIndex((h, idx) => !used.has(idx) && test(key(h)));
    if (i >= 0) {
      mapping[field] = i;
      used.add(i);
    }
  }
  return mapping;
}

/* "2027-03-01", "03/01/2027" (month first), "1 Mar 2027"... -> YYYY-MM-DD */
export function parseDate(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(v);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/.exec(v);
  if (m) {
    let [a, b] = [+m[1], +m[2]];
    if (a > 12 && b <= 12) [a, b] = [b, a]; // clearly day first
    const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    return iso(y, a, b);
  }
  const t = Date.parse(v);
  if (Number.isNaN(t)) return null;
  const d = new Date(t);
  return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

function iso(y: number, mo: number, d: number): string | null {
  if (y < 1990 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function speciesOf(value: string, breed: string): ImportPet["species"] {
  const v = `${value} ${breed}`.toLowerCase();
  if (/\b(cat|feline|kitten)\b/.test(v)) return "cat";
  if (/\b(dog|canine|puppy|k9)\b/.test(v)) return "dog";
  return value.trim() ? "other" : null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/*
 * Rows -> clients. Rows with the same email (or phone) become one client;
 * "Bella, Max" in the pet column becomes two pets.
 */
export function toClients(rows: string[][], mapping: Mapping): { clients: ImportClient[]; skipped: number } {
  const get = (row: string[], f: ImportField) => (mapping[f] === undefined ? "" : (row[mapping[f]!] ?? "").trim());
  const byKey = new Map<string, ImportClient>();
  let skipped = 0;

  for (const row of rows) {
    const rawEmail = get(row, "email").toLowerCase();
    const email = EMAIL.test(rawEmail) ? rawEmail : "";
    const phone = cleanPhone(get(row, "phone"));
    const id = email || (phone ? `phone-${phone.replace(/\D/g, "")}${NO_EMAIL_DOMAIN}` : "");
    if (!id) {
      skipped += 1;
      continue;
    }

    const name =
      get(row, "name") || [get(row, "firstName"), get(row, "lastName")].filter(Boolean).join(" ") || null;
    const address = get(row, "address");
    const notes = [get(row, "notes"), address ? `Address: ${address}` : ""].filter(Boolean).join("\n") || null;

    let client = byKey.get(id);
    if (!client) {
      client = { email: id, name: null, phone: null, notes: null, pets: [] };
      byKey.set(id, client);
    }
    client.name = client.name || (name ? name.slice(0, 100) : null);
    client.phone = client.phone || phone;
    if (notes && !(client.notes ?? "").includes(notes)) client.notes = [client.notes, notes].filter(Boolean).join("\n").slice(0, 4000);

    const breed = get(row, "breed").slice(0, 80);
    const vaccines = cleanVaccines([
      { name: "Rabies", expires: parseDate(get(row, "rabies")) ?? "" },
      { name: "Vaccinations", expires: parseDate(get(row, "vaccination")) ?? "" },
    ]);
    const petNames = get(row, "petName")
      .split(/\s*(?:,|;|\/|&|\band\b)\s*/i)
      .map((n) => n.trim())
      .filter(Boolean)
      .slice(0, 10);
    for (const petName of petNames) {
      const existing = client.pets.find((p) => p.name.toLowerCase() === petName.toLowerCase());
      if (existing) {
        existing.breed = existing.breed || breed || null;
        if (!existing.vaccines.length) existing.vaccines = vaccines;
        continue;
      }
      client.pets.push({
        name: petName.slice(0, 60),
        species: speciesOf(get(row, "petType"), breed),
        breed: breed || null,
        vaccines,
      });
    }
  }
  return { clients: [...byKey.values()], skipped };
}
