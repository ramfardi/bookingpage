import type { CustomerConfig, PricingItem, ScheduleConfig, ScheduleDay } from "./customerConfig";

/*
 * Staff (pet grooming, Pro and Pro Plus): groomers who work with the
 * owner. Pure, safe in the browser and on the server.
 *
 * - Saved with the site (customer.staff). No logins: the owner manages
 *   the team in the editor (Team tab).
 * - The owner is always a groomer too. Appointments store staff_id
 *   (booking_appointments, booking_holds); null means the owner.
 * - Each extra groomer is a paid seat (entitlements.staffSeats): during
 *   the free start TRIAL_STAFF_SEATS, then what the subscription pays for.
 *   Only the first `seats` visible groomers can be booked.
 * - Removing a groomer hides them (hidden: true). Their appointments then
 *   count as the owner's (staffIdFor).
 * - Not offered until NEXT_PUBLIC_STAFF=on (English sites only for now).
 *
 * Each groomer has a private "My day" link (no login, app/lib/staffDay.ts)
 * and, optionally, a morning email. Earnings: app/lib/staffEarnings.ts.
 *
 * Clock in / out (TIME_CLOCK): groomers clock in on their "My day" page,
 * the owner sees and fixes hours on the Team tab (app/lib/timeClock.ts).
 */

export const OWNER_STAFF_ID = "owner";

/* Free extra groomers during the free start. */
export const TRIAL_STAFF_SEATS = 3;

/* Most groomers a team can have (owner not counted). */
export const MAX_STAFF = 20;

/* Pro Plus: texts a month included for each extra groomer (on top of PRO_PLUS_TEXTS), when groomers can reply ($8 seats). */
export const STAFF_TEXTS = 200;
/* Receive-only seats ($5): replies are forwarded to the groomer's cell, who can't answer through the business number. */
export const STAFF_FORWARD_TEXTS = 120;

/* Clock in / out for groomers. Needs supabase/time_clock.sql, then NEXT_PUBLIC_TIME_CLOCK=on. */
export const TIME_CLOCK = process.env.NEXT_PUBLIC_TIME_CLOCK === "on";

export const staffOffered = () => process.env.NEXT_PUBLIC_STAFF === "on";

/* Monthly price per extra groomer. Must match the Stripe price in STRIPE_PRICE_PET_STAFF. */
export const STAFF_PRICE = Number(process.env.NEXT_PUBLIC_STAFF_PRICE) > 0 ? Number(process.env.NEXT_PUBLIC_STAFF_PRICE) : 5;
export const staffPriceText = () => `$${STAFF_PRICE % 1 ? STAFF_PRICE.toFixed(2) : STAFF_PRICE}`;

/* Seat price when groomers can reply to clients through the business number (Pro Plus). Must match STRIPE_PRICE_PET_STAFF_REPLY. */
export const STAFF_REPLY_PRICE = Number(process.env.NEXT_PUBLIC_STAFF_REPLY_PRICE) > 0 ? Number(process.env.NEXT_PUBLIC_STAFF_REPLY_PRICE) : 8;
export const staffReplyPriceText = () => `$${STAFF_REPLY_PRICE % 1 ? STAFF_REPLY_PRICE.toFixed(2) : STAFF_REPLY_PRICE}`;

export type StaffMember = {
  id: string; // permanent
  name: string;
  color?: string; // calendar colour
  photo?: string; // image URL (optional)
  services?: string[]; // services they do; empty or missing = all
  days?: Partial<Record<ScheduleDay, string[]>>; // own weekly hours; missing = the business hours
  hidden?: boolean; // removed: kept for old appointments
  email?: string; // their "My day" morning email (optional)
  morningEmail?: boolean; // false = no morning email (default on when there's an email)
  linkVersion?: number; // bumped to reset their private "My day" link
  pay?: PayRate[]; // commission history, oldest first (earnings, app/lib/staffEarnings.ts)
  hourly?: HourlyRate[]; // hourly pay history for clocked hours, oldest first
  // Private cell (Pro Plus): clients' text replies go to the groomer they're booked with.
  // Never public (toPublicConfig strips it).
  cell?: string;
};

/* Commission from a date on: "50% from 2027-01-01". Earlier visits keep the older rate. */
export type PayRate = { from: string; percent: number };

/* Hourly pay from a date on: "$18/h from 2027-01-01". Earlier shifts keep the older rate. */
export type HourlyRate = { from: string; rate: number };

export type StaffConfig = {
  members: StaffMember[]; // extra groomers (not the owner)
  ownerName?: string; // how clients see the owner, e.g. "Maria"
  ownerServices?: string[]; // services the owner does; empty = all
  ownerPhoto?: string; // the owner's photo on the booking page; missing = the About page photo
  ownerBookable?: boolean; // false = the owner doesn't take bookings (only the team does)
  clientsChoose?: boolean; // clients pick a groomer (default true)
  showPhones?: boolean; // groomers see clients' phone numbers on their "My day" page / email (default off)
  // Pro Plus: groomers can answer clients' texts through the business number
  // (seats at STAFF_REPLY_PRICE instead of STAFF_PRICE). Set by the billing
  // endpoint together with the Stripe seat price, never by a plain save.
  groomerReplies?: boolean;
  // The owner also gets a copy of replies forwarded to a groomer (1 text each).
  ownerCopyReplies?: boolean;
};

export const STAFF_COLORS = ["#0f766e", "#7c3aed", "#db2777", "#ea580c", "#2563eb", "#65a30d", "#0891b2", "#9333ea"];

/* A groomer as the booking page and availability see them (the owner included). */
export type Groomer = {
  id: string; // OWNER_STAFF_ID for the owner
  name: string;
  color: string;
  photo?: string;
  services: string[]; // empty = all
  days?: Partial<Record<ScheduleDay, string[]>>;
  takesBookings: boolean; // false: the owner opted out (still owns removed groomers' visits)
};

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function newStaffId(): string {
  return `st_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

/* Visible extra groomers, in order. */
export const visibleMembers = (customer: Pick<CustomerConfig, "staff"> | null | undefined) =>
  (customer?.staff?.members ?? []).filter((m) => !m.hidden);

/*
 * Who can be booked: the owner plus the first `seats` visible groomers.
 * Empty team (or staff not offered) = just the owner.
 */
export function bookableGroomers(
  customer: Pick<CustomerConfig, "staff" | "businessName" | "templateId" | "about"> | null | undefined,
  seats: number | null | undefined
): Groomer[] {
  const ownerPhoto = customer?.staff?.ownerPhoto || customer?.about?.ownerPhoto;
  const owner: Groomer = {
    id: OWNER_STAFF_ID,
    name: customer?.staff?.ownerName?.trim() || customer?.businessName?.trim() || "Owner",
    color: STAFF_COLORS[0],
    ...(ownerPhoto ? { photo: ownerPhoto } : {}),
    services: customer?.staff?.ownerServices ?? [],
    takesBookings: true,
  };
  if (!staffOffered() || customer?.templateId !== "pet") return [owner];
  const extra = visibleMembers(customer)
    .slice(0, Math.max(0, seats ?? 0))
    .map((m, i) => ({
      id: m.id,
      name: m.name.trim() || `Groomer ${i + 2}`,
      color: m.color || STAFF_COLORS[(i + 1) % STAFF_COLORS.length],
      ...(m.photo ? { photo: m.photo } : {}),
      services: m.services ?? [],
      ...(m.days ? { days: m.days } : {}),
      takesBookings: true,
    }));
  // The owner can step back from bookings, but only when someone else can take them.
  if (extra.length && customer?.staff?.ownerBookable === false) owner.takesBookings = false;
  return [owner, ...extra];
}

/* The team has more than the owner, so appointments go to a groomer. */
export const hasTeam = (groomers: Groomer[]) => groomers.length > 1;

/* Clients see "Choose your groomer" (team + the owner allows it). */
export const clientsChoose = (customer: Pick<CustomerConfig, "staff"> | null | undefined, groomers: Groomer[]) =>
  hasTeam(groomers) && customer?.staff?.clientsChoose !== false;

/*
 * Does this groomer do the service? Several services booked together: all
 * of them. A service offered with one groomer only (PricingItem.onlyStaffId,
 * from `items`, the price list) is done by that groomer and nobody else.
 */
export function groomerDoes(groomer: Groomer, serviceParts: string[], items?: PricingItem[] | null): boolean {
  if (!groomer.takesBookings) return false;
  return serviceParts.every((part) => {
    const only = items?.find((i) => i.onlyStaffId && sameName(i.label ?? "", part))?.onlyStaffId;
    if (only) return only === groomer.id;
    return !groomer.services.length || groomer.services.some((s) => sameName(s, part));
  });
}

/* "with" in the clients' language, for "Full groom with Maxime". */
const WITH: Record<string, string> = { en: "with", fr: "avec", es: "con", pt: "com", de: "mit", ar: "مع" };
export const withGroomerLabel = (service: string, groomerName: string, lang: string) => `${service.trim()} ${WITH[lang] ?? WITH.en} ${groomerName.trim()}`;

/* A price-list item clients can book: not tied to a groomer who can't be booked (removed, or no seat). */
export function itemBookable(item: Pick<PricingItem, "onlyStaffId">, groomers: Groomer[]): boolean {
  return !item.onlyStaffId || groomers.some((g) => g.id === item.onlyStaffId && g.takesBookings);
}

/* A groomer's weekly schedule (their own hours, or the business's). */
export function groomerSchedule(schedule: ScheduleConfig, groomer: Groomer): ScheduleConfig {
  return groomer.days ? { ...schedule, days: groomer.days } : schedule;
}

/*
 * The groomer an appointment belongs to, as availability sees it: a
 * removed or unknown groomer's appointments count as the owner's.
 */
export function staffIdFor(groomers: Groomer[], staffId: string | null | undefined): string {
  return staffId && groomers.some((g) => g.id === staffId) ? staffId : OWNER_STAFF_ID;
}

/* What's stored in staff_id: null for the owner. */
export const staffColumn = (id: string | null | undefined) => (id && id !== OWNER_STAFF_ID ? id : null);

export function groomerName(groomers: Groomer[], staffId: string | null | undefined): string {
  return groomers.find((g) => g.id === staffIdFor(groomers, staffId))?.name ?? groomers[0]?.name ?? "";
}

/* The commission rate for a visit on `date` (YYYY-MM-DD), or null when none is set yet. */
export function rateOn(pay: PayRate[] | undefined, date: string): number | null {
  const r = [...(pay ?? [])].filter((p) => p.from <= date).sort((a, b) => a.from.localeCompare(b.from)).pop();
  return r ? r.percent : null;
}

/* The hourly rate for a shift on `date`, or null when none is set. */
export function hourlyOn(hourly: HourlyRate[] | undefined, date: string): number | null {
  const r = [...(hourly ?? [])].filter((p) => p.from <= date).sort((a, b) => a.from.localeCompare(b.from)).pop();
  return r ? r.rate : null;
}

/* Cleans the team saved by the editor (app/api/site/[siteId]/route.ts). */
export function cleanStaff(value: unknown): StaffConfig | undefined {
  if (!value || typeof value !== "object") return undefined;
  const v = value as Partial<StaffConfig>;
  const days = (d: unknown) => {
    if (!d || typeof d !== "object") return undefined;
    const out: Partial<Record<ScheduleDay, string[]>> = {};
    for (const key of ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as ScheduleDay[]) {
      const blocks = (d as Record<string, unknown>)[key];
      if (Array.isArray(blocks)) out[key] = blocks.filter((b): b is string => typeof b === "string" && /^\d{2}:\d{2}$/.test(b)).slice(0, 96);
    }
    return out;
  };
  const names = (list: unknown) =>
    Array.isArray(list) ? list.filter((s): s is string => typeof s === "string" && s.trim() !== "").map((s) => s.trim().slice(0, 200)).slice(0, 200) : undefined;
  const seen = new Set<string>();
  const members: StaffMember[] = (Array.isArray(v.members) ? v.members : [])
    .filter((m): m is StaffMember => Boolean(m && typeof m === "object" && typeof m.id === "string" && /^[a-zA-Z0-9_-]{3,40}$/.test(m.id) && m.id !== OWNER_STAFF_ID))
    .filter((m) => !seen.has(m.id) && Boolean(seen.add(m.id)))
    .slice(0, MAX_STAFF * 3) // hidden groomers are kept for old appointments
    .map((m) => ({
      id: m.id,
      name: String(m.name ?? "").trim().slice(0, 60),
      ...(typeof m.color === "string" && /^#[0-9a-fA-F]{6}$/.test(m.color) ? { color: m.color } : {}),
      ...(typeof m.photo === "string" && /^https:\/\//.test(m.photo) ? { photo: m.photo.slice(0, 1000) } : {}),
      ...(names(m.services)?.length ? { services: names(m.services) } : {}),
      ...(m.days ? { days: days(m.days) } : {}),
      ...(m.hidden === true ? { hidden: true } : {}),
      ...(typeof m.email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email.trim()) ? { email: m.email.trim().toLowerCase().slice(0, 200) } : {}),
      ...(m.morningEmail === false ? { morningEmail: false } : {}),
      ...(Number.isInteger(m.linkVersion) && m.linkVersion! > 0 ? { linkVersion: Math.min(m.linkVersion!, 1_000_000) } : {}),
      ...(Array.isArray(m.pay) && m.pay.length ? { pay: cleanPay(m.pay) } : {}),
      ...(Array.isArray(m.hourly) && m.hourly.length ? { hourly: cleanHourly(m.hourly) } : {}),
      ...(typeof m.cell === "string" && m.cell.replace(/\D/g, "").length >= 7 ? { cell: m.cell.trim().slice(0, 20) } : {}),
    }));
  // Never more than MAX_STAFF visible groomers.
  let visible = 0;
  for (const m of members) if (!m.hidden && ++visible > MAX_STAFF) m.hidden = true;
  return {
    members,
    ...(typeof v.ownerName === "string" && v.ownerName.trim() ? { ownerName: v.ownerName.trim().slice(0, 60) } : {}),
    ...(names(v.ownerServices)?.length ? { ownerServices: names(v.ownerServices) } : {}),
    ...(typeof v.ownerPhoto === "string" && /^https:\/\//.test(v.ownerPhoto) ? { ownerPhoto: v.ownerPhoto.slice(0, 1000) } : {}),
    ...(v.ownerBookable === false ? { ownerBookable: false } : {}),
    ...(v.clientsChoose === false ? { clientsChoose: false } : {}),
    ...(v.showPhones === true ? { showPhones: true } : {}),
    ...(v.groomerReplies === true ? { groomerReplies: true } : {}),
    ...(v.ownerCopyReplies === true ? { ownerCopyReplies: true } : {}),
  };
}

function cleanHourly(list: unknown[]): HourlyRate[] {
  const byDate = new Map<string, number>();
  for (const p of list) {
    const r = p as Partial<HourlyRate>;
    const rate = Math.round(Number(r?.rate) * 100) / 100;
    if (typeof r?.from === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.from) && rate >= 0 && rate <= 10_000) byDate.set(r.from, rate);
  }
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).slice(-50).map(([from, rate]) => ({ from, rate }));
}

function cleanPay(list: unknown[]): PayRate[] {
  const byDate = new Map<string, number>();
  for (const p of list) {
    const r = p as Partial<PayRate>;
    const percent = Math.round(Number(r?.percent) * 100) / 100;
    if (typeof r?.from === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.from) && percent >= 0 && percent <= 100) byDate.set(r.from, percent);
  }
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).slice(-50).map(([from, percent]) => ({ from, percent }));
}
