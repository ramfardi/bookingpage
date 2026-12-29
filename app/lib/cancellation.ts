import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";
import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { signToken } from "@/app/lib/bookingTokens";
export { cancelRequestUrl, readCancelRequestToken } from "@/app/lib/cancelLinks";
import { cancelSmsReminder } from "@/app/lib/sms";
import { notifyWaitlist } from "@/app/lib/waitlist";
import { bookingUrl } from "@/app/lib/rebookReminders";
import { withEntitlements } from "@/app/lib/plan";
import { trackEmailUsage } from "@/app/lib/emailUsage";
import { NO_EMAIL_DOMAIN } from "@/app/lib/csvImport";
import { isPhoneEmail } from "@/app/lib/clientIdentity";
import { textOn } from "@/app/lib/messaging";
import { cleanPhone } from "@/app/lib/phone";
import { cancelSiteTexts, sendSiteText } from "@/app/lib/sms";
import { cancelledText } from "@/app/lib/clientTexts";
import { appointmentCancelledEmail, cancelRequestToOwnerEmail } from "@/app/lib/email/cancelEmails";

/*
 * Cancelling appointments: one place that does everything, used by
 * - the groomer's "Cancel appointment" (Upcoming, Route, Clients),
 * - the cancel link in the groomer's confirmation email,
 * - approving a client's cancellation request.
 *
 * Cancelling removes the appointment (its time is bookable again) and
 * stops everything scheduled for it: reminder, review, "time to leave",
 * invoice and rebook emails, the text reminder, and any open "Optimize my
 * route" request. People on the waitlist for that day are told, the
 * client can be emailed, and a record is kept for the client's history.
 *
 * Clients can't cancel by themselves: they send a request (link in their
 * confirmation and reminder emails) and the groomer approves it, so the
 * groomer stays in charge of deposits and late cancellations.
 */

const BASE_URL = () => (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");
const db = () => getSupabase();
const resend = () => new Resend(process.env.RESEND_API_KEY!);

type Row = Record<string, unknown> & {
  event_uid: string;
  site_id: string;
  customer_email: string;
  customer_name?: string | null;
  pet_name?: string | null;
  service?: string | null;
  appointment_at: string;
  appointment_date?: string | null;
  appointment_time?: string | null;
};

/* ---------- links ---------- */

/* Groomer: the one-tap cancel page (same link as in their confirmation email). */
export function ownerCancelUrl(row: Row, local: { date: string; time: string }) {
  return (
    `${BASE_URL()}/api/booking/cancel?token=` +
    encodeURIComponent(
      signToken({
        action: "cancel",
        siteId: row.site_id,
        eventUID: row.event_uid,
        service: row.service ?? "",
        date: local.date,
        time: local.time,
        customer_email: row.customer_email,
        customer_name: String(row.customer_name ?? "").slice(0, 100),
      })
    )
  );
}

/* ---------- helpers ---------- */

export async function loadAppointment(siteId: string, eventUID: string): Promise<Row | null> {
  const { data, error } = await db()
    .from("booking_appointments")
    .select("*")
    .eq("site_id", siteId)
    .eq("event_uid", eventUID)
    .maybeSingle();
  if (error) throw new Error(`appointment: ${error.message}`);
  return (data as Row | null) ?? null;
}

export async function loadSite(siteId: string): Promise<CustomerConfig | null> {
  const { data } = await db().from("sites").select("data").eq("site_id", siteId).maybeSingle();
  return data?.data ? withEntitlements(siteId, data.data as CustomerConfig) : null;
}

/* Business-local date + time of an appointment. */
export function localWhen(row: Row, customer: CustomerConfig | null) {
  const tz = customer?.timeZone?.trim();
  if (tz) {
    try {
      const z = Temporal.Instant.from(new Date(row.appointment_at).toISOString()).toZonedDateTimeISO(tz);
      return { date: z.toPlainDate().toString(), time: z.toPlainTime().toString({ smallestUnit: "minute" }) };
    } catch {
      // fall through
    }
  }
  return {
    date: String(row.appointment_date ?? row.appointment_at).slice(0, 10),
    time: String(row.appointment_time ?? "").slice(0, 5) || new Date(row.appointment_at).toISOString().slice(11, 16),
  };
}

async function cancelScheduledEmail(id: unknown) {
  if (!id || typeof id !== "string") return;
  const { error } = await resend().emails.cancel(id);
  // Already sent emails can't be cancelled; that's fine.
  if (error) console.warn("Could not cancel scheduled email", id, error.message);
}

function sender(customer: CustomerConfig) {
  const name = (customer.businessName || "Your groomer").replace(/[\r\n"<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  const replyTo =
    customer.email?.replyTo?.trim() || customer.contact?.email?.trim() || customer.email?.bookingNotifications?.trim();
  return { from: `${name || "Your groomer"} <booking@simplebookme.com>`, replyTo };
}

const realEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !email.endsWith(NO_EMAIL_DOMAIN);

/* ---------- cancel ---------- */

export type CancelResult = {
  status: "cancelled" | "not_found";
  when?: { date: string; time: string };
  service?: string;
  clientName?: string | null;
  clientEmail?: string;
  clientEmailed: boolean;
  waitlistNotified: number;
};

export async function cancelAppointment(
  siteId: string,
  eventUID: string,
  opts: { by: "owner" | "client"; notifyClient: boolean; message?: string | null; customer?: CustomerConfig | null }
): Promise<CancelResult> {
  const row = await loadAppointment(siteId, eventUID);
  if (!row) return { status: "not_found", clientEmailed: false, waitlistNotified: 0 };
  const customer = opts.customer ?? (await loadSite(siteId));
  const when = localWhen(row, customer);

  // Stop everything scheduled for it.
  await Promise.all([
    cancelScheduledEmail(row.reminder_resend_id),
    cancelScheduledEmail(row.review_resend_id),
    cancelScheduledEmail(row.leave_resend_id),
    cancelScheduledEmail(row.invoice_resend_id),
  ]);
  await cancelSmsReminder(row).catch((e) => console.error("Cancelling text reminder failed:", e));
  // Scheduled review text (and any other scheduled text for this visit).
  await cancelSiteTexts(siteId, eventUID, ["review", "confirmation"]).catch((e) => console.error("Cancelling scheduled texts failed:", e));

  const { data: rebook } = await db().from("booking_rebook_reminders").select("resend_id").eq("event_uid", eventUID).maybeSingle();
  if (rebook) {
    await cancelScheduledEmail(rebook.resend_id);
    await db().from("booking_rebook_reminders").delete().eq("event_uid", eventUID);
  }

  // Open "Optimize my route" requests about it are void now (table may not exist).
  await db()
    .from("route_proposals")
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("site_id", siteId)
    .eq("event_uid", eventUID)
    .in("status", ["pending", "accepted"])
    .then(({ error }) => error && console.warn("Route proposals not updated:", error.message));

  const { error: deleteError } = await db().from("booking_appointments").delete().eq("event_uid", eventUID).eq("site_id", siteId);
  if (deleteError) throw new Error(`cancel: ${deleteError.message}`);

  // Repeating appointments: the daily job mustn't book this date again, and
  // the series keeps going if this was the visit it was started from.
  if (row.series_id) await keepSeriesGoing(String(row.series_id), eventUID, when.date).catch((e) => console.error("Series update failed:", e));

  // A record for the client's history (supabase/cancellations_clients.sql).
  await db()
    .from("cancelled_appointments")
    .insert({
      site_id: siteId,
      event_uid: eventUID,
      client_email: String(row.customer_email ?? "").toLowerCase(),
      client_name: row.customer_name ?? null,
      pet_name: row.pet_name ?? null,
      service: row.service ?? null,
      appointment_at: row.appointment_at,
      cancelled_by: opts.by,
      reason: (opts.by === "client" ? String(row.cancel_request_note ?? "") : String(opts.message ?? "")).slice(0, 1000) || null,
    })
    .then(({ error }) => error && console.warn("Cancellation not logged:", error.message));

  // Fill the gap: email people on the waitlist for that day.
  let waitlistNotified = 0;
  if (customer && new Date(row.appointment_at).getTime() > Date.now()) {
    waitlistNotified = await notifyWaitlist(siteId, customer, { date: when.date, time: when.time, service: row.service ?? null }).catch(
      (e) => {
        console.error("Waitlist notify failed:", e);
        return 0;
      }
    );
  }

  // Tell the client.
  let clientEmailed = false;
  const to = String(row.customer_email ?? "").trim();
  if (opts.notifyClient && customer && realEmail(to) && new Date(row.appointment_at).getTime() > Date.now() - 3_600_000) {
    const email = appointmentCancelledEmail({
      customer,
      clientName: row.customer_name,
      petName: row.pet_name,
      service: String(row.service || "appointment"),
      date: when.date,
      time: when.time,
      byClient: opts.by === "client",
      message: opts.message,
      bookUrl: bookingUrl(customer),
    });
    const s = sender(customer);
    const { error } = await resend().emails.send(
      {
        from: s.from,
        to,
        ...(s.replyTo ? { replyTo: s.replyTo } : {}),
        subject: email.subject,
        html: email.html,
        text: email.text,
        tags: [{ name: "category", value: "appointment_cancelled" }],
      },
      { idempotencyKey: `cancelled/${eventUID}`.slice(0, 256) }
    );
    if (error) console.error("Cancellation email failed:", error);
    else {
      clientEmailed = true;
      await trackEmailUsage(siteId);
    }
  }

  // By text (app/lib/messaging.ts): text-only clients, or clients who ticked "text me".
  let clientTexted = false;
  const phone = cleanPhone(row.customer_phone);
  if (
    opts.notifyClient &&
    opts.by === "owner" &&
    customer &&
    phone &&
    (isPhoneEmail(to) || row.sms_consent === true) &&
    textOn(customer, "changes") &&
    new Date(row.appointment_at).getTime() > Date.now() - 3_600_000
  ) {
    const r = await sendSiteText({
      siteId,
      to: phone,
      body: cancelledText(customer, new Date(row.appointment_at).getTime(), row.pet_name ?? null, String(row.service || "appointment"), opts.message),
      kind: "change",
      eventUID,
    });
    clientTexted = r.ok;
    if (!r.ok) console.warn("Cancellation text not sent:", r.reason);
  }
  void clientTexted;

  return {
    status: "cancelled",
    when,
    service: String(row.service ?? ""),
    clientName: row.customer_name ?? null,
    clientEmail: to,
    clientEmailed,
    waitlistNotified,
  };
}

async function keepSeriesGoing(seriesId: string, eventUID: string, date: string) {
  const { data: series } = await db().from("appointment_series").select("*").eq("id", seriesId).maybeSingle();
  if (!series) return;
  const patch: Record<string, unknown> = {
    skipped_dates: [...new Set([...((series.skipped_dates as string[] | null) ?? []), date])].slice(-50),
    updated_at: new Date().toISOString(),
  };
  if (series.source_event_uid === eventUID) {
    const { data: next } = await db()
      .from("booking_appointments")
      .select("event_uid")
      .eq("series_id", seriesId)
      .order("appointment_at", { ascending: true })
      .limit(1);
    if (next?.[0]) patch.source_event_uid = next[0].event_uid;
  }
  await db().from("appointment_series").update(patch).eq("id", seriesId);
}

/* ---------- client asks to cancel ---------- */

export type RequestResult =
  | { status: "requested" | "already"; row: Row; customer: CustomerConfig; when: { date: string; time: string } }
  | { status: "past"; row: Row; customer: CustomerConfig; when: { date: string; time: string } }
  | { status: "not_found" };

export async function requestCancellation(siteId: string, eventUID: string, reason: string | null): Promise<RequestResult> {
  const [row, customer] = await Promise.all([loadAppointment(siteId, eventUID), loadSite(siteId)]);
  if (!row || !customer) return { status: "not_found" };
  const when = localWhen(row, customer);
  if (new Date(row.appointment_at).getTime() <= Date.now()) return { status: "past", row, customer, when };
  if (row.cancel_requested_at) return { status: "already", row, customer, when };

  const note = reason?.trim().slice(0, 1000) || null;
  const { error } = await db()
    .from("booking_appointments")
    .update({ cancel_requested_at: new Date().toISOString(), cancel_request_note: note })
    .eq("site_id", siteId)
    .eq("event_uid", eventUID);
  // Columns not added yet: the groomer still gets the email.
  if (error) console.warn("Cancel request not saved on the appointment:", error.message);

  const owner = customer.email?.bookingNotifications?.trim();
  if (owner) {
    const email = cancelRequestToOwnerEmail({
      customer,
      clientName: row.customer_name,
      clientEmail: row.customer_email,
      petName: row.pet_name,
      service: String(row.service || "appointment"),
      date: when.date,
      time: when.time,
      reason: note,
      cancelUrl: ownerCancelUrl(row, when),
      depositPaid: Boolean(row.deposit_paid),
    });
    const { error: sendError } = await resend().emails.send(
      {
        from: `SimpleBookMe <booking@simplebookme.com>`,
        to: owner,
        replyTo: row.customer_email,
        subject: email.subject,
        html: email.html,
        text: email.text,
        tags: [{ name: "category", value: "cancel_request" }],
      },
      { idempotencyKey: `cancel-request/${eventUID}`.slice(0, 256) }
    );
    if (sendError) console.error("Cancel request email failed:", sendError);
    else await trackEmailUsage(siteId);
  }

  return { status: "requested", row: { ...row, cancel_requested_at: new Date().toISOString() }, customer, when };
}
