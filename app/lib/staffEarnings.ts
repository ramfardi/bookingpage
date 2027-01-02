import "server-only";

import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { localToEpoch } from "@/app/lib/bookingConflicts";
import { currencySymbol, servicePrice } from "@/app/lib/servicePrice";
import { OWNER_STAFF_ID, STAFF_COLORS, TIME_CLOCK, hourlyOn, rateOn } from "@/app/lib/staff";
import { listShifts, type TimeEntry } from "@/app/lib/timeClock";

/*
 * Groomer earnings (teams, app/lib/staff.ts) for a date range:
 *
 * - Visits: appointments that have started in the range, not marked
 *   no-show. Cancelled ones are deleted, so they never count.
 * - Commission: the groomer's rate ON THE VISIT DATE (pay history, "50%
 *   from Jan 1") times the listed service price. A new rate never changes
 *   past visits. Travel fees, shop items and tax aren't commissioned.
 * - Tips: card tips paid for the visit (appointment_payments), all to the
 *   visit's groomer.
 * - The owner is listed with their visits and tips, without commission.
 * - Removed groomers keep their past visits.
 * - Hours: finished shifts that started in the range, paid at the
 *   groomer's hourly rate on the shift's date. Clocked in and out on "My
 *   day" (TIME_CLOCK), or entered by the owner on the Team tab when clock
 *   in/out is off. Shifts still open aren't paid until clocked out.
 */

export type ShiftLine = {
  id: string;
  date: string;
  inTime: string;
  outDate: string | null;
  outTime: string | null;
  minutes: number;
  rate: number | null; // hourly rate that day (null: none set)
  pay: number | null;
  open: boolean;
  edited: boolean; // fixed by the owner
};

export type EarningsLine = {
  eventUID: string;
  date: string;
  time: string;
  service: string;
  petName: string | null;
  clientName: string | null;
  price: number | null; // listed service price (null: none in the price list)
  percent: number | null; // commission rate that day (null: none set)
  commission: number | null;
  tip: number;
};

export type GroomerEarnings = {
  staffId: string;
  name: string;
  color: string;
  owner: boolean;
  removed: boolean;
  visits: number;
  services: number; // sum of known service prices
  commission: number;
  tips: number;
  total: number; // commission + tips (owner: services + tips)
  missingRates: number; // visits without a rate
  missingPrices: number; // visits without a price
  lines: EarningsLine[];
  // Clocked hours (TIME_CLOCK; zero otherwise).
  minutes: number; // finished shifts
  hourlyPay: number;
  openShifts: number; // still clocked in: not counted yet
  missingHourly: number; // finished shifts without an hourly rate
  shifts: ShiftLine[];
};

export type TeamEarnings = {
  currency: string;
  from: string;
  to: string;
  groomers: GroomerEarnings[];
};

const round2 = (n: number) => Math.round(n * 100) / 100;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function local(ms: number, timeZone: string | null) {
  if (!timeZone) {
    const iso = new Date(ms).toISOString();
    return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
  }
  const z = Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(timeZone);
  return { date: z.toPlainDate().toString(), time: z.toPlainTime().toString({ smallestUnit: "minute" }) };
}

export async function teamEarnings(siteId: string, customer: CustomerConfig, from: string, to: string, now = Date.now()): Promise<TeamEarnings> {
  if (!DATE.test(from) || !DATE.test(to) || from > to) throw new Error("Invalid dates.");
  const timeZone = customer.timeZone?.trim() || null;
  const next = Temporal.PlainDate.from(to).add({ days: 1 }).toString();
  const startMs = (timeZone ? localToEpoch(from, "00:00", timeZone) : null) ?? Date.parse(`${from}T00:00:00Z`);
  const endMs = Math.min(now, (timeZone ? localToEpoch(next, "00:00", timeZone) : null) ?? Date.parse(`${next}T00:00:00Z`));

  const db = getSupabase();
  const { data, error } = await db
    .from("booking_appointments")
    .select("*")
    .eq("site_id", siteId)
    .gte("appointment_at", new Date(startMs).toISOString())
    .lt("appointment_at", new Date(Math.max(startMs, endMs)).toISOString())
    .order("appointment_at", { ascending: true })
    .limit(5000);
  if (error) throw new Error(`appointments: ${error.message}`);
  const rows = ((data ?? []) as Record<string, unknown>[]).filter((r) => String(r.status ?? "confirmed") !== "no_show");

  // Card tips paid for these visits.
  const tips = new Map<string, number>();
  const uids = rows.map((r) => String(r.event_uid));
  for (let i = 0; i < uids.length; i += 200) {
    const { data: pays } = await db
      .from("appointment_payments")
      .select("event_uid, tip_cents, status, kind")
      .eq("site_id", siteId)
      .in("event_uid", uids.slice(i, i + 200));
    for (const p of (pays ?? []) as { event_uid: string; tip_cents: number | null; status: string; kind: string }[]) {
      if (p.status === "paid" && p.kind === "service" && p.tip_cents) tips.set(p.event_uid, (tips.get(p.event_uid) ?? 0) + p.tip_cents / 100);
    }
  }

  // Everyone who can have visits: the owner, current and removed groomers.
  const members = customer.staff?.members ?? [];
  const people = new Map<string, GroomerEarnings>();
  const person = (id: string): GroomerEarnings => {
    const known = people.get(id);
    if (known) return known;
    const m = members.find((x) => x.id === id);
    const owner = !m;
    const g: GroomerEarnings = {
      staffId: owner ? OWNER_STAFF_ID : m.id,
      name: owner ? customer.staff?.ownerName?.trim() || customer.businessName || "Owner" : m.name.trim() || "Groomer",
      color: owner ? STAFF_COLORS[0] : m.color || STAFF_COLORS[(members.indexOf(m) + 1) % STAFF_COLORS.length],
      owner,
      removed: Boolean(m?.hidden),
      visits: 0,
      services: 0,
      commission: 0,
      tips: 0,
      total: 0,
      missingRates: 0,
      missingPrices: 0,
      lines: [],
      minutes: 0,
      hourlyPay: 0,
      openShifts: 0,
      missingHourly: 0,
      shifts: [],
    };
    people.set(g.staffId, g);
    return g;
  };
  person(OWNER_STAFF_ID);
  for (const m of members) if (!m.hidden) person(m.id);

  for (const r of rows) {
    const id = members.some((m) => m.id === r.staff_id) ? String(r.staff_id) : OWNER_STAFF_ID;
    const g = person(id);
    const member = members.find((m) => m.id === id);
    const ms = new Date(String(r.appointment_at)).getTime();
    const when = timeZone ? local(ms, timeZone) : { date: String(r.appointment_date ?? local(ms, null).date), time: String(r.appointment_time ?? "").slice(0, 5) };
    const service = String(r.service ?? "");
    const price = servicePrice(customer, service).amount;
    const percent = member ? rateOn(member.pay, when.date) : null;
    const commission = member && price !== null && percent !== null ? round2((price * percent) / 100) : null;
    const tip = round2(tips.get(String(r.event_uid)) ?? 0);

    g.visits++;
    if (price === null) g.missingPrices++;
    else g.services += price;
    if (member && percent === null) g.missingRates++;
    if (commission !== null) g.commission += commission;
    g.tips += tip;
    g.lines.push({
      eventUID: String(r.event_uid),
      date: when.date,
      time: when.time,
      service,
      petName: (r.pet_name as string | null) || null,
      clientName: (r.customer_name as string | null) || null,
      price,
      percent,
      commission,
      tip,
    });
  }

  // Clocked hours. A problem here never stops the visits and commission.
  // Clocked or entered by hand; none when supabase/time_clock.sql hasn't been run.
  let shifts: TimeEntry[] = [];
  if (TIME_CLOCK || members.some((m) => m.hourly?.length)) {
    try {
      shifts = await listShifts(siteId, customer, from, to, now);
    } catch (e) {
      console.error("Earnings: hours failed:", e);
    }
  }
  for (const s of shifts) {
    const member = members.find((m) => m.id === s.staffId);
    if (!member || s.date < from || s.date > to) continue; // open shifts from before the range: on Hours only
    const g = person(member.id);
    const rate = hourlyOn(member.hourly, s.date);
    const pay = !s.open && rate !== null ? round2((s.minutes / 60) * rate) : null;
    if (s.open) g.openShifts++;
    else {
      g.minutes += s.minutes;
      if (pay !== null) g.hourlyPay += pay;
      else g.missingHourly++;
    }
    g.shifts.push({
      id: s.id,
      date: s.date,
      inTime: s.inTime,
      outDate: s.outDate,
      outTime: s.outTime,
      minutes: s.minutes,
      rate,
      pay,
      open: s.open,
      edited: s.changes.length > 0,
    });
  }

  const groomers = [...people.values()]
    .filter((g) => !g.removed || g.visits > 0 || g.shifts.length > 0)
    .map((g) => {
      const services = round2(g.services);
      const commission = round2(g.commission);
      const tipsTotal = round2(g.tips);
      const hourlyPay = round2(g.hourlyPay);
      return {
        ...g,
        services,
        commission,
        tips: tipsTotal,
        hourlyPay,
        total: round2(g.owner ? services + tipsTotal : commission + tipsTotal + hourlyPay),
      };
    });

  return { currency: currencySymbol(customer), from, to, groomers };
}

export async function groomerEarnings(siteId: string, customer: CustomerConfig, staffId: string, from: string, to: string) {
  const all = await teamEarnings(siteId, customer, from, to);
  return all.groomers.find((g) => g.staffId === staffId) ?? null;
}

/* Payroll CSV: one row per visit, then a total per groomer; then the clocked shifts. */
export function earningsCsv(e: TeamEarnings): string {
  const cell = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [["Groomer", "Date", "Time", "Service", "Pet", "Client", "Service price", "Commission %", "Commission", "Tip"].join(",")];
  for (const g of e.groomers) {
    for (const l of g.lines) {
      lines.push([g.name, l.date, l.time, l.service, l.petName, l.clientName, l.price, g.owner ? "" : l.percent, l.commission, l.tip].map(cell).join(","));
    }
    lines.push(
      [`${g.name} total`, "", "", `${g.visits} visit${g.visits === 1 ? "" : "s"}`, "", "", g.services, "", g.owner ? "" : g.commission, g.tips].map(cell).join(",")
    );
  }
  const withShifts = e.groomers.filter((g) => g.shifts.length > 0);
  if (withShifts.length) {
    lines.push("", ["Groomer", "Clock-in date", "Clock in", "Clock-out date", "Clock out", "Hours", "Hourly rate", "Hourly pay", "Note"].join(","));
    for (const g of withShifts) {
      for (const s of g.shifts) {
        const note = s.open ? "Still clocked in (not counted)" : s.edited ? "Fixed by owner" : "";
        const hours = s.open ? "" : (s.minutes / 60).toFixed(2);
        lines.push([g.name, s.date, s.inTime, s.outDate, s.outTime, hours, s.rate, s.pay, note].map(cell).join(","));
      }
      lines.push([`${g.name} total`, "", "", "", "", (g.minutes / 60).toFixed(2), "", g.hourlyPay, ""].map(cell).join(","));
    }
  }
  return lines.join("\n") + "\n";
}
