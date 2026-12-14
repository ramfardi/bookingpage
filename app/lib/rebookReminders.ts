import { Resend } from "resend";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import {
  ensureOneEmail,
  escapeHtml,
  loadBusiness,
  prepareOldEmailForReplacement,
  validUrl,
} from "@/app/lib/appointmentEmailScheduler";
import { clampRebookWeeks } from "@/app/lib/petGrooming";

/*
 * Pet grooming rebook reminders.
 *
 * When a groomer confirms an appointment, we store one row in
 * booking_rebook_reminders (SQL: supabase/rebook_reminders.sql). A week
 * before the pet is due for the next groom, the owner gets an email
 * with a button to book again.
 *
 * Resend schedules at most ~30 days ahead, so rows further out are
 * picked up by the daily cron (app/api/cron/schedule-appointment-emails).
 *
 * Everything here is best-effort: callers wrap it in try/catch so a
 * problem never affects confirming the appointment itself.
 */

const supabase = getSupabase();
const resend = new Resend(process.env.RESEND_API_KEY!);

const DAY_MS = 24 * 60 * 60 * 1000;

/* Send the reminder this long before the pet is due. */
const SEND_BEFORE_DUE_MS = 7 * DAY_MS;

/* Never send sooner than this after the appointment. */
const MIN_AFTER_APPOINTMENT_MS = 7 * DAY_MS;

/* The cron does not send reminders that are this overdue. */
export const REBOOK_STALE_AFTER_MS = 3 * DAY_MS;

const TABLE = "booking_rebook_reminders";

export type RebookReminderRow = {
  event_uid: string;
  site_id: string;
  customer_email: string;
  customer_name: string | null;
  pet_name: string | null;
  service: string;
  appointment_at: string;
  send_at: string;
  due_at: string;
  resend_id: string | null;
  quota_counted: boolean;
};

type RebookInput = {
  eventUID: string;
  siteId: string;
  customerEmail: string;
  customerName?: string;
  petName?: string;
  service: string;
  appointmentAt: string;
};

function rebookEnabled(customer: CustomerConfig | null): customer is CustomerConfig {
  return Boolean(customer?.rebookReminder?.enabled);
}

/* Where the owner goes to book again. */
function bookingUrl(customer: CustomerConfig): string | null {
  if (customer.booking?.is_external) {
    return validUrl(customer.booking.bookingLink);
  }

  const subdomain = customer.subdomain?.trim();
  return subdomain ? `https://${subdomain}.simplebookme.com/booking` : null;
}

function sameText(a: string | null | undefined, b: string | null | undefined) {
  return (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
}

/* =====================================================
   EMAIL CONTENT
===================================================== */

function buildRebookEmail({
  row,
  customer,
}: {
  row: RebookReminderRow;
  customer: CustomerConfig;
}) {
  const businessName = customer.businessName || "your groomer";
  const safeBusiness = escapeHtml(businessName);
  const safeName = escapeHtml(row.customer_name || "");
  const petName = row.pet_name?.trim() || "";
  const safePet = escapeHtml(petName);
  const weeks = clampRebookWeeks(customer.rebookReminder?.weeks);
  const link = bookingUrl(customer);
  const since = weeks - 1 === 1 ? "a week" : `about ${weeks - 1} weeks`;

  const contactEmail = customer.contact?.email?.trim();
  const contactPhone = customer.contact?.phone?.trim();

  const subject = petName
    ? `${petName} is almost due for a groom 🐾`
    : `Time to book your pet's next groom 🐾`;

  const lead = petName
    ? `It's been ${since} since ${safePet}'s last visit with <strong>${safeBusiness}</strong>, so ${safePet} will be due for a groom next week.`
    : `It's been ${since} since your pet's last visit with <strong>${safeBusiness}</strong>, so they'll be due for a groom next week.`;

  const html = `
    <div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;line-height:1.6;color:#111827;">
      <h2>${petName ? `Time for ${safePet}'s next groom` : "Time for the next groom"}</h2>

      ${safeName ? `<p>Hi ${safeName},</p>` : ""}

      <p>${lead}</p>

      <p>Regular grooming keeps coats healthy and mat-free, and booking early gets you the time that suits you best.</p>

      ${
        link
          ? `<p style="margin:28px 0;">
               <a href="${escapeHtml(link)}"
                  style="display:inline-block;padding:12px 18px;background:#0f766e;color:#ffffff;text-decoration:none;border-radius:7px;font-weight:600;">
                 Book the next groom
               </a>
             </p>`
          : ""
      }

      ${
        contactEmail || contactPhone
          ? `<p>Questions? Contact ${safeBusiness}${
              contactPhone ? ` at ${escapeHtml(contactPhone)}` : ""
            }${
              contactEmail
                ? `${contactPhone ? " or " : " at "}<a href="mailto:${escapeHtml(contactEmail)}">${escapeHtml(contactEmail)}</a>`
                : ""
            }.</p>`
          : ""
      }

      <p style="font-size:12px;color:#6b7280;">
        You're getting this because you booked with ${safeBusiness}.
        Don't want these reminders? Reply to this email and let them know.
      </p>
    </div>
  `;

  return { subject, html };
}

/* =====================================================
   SCHEDULE ONE REMINDER
===================================================== */

export async function ensureRebookEmail(
  row: RebookReminderRow,
  loadedCustomer?: CustomerConfig | null
) {
  if (row.resend_id) return;

  const customer = loadedCustomer ?? (await loadBusiness(row.site_id));

  // The groomer turned the feature off after this was stored.
  if (!rebookEnabled(customer)) return;

  const result = await ensureOneEmail({
    row: {
      event_uid: row.event_uid,
      site_id: row.site_id,
      customer_email: row.customer_email,
      appointment_at: row.appointment_at,
    },
    customer,
    kind: "rebook",
    sendAt: new Date(row.send_at),
    currentResendId: row.resend_id,
    quotaCounted: row.quota_counted,
    buildEmail: () => buildRebookEmail({ row, customer }),
  });

  const { error } = await supabase
    .from(TABLE)
    .update({
      resend_id: result.resendId,
      quota_counted: result.quotaCounted,
      updated_at: new Date().toISOString(),
    })
    .eq("event_uid", row.event_uid);

  if (error) {
    console.error("Could not save rebook reminder state:", error);
  }
}

/* =====================================================
   CANCEL OLDER REMINDERS FOR THE SAME PET
===================================================== */

/*
 * The owner booked again, so reminders from their earlier
 * appointments (same pet) are no longer needed.
 */
async function cancelEarlierReminders(input: RebookInput, email: string) {
  const { data, error } = await supabase
    .from(TABLE)
    .select("event_uid, pet_name, resend_id")
    .eq("site_id", input.siteId)
    .eq("customer_email", email)
    .neq("event_uid", input.eventUID)
    .lt("appointment_at", input.appointmentAt)
    .gt("send_at", new Date().toISOString());

  if (error) {
    console.error("Rebook reminder lookup failed:", error);
    return;
  }

  for (const old of data ?? []) {
    if (!sameText(old.pet_name, input.petName)) continue;

    if (old.resend_id) {
      const { error: cancelError } = await resend.emails.cancel(old.resend_id);
      if (cancelError) {
        console.error("Could not cancel earlier rebook reminder:", cancelError);
        continue;
      }
    }

    await supabase.from(TABLE).delete().eq("event_uid", old.event_uid);
  }
}

/* =====================================================
   CONFIRMED APPOINTMENT
===================================================== */

export async function syncRebookReminder(input: RebookInput) {
  const customer = await loadBusiness(input.siteId);
  if (!rebookEnabled(customer)) return;

  const appointmentAt = new Date(input.appointmentAt);
  if (Number.isNaN(appointmentAt.getTime())) return;

  const email = input.customerEmail.trim().toLowerCase();
  if (!email) return;

  const weeks = clampRebookWeeks(customer.rebookReminder?.weeks);
  const dueAt = new Date(appointmentAt.getTime() + weeks * 7 * DAY_MS);
  const sendAt = new Date(
    Math.max(
      dueAt.getTime() - SEND_BEFORE_DUE_MS,
      appointmentAt.getTime() + MIN_AFTER_APPOINTMENT_MS
    )
  );

  const { data: existing, error: existingError } = await supabase
    .from(TABLE)
    .select("*")
    .eq("event_uid", input.eventUID)
    .maybeSingle();

  if (existingError) throw existingError;

  let resendId: string | null = existing?.resend_id ?? null;
  let quotaCounted: boolean = existing?.quota_counted ?? false;

  // Rescheduled appointment or changed interval: replace the old email.
  if (existing && new Date(existing.send_at).getTime() !== sendAt.getTime()) {
    const replaced = await prepareOldEmailForReplacement({
      resendId,
      quotaCounted,
    });
    resendId = replaced.resendId;
    quotaCounted = replaced.quotaCounted;
  }

  const row: RebookReminderRow = {
    event_uid: input.eventUID,
    site_id: input.siteId,
    customer_email: email,
    customer_name: input.customerName?.trim() || null,
    pet_name: input.petName?.trim().slice(0, 50) || null,
    service: input.service.slice(0, 200),
    appointment_at: appointmentAt.toISOString(),
    send_at: sendAt.toISOString(),
    due_at: dueAt.toISOString(),
    resend_id: resendId,
    quota_counted: quotaCounted,
  };

  const { error: upsertError } = await supabase
    .from(TABLE)
    .upsert(
      { ...row, updated_at: new Date().toISOString() },
      { onConflict: "event_uid" }
    );

  if (upsertError) throw upsertError;

  await cancelEarlierReminders(input, email);

  // Inside Resend's window: schedule now. Otherwise the daily cron will.
  await ensureRebookEmail(row, customer);
}

/* =====================================================
   DAILY CRON
===================================================== */

export async function scheduleDueRebookReminders(cutoff: Date) {
  const { data, error } = await supabase
    .from(TABLE)
    .select("*")
    .is("resend_id", null)
    .lte("send_at", cutoff.toISOString())
    .gt("send_at", new Date(Date.now() - REBOOK_STALE_AFTER_MS).toISOString())
    .limit(100);

  if (error) {
    console.error("Rebook reminder cron lookup failed:", error);
    return { found: 0, processed: 0, failed: 0 };
  }

  let processed = 0;
  let failed = 0;

  for (const row of (data ?? []) as RebookReminderRow[]) {
    try {
      await ensureRebookEmail(row);
      processed += 1;
    } catch (err) {
      failed += 1;
      console.error("Rebook reminder scheduling error:", {
        eventUID: row.event_uid,
        err,
      });
    }
  }

  return { found: data?.length ?? 0, processed, failed };
}
