import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";
import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { signToken, verifyToken } from "@/app/lib/bookingTokens";
import { getRouteDay, todayFor, type RouteStop } from "@/app/lib/routeDay";
import { getServiceDuration, hasWeeklySchedule, toMinutes, toTime, weekdayOf } from "@/app/lib/bookingSlots";
import { syncConfirmedAppointment, travelFromRow } from "@/app/lib/appointmentEmailScheduler";
import { syncRebookReminder } from "@/app/lib/rebookReminders";
import { ensureSmsReminderFor } from "@/app/lib/sms";
import { trackEmailUsage } from "@/app/lib/emailUsage";
import { withEntitlements } from "@/app/lib/plan";
import { unitOf } from "@/app/lib/mobileService";
import {
  applicableMoves,
  firstOptimizableDate,
  optimizeRoute,
  type OptResult,
  type OptStop,
} from "@/app/lib/routeOptimize";
import {
  routeMovedClientEmail,
  routeKeptClientEmail,
  routeOwnerUpdateEmail,
  routeProposalEmail,
  type RouteOwnerLine,
} from "@/app/lib/email/routeEmails";
import { staffColumn } from "@/app/lib/staff";

/*
 * "Optimize my route": proposals of new times sent to clients, their
 * answers, and moving the appointments once they can move.
 *
 * route_plans: one per day the groomer optimized (supabase/route_optimization.sql).
 * route_proposals: one per client asked. Status:
 *   pending   -> waiting for the client
 *   accepted  -> client said yes; waiting until the time is free (e.g. a swap)
 *   applied   -> appointment moved (calendar, reminders, texts, invoice time)
 *   declined  -> client keeps the original time
 *   expired   -> no answer 24 h before the appointment: original time stays
 *   failed    -> said yes but the time never became free: original time stays
 *   cancelled -> the groomer cancelled, or the appointment changed meanwhile
 *
 * The travel fee never changes: it's the distance from the groomer's base
 * to the client, agreed at booking, whatever the order of the day.
 */

const resend = new Resend(process.env.RESEND_API_KEY!);
const HOUR = 3_600_000;
const BASE_URL = () => (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");

export type ProposalStatus = "pending" | "accepted" | "applied" | "declined" | "expired" | "failed" | "cancelled";

type PlanRow = {
  id: string;
  site_id: string;
  plan_date: string;
  status: "active" | "cancelled" | "done";
  km_before: number | null;
  km_after: number | null;
  created_at: string;
};

type ProposalRow = {
  id: string;
  plan_id: string;
  site_id: string;
  event_uid: string;
  client_email: string;
  client_name: string | null;
  pet_name: string | null;
  service: string | null;
  old_at: string;
  new_at: string;
  old_time: string;
  new_time: string;
  status: ProposalStatus;
  expires_at: string;
  responded_at: string | null;
  applied_at: string | null;
};

export type PlanStatus = {
  id: string;
  date: string;
  status: PlanRow["status"];
  kmBefore: number | null;
  kmAfter: number | null;
  createdAt: string;
  proposals: {
    id: string;
    eventUID: string;
    clientName: string | null;
    petName: string | null;
    service: string | null;
    oldTime: string;
    newTime: string;
    status: ProposalStatus;
    expiresAt: string;
  }[];
};

export type StopInfo = {
  eventUID: string;
  time: string;
  endTime: string;
  clientName: string | null;
  petName: string | null;
  service: string;
  onMap: boolean;
  canMove: boolean;
  why: string | null; // why it never moves
};

export type RoutePreview = {
  date: string;
  today: string;
  firstAllowed: string;
  allowed: boolean;
  unit: "km" | "mi";
  hasBase: boolean;
  stops: StopInfo[];
  result: OptResult | null;
  plan: PlanStatus | null;
};

export class RouteError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

const db = () => getSupabase();

/* ---------- the day ---------- */

/* Working hours that weekday (weekly schedule; a groomer's own hours for teams), or null. */
function workingWindow(customer: CustomerConfig, date: string, days?: Partial<Record<string, string[]>>) {
  const schedule = customer.schedule;
  const day = weekdayOf(date);
  if (!hasWeeklySchedule(schedule) || !day) return null;
  const blocks = ((days ?? schedule.days)?.[day] ?? []).map(toMinutes);
  if (!blocks.length) return null;
  const step = schedule.intervalMinutes > 0 ? schedule.intervalMinutes : 30;
  return { start: Math.min(...blocks), end: Math.max(...blocks) + step };
}

function stopInfo(stop: RouteStop, kept: Set<string>, locked: Set<string>): StopInfo {
  const onMap = stop.mobile && stop.lat !== null && stop.lon !== null && stop.status !== "no_show";
  let why: string | null = null;
  if (!stop.mobile) why = "At your place";
  else if (!onMap) why = "Address not on the map";
  else if (stop.status === "done") why = "Already done";
  else if (locked.has(stop.eventUID)) why = "Already asked";
  else if (kept.has(stop.eventUID)) why = "You're keeping this time";
  return {
    eventUID: stop.eventUID,
    time: stop.time,
    endTime: stop.endTime,
    clientName: stop.clientName,
    petName: stop.petName,
    service: stop.service,
    onMap,
    canMove: !why,
    why,
  };
}

function optStops(stops: RouteStop[], infos: StopInfo[]): OptStop[] {
  return stops
    .filter((s) => s.status !== "no_show")
    .map((s) => {
      const info = infos.find((i) => i.eventUID === s.eventUID)!;
      return {
        id: s.eventUID,
        start: toMinutes(s.time),
        duration: s.durationMinutes,
        point: info.onMap ? { lat: s.lat!, lon: s.lon! } : null,
        canMove: info.canMove,
      };
    });
}

/* staffId (teams): one groomer's day, their hours and their own plans. */
export async function previewRoute(
  siteId: string,
  customer: CustomerConfig,
  date: string,
  keep: string[] = [],
  staffId: string | null = null
): Promise<RoutePreview> {
  const today = todayFor(customer.timeZone);
  const firstAllowed = firstOptimizableDate(today);
  const [day, plan] = await Promise.all([getRouteDay(siteId, customer, date, staffId), getPlanStatus(siteId, date, staffId)]);

  // Clients with an open request can't be asked again until it's settled.
  const locked = new Set(
    (plan?.status === "active" ? plan.proposals : [])
      .filter((p) => p.status === "pending" || p.status === "accepted")
      .map((p) => p.eventUID)
  );
  const stops = day.stops.map((s) => stopInfo(s, new Set(keep), locked));
  const allowed = date >= firstAllowed;

  const result = allowed
    ? optimizeRoute({
        base: day.base,
        stops: optStops(day.stops, stops),
        window: workingWindow(customer, date, day.staffId ? customer.staff?.members?.find((m) => m.id === day.staffId)?.days : undefined),
      })
    : null;

  return { date, today, firstAllowed, allowed, unit: unitOf(customer), hasBase: Boolean(day.base), stops, result, plan };
}

/* ---------- plans ---------- */

function toStatus(plan: PlanRow, proposals: ProposalRow[]): PlanStatus {
  return {
    id: plan.id,
    date: plan.plan_date,
    status: plan.status,
    kmBefore: plan.km_before,
    kmAfter: plan.km_after,
    createdAt: plan.created_at,
    proposals: proposals.map((p) => ({
      id: p.id,
      eventUID: p.event_uid,
      clientName: p.client_name,
      petName: p.pet_name,
      service: p.service,
      oldTime: p.old_time,
      newTime: p.new_time,
      status: p.status,
      expiresAt: p.expires_at,
    })),
  };
}

async function loadPlan(planId: string) {
  const [{ data: plan, error }, { data: proposals, error: pError }] = await Promise.all([
    db().from("route_plans").select("*").eq("id", planId).maybeSingle(),
    db().from("route_proposals").select("*").eq("plan_id", planId).order("old_at"),
  ]);
  if (error) throw new Error(`route_plans: ${error.message}`);
  if (pError) throw new Error(`route_proposals: ${pError.message}`);
  return plan ? { plan: plan as PlanRow, proposals: (proposals ?? []) as ProposalRow[] } : null;
}

/* The newest plan for a day (settling any answers that are overdue). */
/* staffId (teams): that groomer's plans only (route_plans.staff_id, null = the owner). */
export async function getPlanStatus(siteId: string, date: string, staffId: string | null = null): Promise<PlanStatus | null> {
  let query = db().from("route_plans").select("id").eq("site_id", siteId).eq("plan_date", date);
  if (staffId) query = staffColumn(staffId) ? query.eq("staff_id", staffColumn(staffId)!) : query.is("staff_id", null);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(1);
  if (error) {
    // Table not created yet (supabase/route_optimization.sql): no plans.
    console.error("route_plans lookup failed:", error.message);
    return null;
  }
  if (!data?.length) return null;
  await settlePlan(data[0].id).catch((e) => console.error("Settling route plan failed:", e));
  const loaded = await loadPlan(data[0].id);
  return loaded ? toStatus(loaded.plan, loaded.proposals) : null;
}

const proposalUrl = (id: string, choice?: "accept" | "keep") =>
  `${BASE_URL()}/api/route-proposal?t=${encodeURIComponent(signToken({ a: "route", p: id }))}${choice ? `&c=${choice}` : ""}`;

function senderFor(customer: CustomerConfig) {
  const name = (customer.businessName || "Your groomer").replace(/[\r\n"<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  const replyTo =
    customer.email?.replyTo?.trim() || customer.contact?.email?.trim() || customer.email?.bookingNotifications?.trim();
  return { from: `${name || "Your groomer"} <booking@simplebookme.com>`, replyTo };
}

async function sendEmail(
  siteId: string,
  customer: CustomerConfig,
  mail: { to: string; subject: string; html: string; text: string; tag: string; key: string; ics?: { name: string; content: string }[]; replyTo?: string }
) {
  const sender = senderFor(customer);
  const replyTo = mail.replyTo ?? sender.replyTo;
  const { error } = await resend.emails.send(
    {
      from: sender.from,
      to: mail.to,
      ...(replyTo ? { replyTo } : {}),
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      tags: [{ name: "category", value: mail.tag }],
      ...(mail.ics?.length
        ? { attachments: mail.ics.map((f) => ({ filename: f.name, content: Buffer.from(f.content).toString("base64") })) }
        : {}),
    },
    { idempotencyKey: mail.key.slice(0, 256) }
  );
  if (error) throw new Error(error.message);
  await trackEmailUsage(siteId);
}

/* Business-local "YYYY-MM-DD" + "HH:MM" for an instant. */
function localParts(ms: number, timeZone: string | null, fallbackDate: string) {
  if (!timeZone) return { date: fallbackDate, time: new Date(ms).toISOString().slice(11, 16) };
  const z = Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(timeZone);
  return { date: z.toPlainDate().toString(), time: z.toPlainTime().toString({ smallestUnit: "minute" }) };
}

export async function sendRoutePlan(siteId: string, customerIn: CustomerConfig, date: string, keep: string[], staffId: string | null = null) {
  const customer = await withEntitlements(siteId, customerIn);
  const preview = await previewRoute(siteId, customer, date, keep, staffId);
  if (!preview.allowed) {
    throw new RouteError(`Optimizing starts ${3} days ahead, so clients have time to answer. Try ${preview.firstAllowed} or later.`);
  }
  if (preview.plan?.status === "active" && preview.plan.proposals.some((p) => p.status === "pending" || p.status === "accepted")) {
    throw new RouteError("You already sent new times for this day. Cancel the open requests first to send a new plan.");
  }
  const result = preview.result;
  if (!result?.changes.length) throw new RouteError("There's nothing to change: this day is already in a good order.");

  const day = await getRouteDay(siteId, customer, date, staffId);
  const byId = new Map(day.stops.map((s) => [s.eventUID, s]));

  const { data: plan, error } = await db()
    .from("route_plans")
    .insert({
      site_id: siteId,
      plan_date: date,
      status: "active",
      km_before: result.kmBefore,
      km_after: result.kmAfter,
      ...(day.staffId ? { staff_id: staffColumn(day.staffId) } : {}),
    })
    .select("*")
    .single();
  if (error || !plan) {
    throw new RouteError(
      error?.message?.includes("route_plans")
        ? "Route optimizing isn't set up yet (run supabase/route_optimization.sql)."
        : "Couldn't save this plan. Please try again.",
      500
    );
  }

  const rows = result.changes.map((c) => {
    const stop = byId.get(c.id)!;
    const oldMs = new Date(stop.start).getTime();
    const newMs = oldMs + c.shift * 60_000;
    return {
      plan_id: plan.id,
      site_id: siteId,
      event_uid: c.id,
      client_email: stop.clientEmail,
      client_name: stop.clientName,
      pet_name: stop.petName,
      service: stop.service,
      old_at: new Date(oldMs).toISOString(),
      new_at: new Date(newMs).toISOString(),
      old_time: toTime(c.oldStart),
      new_time: toTime(c.newStart),
      status: "pending",
      // Answers close 24 h before the appointment (its earlier time).
      expires_at: new Date(Math.min(oldMs, newMs) - 24 * HOUR).toISOString(),
    };
  });
  const { data: inserted, error: insertError } = await db().from("route_proposals").insert(rows).select("*");
  if (insertError || !inserted) {
    await db().from("route_plans").update({ status: "cancelled" }).eq("id", plan.id);
    throw new RouteError("Couldn't save the new times. Please try again.", 500);
  }

  let sent = 0;
  const failed: string[] = [];
  for (const p of inserted as ProposalRow[]) {
    const email = routeProposalEmail({
      customer,
      clientName: p.client_name,
      petName: p.pet_name,
      service: p.service || "appointment",
      date,
      oldTime: p.old_time,
      newTime: p.new_time,
      deadline: localParts(new Date(p.expires_at).getTime(), customer.timeZone?.trim() || null, date),
      acceptUrl: proposalUrl(p.id, "accept"),
      keepUrl: proposalUrl(p.id, "keep"),
    });
    try {
      await sendEmail(siteId, customer, { to: p.client_email, ...email, tag: "route_proposal", key: `route-proposal/${p.id}` });
      sent++;
    } catch (e) {
      console.error("Route proposal email failed:", e);
      failed.push(p.client_name || p.pet_name || p.client_email);
      await db().from("route_proposals").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", p.id);
    }
  }

  return { sent, failed, plan: await getPlanStatus(siteId, date, day.staffId) };
}

export async function cancelRoutePlan(siteId: string, planId: string) {
  const loaded = await loadPlan(planId);
  if (!loaded || loaded.plan.site_id !== siteId) throw new RouteError("Plan not found.", 404);
  const customer = await loadCustomer(siteId);
  const now = new Date().toISOString();
  for (const p of loaded.proposals) {
    if (p.status !== "pending" && p.status !== "accepted") continue;
    const { data } = await db()
      .from("route_proposals")
      .update({ status: "cancelled", updated_at: now })
      .eq("id", p.id)
      .eq("status", p.status)
      .select("id");
    // Said yes already: tell them their time stays.
    if (data?.length && p.status === "accepted" && customer) {
      await notifyKept(siteId, customer, p, loaded.plan.plan_date, "cancelled").catch((e) =>
        console.error("Route kept email failed:", e)
      );
    }
  }
  await db().from("route_plans").update({ status: "cancelled", updated_at: now }).eq("id", planId);
  return getPlanStatus(siteId, loaded.plan.plan_date);
}

/* ---------- client answers ---------- */

async function loadCustomer(siteId: string): Promise<CustomerConfig | null> {
  const { data } = await db().from("sites").select("data").eq("site_id", siteId).maybeSingle();
  return data?.data ? withEntitlements(siteId, data.data as CustomerConfig) : null;
}

export function proposalIdFromToken(token: string | null): string | null {
  if (!token) return null;
  try {
    const t = verifyToken(token) as { a?: string; p?: string };
    return t?.a === "route" && typeof t.p === "string" ? t.p : null;
  } catch {
    return null;
  }
}

export type ProposalView = {
  proposal: ProposalRow;
  plan: PlanRow;
  customer: CustomerConfig;
};

export async function loadProposal(id: string): Promise<ProposalView | null> {
  const { data: p } = await db().from("route_proposals").select("*").eq("id", id).maybeSingle();
  if (!p) return null;
  const proposal = p as ProposalRow;
  // Overdue answers are settled first, so the page shows the real state.
  await settlePlan(proposal.plan_id).catch((e) => console.error("Settling route plan failed:", e));
  const loaded = await loadPlan(proposal.plan_id);
  const customer = await loadCustomer(proposal.site_id);
  const fresh = loaded?.proposals.find((x) => x.id === id);
  return loaded && customer && fresh ? { proposal: fresh, plan: loaded.plan, customer } : null;
}

export type AnswerOutcome = "moved" | "waiting" | "kept" | "closed" | "changed";

export async function answerProposal(id: string, choice: "accept" | "keep"): Promise<{ outcome: AnswerOutcome; view: ProposalView }> {
  const view = await loadProposal(id);
  if (!view) throw new RouteError("This link is no longer valid.", 404);
  const { proposal, plan } = view;
  if (proposal.status !== "pending" || plan.status !== "active") return { outcome: "closed", view };

  // The appointment changed since we asked (cancelled or moved): nothing to do.
  const { data: booking } = await db()
    .from("booking_appointments")
    .select("appointment_at")
    .eq("site_id", proposal.site_id)
    .eq("event_uid", proposal.event_uid)
    .maybeSingle();
  if (!booking || new Date(booking.appointment_at).getTime() !== new Date(proposal.old_at).getTime()) {
    await db().from("route_proposals").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", id);
    return { outcome: "changed", view };
  }

  const now = new Date().toISOString();
  const { data: updated } = await db()
    .from("route_proposals")
    .update({ status: choice === "accept" ? "accepted" : "declined", responded_at: now, updated_at: now })
    .eq("id", id)
    .eq("status", "pending")
    .select("id");
  if (!updated?.length) return { outcome: "closed", view: (await loadProposal(id)) ?? view };

  const declined = choice === "keep" ? [{ ...proposal, status: "declined" as const }] : [];
  await settlePlan(plan.id, declined);

  const after = (await loadProposal(id)) ?? view;
  const status = after.proposal.status;
  return {
    outcome: status === "applied" ? "moved" : status === "accepted" ? "waiting" : status === "declined" ? "kept" : "closed",
    view: after,
  };
}

/* ---------- settling a plan ---------- */

function movedIcs(p: ProposalRow, customer: CustomerConfig, durationMinutes: number, location: string | null, date: string) {
  // Plain local times (no zone), like the confirmation invite: the groomer and
  // their clients share one time zone, so calendars show exactly the new time.
  const [y, mo, d0] = date.split("-").map(Number);
  const [h, mi] = p.new_time.split(":").map(Number);
  const start = new Date(Date.UTC(y, mo - 1, d0, h, mi));
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0];
  const stamp = (d: Date) => `${fmt(d)}Z`;
  const esc = (v: string) => v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  const title = `${p.service || "Appointment"}${p.pet_name ? ` for ${p.pet_name}` : ""} - ${customer.businessName || "Appointment"}`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "CALSCALE:GREGORIAN",
    "PRODID:-//SimpleBookMe//EN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${esc(p.event_uid)}`,
    // Higher than the original invite, so calendar apps replace it.
    `SEQUENCE:${Math.max(1, Math.floor(Date.now() / 1000) - 1_700_000_000)}`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(`New time (route optimized). Client: ${p.client_name || p.client_email}`)}`,
    ...(location ? [`LOCATION:${esc(location)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

/* Move the appointment: time, reminders, texts, rebook reminder, invoice time. */
async function moveAppointment(p: ProposalRow, customer: CustomerConfig, date: string) {
  const { data: row, error } = await db()
    .from("booking_appointments")
    .select("*")
    .eq("site_id", p.site_id)
    .eq("event_uid", p.event_uid)
    .maybeSingle();
  if (error || !row) throw new Error("Appointment not found.");
  const durationMinutes = getServiceDuration(customer, String(row.service ?? ""));
  const local = localParts(new Date(p.new_at).getTime(), customer.timeZone?.trim() || null, date);

  await syncConfirmedAppointment({
    eventUID: p.event_uid,
    siteId: p.site_id,
    customerEmail: String(row.customer_email ?? p.client_email),
    customerName: String(row.customer_name ?? ""),
    service: String(row.service ?? ""),
    appointmentDate: local.date,
    appointmentTime: customer.timeZone?.trim() ? local.time : p.new_time,
    appointmentAt: p.new_at,
    durationMinutes,
    // Same place and same travel fee: only the time changes.
    travel: travelFromRow(row),
  });
  await syncRebookReminder({
    eventUID: p.event_uid,
    siteId: p.site_id,
    customerEmail: String(row.customer_email ?? p.client_email),
    customerName: String(row.customer_name ?? ""),
    petName: String(row.pet_name ?? ""),
    service: String(row.service ?? ""),
    appointmentAt: p.new_at,
  }).catch((e) => console.error("Rebook reminder update failed:", e));
  await ensureSmsReminderFor(p.site_id, p.event_uid).catch((e) => console.error("Text reminder update failed:", e));

  return { durationMinutes, location: (row.client_location as string | null) || null };
}

async function notifyKept(siteId: string, customer: CustomerConfig, p: ProposalRow, date: string, why: "failed" | "cancelled") {
  const email = routeKeptClientEmail({
    customer,
    clientName: p.client_name,
    petName: p.pet_name,
    service: p.service || "appointment",
    date,
    oldTime: p.old_time,
    why,
  });
  await sendEmail(siteId, customer, { to: p.client_email, ...email, tag: "route_kept", key: `route-kept/${p.id}` });
}

/*
 * Bring a plan up to date: expire overdue requests, move every accepted
 * appointment that fits the day now, and close requests that can no
 * longer happen. Safe to run any time, from several places at once.
 */
export async function settlePlan(planId: string, justDeclined: ProposalRow[] = []) {
  const loaded = await loadPlan(planId);
  if (!loaded) return;
  const { plan } = loaded;
  let proposals = loaded.proposals;
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const lines: RouteOwnerLine[] = justDeclined.map((p) => ({ kind: "declined", p: ownerP(p) }));

  // No answer in time: the original time stays.
  for (const p of proposals) {
    if (p.status === "pending" && new Date(p.expires_at).getTime() <= now) {
      const { data } = await db()
        .from("route_proposals")
        .update({ status: "expired", updated_at: nowIso })
        .eq("id", p.id)
        .eq("status", "pending")
        .select("id");
      if (data?.length) lines.push({ kind: "expired", p: ownerP(p) });
    }
  }
  if (plan.status !== "active") return;

  proposals = (await loadPlan(planId))?.proposals ?? proposals;
  const accepted = proposals.filter((p) => p.status === "accepted");
  const customer = await loadCustomer(plan.site_id);
  if (!customer) return;
  const ics: { name: string; content: string }[] = [];

  if (accepted.length) {
    const day = await getRouteDay(plan.site_id, customer, plan.plan_date);
    const visits = day.stops
      .filter((s) => s.status !== "no_show")
      .map((s) => ({
        id: s.eventUID,
        start: toMinutes(s.time),
        duration: s.durationMinutes,
        point: s.mobile && s.lat !== null && s.lon !== null ? { lat: s.lat, lon: s.lon } : null,
        at: new Date(s.start).getTime(),
      }));
    // Only appointments still at the time we asked about.
    const valid = accepted.filter((p) => visits.some((v) => v.id === p.event_uid && v.at === new Date(p.old_at).getTime()));
    for (const p of accepted.filter((x) => !valid.includes(x))) {
      await db().from("route_proposals").update({ status: "cancelled", updated_at: nowIso }).eq("id", p.id).eq("status", "accepted");
    }

    const movable = applicableMoves(visits, new Map(valid.map((p) => [p.event_uid, toMinutes(p.new_time)])));
    for (const p of valid.filter((x) => movable.has(x.event_uid))) {
      const { data: claimed } = await db()
        .from("route_proposals")
        .update({ status: "applied", applied_at: nowIso, updated_at: nowIso })
        .eq("id", p.id)
        .eq("status", "accepted")
        .select("id");
      if (!claimed?.length) continue; // another request is handling it
      try {
        const moved = await moveAppointment(p, customer, plan.plan_date);
        const file = movedIcs(p, customer, moved.durationMinutes, moved.location, plan.plan_date);
        ics.push({ name: `appointment-${plan.plan_date}-${p.new_time.replace(":", "-")}.ics`, content: file });
        lines.push({ kind: "moved", p: ownerP(p) });
        const email = routeMovedClientEmail({
          customer,
          clientName: p.client_name,
          petName: p.pet_name,
          service: p.service || "appointment",
          date: plan.plan_date,
          oldTime: p.old_time,
          newTime: p.new_time,
        });
        await sendEmail(plan.site_id, customer, {
          to: p.client_email,
          ...email,
          tag: "route_moved",
          key: `route-moved/${p.id}`,
          ics: [{ name: "new-appointment-time.ics", content: file }],
        }).catch((e) => console.error("Route moved email failed:", e));
      } catch (e) {
        console.error("Moving appointment failed:", e);
        await db().from("route_proposals").update({ status: "failed", updated_at: nowIso }).eq("id", p.id);
        lines.push({ kind: "failed", p: ownerP(p) });
      }
    }
  }

  // Nobody left to answer: yeses that still can't move keep their time.
  proposals = (await loadPlan(planId))?.proposals ?? proposals;
  if (!proposals.some((p) => p.status === "pending")) {
    for (const p of proposals.filter((x) => x.status === "accepted")) {
      const { data } = await db()
        .from("route_proposals")
        .update({ status: "failed", updated_at: nowIso })
        .eq("id", p.id)
        .eq("status", "accepted")
        .select("id");
      if (data?.length) {
        lines.push({ kind: "failed", p: ownerP(p) });
        await notifyKept(plan.site_id, customer, p, plan.plan_date, "failed").catch((e) =>
          console.error("Route kept email failed:", e)
        );
      }
    }
    await db().from("route_plans").update({ status: "done", updated_at: nowIso }).eq("id", planId).eq("status", "active");
  }

  // One short update for the groomer, with calendar files for moved visits.
  const ownerEmail = customer.email?.bookingNotifications?.trim();
  if (lines.length && ownerEmail) {
    const final = (await loadPlan(planId))?.proposals ?? proposals;
    const email = routeOwnerUpdateEmail({
      customer,
      date: plan.plan_date,
      lines,
      answered: final.filter((p) => p.status !== "pending").length,
      total: final.length,
    });
    await sendEmail(plan.site_id, customer, {
      to: ownerEmail,
      ...email,
      tag: "route_owner_update",
      key: `route-owner/${planId}/${lines.map((l) => `${l.kind}${l.p.id}`).join(",")}`,
      ics,
      replyTo: ownerEmail,
    }).catch((e) => console.error("Route owner email failed:", e));
  }
}

function ownerP(p: ProposalRow) {
  return { id: p.id, clientName: p.client_name, petName: p.pet_name, oldTime: p.old_time, newTime: p.new_time };
}

/* Daily cron: settle plans with overdue answers. */
export async function settleOverdueRoutePlans() {
  const { data, error } = await db()
    .from("route_proposals")
    .select("plan_id")
    .eq("status", "pending")
    .lte("expires_at", new Date().toISOString())
    .limit(200);
  if (error) return { error: error.message };
  const ids = [...new Set((data ?? []).map((r) => r.plan_id as string))];
  for (const id of ids) await settlePlan(id).catch((e) => console.error("Settling route plan failed:", e));
  return { settled: ids.length };
}
