import { trackEmailUsage } from "@/app/lib/emailUsage";
import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";
import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { getServiceDuration } from "@/app/lib/bookingSlots";
import { findConflict, localToEpoch } from "@/app/lib/bookingConflicts";
import { hasTeam, staffColumn, staffIdFor } from "@/app/lib/staff";
import { loadGroomers } from "@/app/lib/staffServer";
import {
  loadBusiness,
  syncConfirmedAppointment,
  travelFromRow,
  type AppointmentAutomationRow,
} from "@/app/lib/appointmentEmailScheduler";
import { recurringBookedEmail } from "@/app/lib/email/appointmentEmails";
import { ensureSmsReminderFor } from "@/app/lib/sms";
import { cancelAppointment } from "@/app/lib/cancellation";

/*
 * Recurring appointments ("every 6 weeks, same day and time").
 *
 * A series (public.appointment_series, supabase/phase3.sql) starts from a
 * confirmed appointment. We book every visit that falls within the next
 * HORIZON_DAYS as a normal confirmed appointment (reminder, review email,
 * drive-time blocking...), tagged with series_id. The daily cron keeps
 * booking ahead. A date that would overlap another booking is skipped
 * and the groomer is told. Stopping can also cancel the future visits.
 */

export const RECURRING_WEEKS = [2, 3, 4, 5, 6, 7, 8, 10, 12];
export const HORIZON_DAYS = 60;
const DAY = 86_400_000;

const supabase = () => getSupabase();
const resend = () => new Resend(process.env.RESEND_API_KEY!);

type Row = AppointmentAutomationRow & {
  series_id?: string | null;
  recurrence_weeks?: number | null;
  pet_name?: string | null;
  pet_type?: string | null;
};

export type Series = {
  id: string;
  site_id: string;
  source_event_uid: string;
  client_email: string;
  weeks: number;
  active: boolean;
};

export type ExtendResult = { created: { date: string; time: string }[]; skipped: { date: string; time: string }[] };

function senderFor(customer: CustomerConfig) {
  return (customer.businessName || "Your groomer").replace(/[\r\n"<>]/g, " ").trim().slice(0, 60) || "Your groomer";
}

/* Book the visits that fall inside the horizon. */
export async function extendSeries(series: Series, customer: CustomerConfig, now = Date.now()): Promise<ExtendResult> {
  const result: ExtendResult = { created: [], skipped: [] };
  if (!series.active) return result;

  const { data: rows, error } = await supabase()
    .from("booking_appointments")
    .select("*")
    .eq("site_id", series.site_id)
    .eq("series_id", series.id)
    .order("appointment_at", { ascending: false })
    .limit(1);
  if (error) throw new Error(`series rows: ${error.message}`);

  const { data: sourceRow } = await supabase()
    .from("booking_appointments")
    .select("*")
    .eq("site_id", series.site_id)
    .eq("event_uid", series.source_event_uid)
    .maybeSingle();
  const source = sourceRow as Row | null;
  const latest = (rows?.[0] as Row | undefined) ?? source;
  if (!source || !latest) return result; // source cancelled: nothing to copy from

  const tz = customer.timeZone?.trim() || "UTC";
  const local = Temporal.Instant.from(new Date(latest.appointment_at).toISOString()).toZonedDateTimeISO(tz);
  const time = local.toPlainTime().toString({ smallestUnit: "minute" });
  let date = local.toPlainDate();

  // Skipped dates are remembered so the cron doesn't retry them daily.
  const { data: skippedRows } = await supabase()
    .from("appointment_series")
    .select("skipped_dates")
    .eq("id", series.id)
    .maybeSingle();
  const alreadySkipped = new Set<string>((skippedRows?.skipped_dates as string[] | null) ?? []);

  const duration = getServiceDuration(customer, source.service);
  const travel = travelFromRow(source);
  // Team (app/lib/staff.ts): repeats stay with the latest visit's groomer
  // and only clash with that groomer's calendar.
  const groomers = await loadGroomers(series.site_id, customer);
  const team = hasTeam(groomers);
  const staffId = staffIdFor(groomers, (latest as { staff_id?: string | null }).staff_id);

  for (let guard = 0; guard < 26; guard++) {
    date = date.add({ days: series.weeks * 7 });
    const dateText = date.toString();
    const startMs = localToEpoch(dateText, time, tz);
    if (startMs === null) continue; // falls in a clock change: skip that one
    if (startMs > now + HORIZON_DAYS * DAY) break;
    if (startMs <= now) continue;
    if (alreadySkipped.has(dateText)) continue;

    const eventUID = `series-${series.id}-${dateText}`.slice(0, 120);
    const conflict = await findConflict(series.site_id, customer, startMs, duration, eventUID, travel?.driveMinutes ?? 0, team ? { groomers, staffId } : undefined);
    if (conflict) {
      result.skipped.push({ date: dateText, time });
      alreadySkipped.add(dateText);
      continue;
    }

    await syncConfirmedAppointment({
      eventUID,
      siteId: series.site_id,
      customerEmail: source.customer_email,
      customerName: source.customer_name ?? undefined,
      service: source.service,
      appointmentDate: dateText,
      appointmentTime: time,
      appointmentAt: new Date(startMs).toISOString(),
      durationMinutes: duration,
      travel,
    });
    await supabase()
      .from("booking_appointments")
      .update({
        series_id: series.id,
        recurrence_weeks: series.weeks,
        ...(team ? { staff_id: staffColumn(staffId) } : {}),
        ...(source.pet_name ? { pet_name: source.pet_name } : {}),
        ...(source.pet_type ? { pet_type: source.pet_type } : {}),
        ...((source as { customer_phone?: string | null }).customer_phone
          ? { customer_phone: (source as { customer_phone?: string | null }).customer_phone }
          : {}),
      })
      .eq("event_uid", eventUID)
      .eq("site_id", series.site_id);
    // Text reminder consent carries over to repeat visits (column may not exist yet).
    if ((source as { sms_consent?: boolean }).sms_consent) {
      await supabase().from("booking_appointments").update({ sms_consent: true }).eq("event_uid", eventUID).eq("site_id", series.site_id);
      await ensureSmsReminderFor(series.site_id, eventUID, customer).catch((e) => console.error("Text reminder failed:", e));
    }
    result.created.push({ date: dateText, time });
  }

  await supabase()
    .from("appointment_series")
    .update({ skipped_dates: [...alreadySkipped].slice(-50), updated_at: new Date().toISOString() })
    .eq("id", series.id);

  await notify(series, customer, source, result);
  return result;
}

/* Client: the new dates. Groomer: dates skipped because of an overlap. */
async function notify(series: Series, customer: CustomerConfig, source: Row, result: ExtendResult) {
  const sender = senderFor(customer);
  const replyTo =
    customer.email?.replyTo?.trim() || customer.contact?.email?.trim() || customer.email?.bookingNotifications?.trim();

  if (result.created.length) {
    const email = recurringBookedEmail({
      customer,
      clientName: source.customer_name,
      petName: source.pet_name,
      service: source.service,
      weeks: series.weeks,
      visits: result.created,
      timeZoneLabel: customer.timeZone?.trim(),
    });
    const { error } = await resend().emails.send(
      {
        from: `${sender} <booking@simplebookme.com>`,
        to: source.customer_email,
        ...(replyTo ? { replyTo } : {}),
        subject: email.subject,
        html: email.html,
        text: email.text,
        tags: [{ name: "category", value: "recurring_booked" }],
      },
      { idempotencyKey: `series-booked/${series.id}/${result.created.map((v) => v.date).join(",")}`.slice(0, 256) }
    );
    if (error) console.error("Recurring booked email failed:", error);
    else await trackEmailUsage(series.site_id);
  }

  const owner = customer.email?.bookingNotifications?.trim();
  if (result.skipped.length && owner) {
    const list = result.skipped.map((v) => `${v.date} at ${v.time}`).join(", ");
    const who = source.customer_name || source.customer_email;
    const { error } = await resend().emails.send(
      {
        from: `SimpleBookMe <booking@simplebookme.com>`,
        to: owner,
        replyTo: source.customer_email,
        subject: `Repeat visit not booked: ${who} – time already taken`,
        text: `A repeat ${source.service} for ${who}${source.pet_name ? ` (${source.pet_name})` : ""} (every ${series.weeks} weeks) couldn't be booked on ${list}, because another appointment overlaps.\n\nReply to this email to agree a different time with the client. The series carries on with the following dates.`,
        tags: [{ name: "category", value: "recurring_skipped" }],
      },
      { idempotencyKey: `series-skipped/${series.id}/${result.skipped.map((v) => v.date).join(",")}`.slice(0, 256) }
    );
    if (error) console.error("Recurring skipped email failed:", error);
    else await trackEmailUsage(series.site_id);
  }
}

export async function startSeries(siteId: string, customer: CustomerConfig, eventUID: string, weeks: number) {
  if (!RECURRING_WEEKS.includes(weeks)) throw new Error("Choose how often it repeats.");
  const { data: row, error } = await supabase()
    .from("booking_appointments")
    .select("*")
    .eq("site_id", siteId)
    .eq("event_uid", eventUID)
    .maybeSingle();
  if (error || !row) throw new Error("Appointment not found.");
  if ((row as Row).series_id) throw new Error("This appointment already repeats.");

  const series: Series = {
    id: crypto.randomUUID(),
    site_id: siteId,
    source_event_uid: eventUID,
    client_email: row.customer_email,
    weeks,
    active: true,
  };
  const { error: insertError } = await supabase().from("appointment_series").insert(series);
  if (insertError) throw new Error(`appointment_series: ${insertError.message}`);
  await supabase()
    .from("booking_appointments")
    .update({ series_id: series.id, recurrence_weeks: weeks })
    .eq("event_uid", eventUID)
    .eq("site_id", siteId);

  return { series, ...(await extendSeries(series, customer)) };
}

/* Cancel one booked visit: everything scheduled for it, then the row. */
async function removeVisit(row: Row) {
  await cancelAppointment(row.site_id, row.event_uid, { by: "owner", notifyClient: false });
}

export async function stopSeries(siteId: string, seriesId: string, cancelFuture: boolean) {
  const { data: series } = await supabase()
    .from("appointment_series")
    .select("*")
    .eq("id", seriesId)
    .eq("site_id", siteId)
    .maybeSingle();
  if (!series) throw new Error("Repeat not found.");

  await supabase()
    .from("appointment_series")
    .update({ active: false, updated_at: new Date().toISOString() })
    .eq("id", seriesId);

  let cancelled = 0;
  if (cancelFuture) {
    const { data: future } = await supabase()
      .from("booking_appointments")
      .select("*")
      .eq("site_id", siteId)
      .eq("series_id", seriesId)
      .gt("appointment_at", new Date().toISOString());
    for (const row of (future ?? []) as Row[]) {
      if (row.event_uid === series.source_event_uid) continue; // the original booking stays
      await removeVisit(row);
      cancelled += 1;
    }
  }
  await supabase()
    .from("booking_appointments")
    .update({ recurrence_weeks: null })
    .eq("site_id", siteId)
    .eq("series_id", seriesId);

  return { cancelled };
}

/* Daily cron: keep every active series booked ahead. */
export async function extendAllSeries(now = Date.now()) {
  const { data, error } = await supabase().from("appointment_series").select("*").eq("active", true).limit(500);
  if (error) throw new Error(`appointment_series: ${error.message}`);
  const out = { series: 0, created: 0, skipped: 0, failed: 0 };
  for (const s of (data ?? []) as Series[]) {
    try {
      const customer = await loadBusiness(s.site_id);
      if (!customer) continue;
      if (customer.entitlements && customer.entitlements.tier !== "pro") continue; // Pro feature
      const r = await extendSeries(s, customer, now);
      out.series += 1;
      out.created += r.created.length;
      out.skipped += r.skipped.length;
    } catch (e) {
      out.failed += 1;
      console.error("Series extend failed:", s.id, e);
    }
  }
  return out;
}
