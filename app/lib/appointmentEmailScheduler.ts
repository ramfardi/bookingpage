import { trackEmailUsage } from "@/app/lib/emailUsage";
import { isPhoneEmail } from "@/app/lib/clientIdentity";
import { ownerEmailsOn } from "@/app/lib/messaging";
import { petProfileUrl } from "@/app/lib/petProfileLinks";
import { SafeResend as Resend } from "@/app/lib/safeResend";
import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";

import { getSupabase } from "@/app/lib/supabase";
import { defaultItems as defaultInvoiceItems, invoiceUrl as invoiceReviewUrl } from "@/app/lib/invoices";
import { withEntitlements } from "@/app/lib/plan";
import { getServiceDuration } from "@/app/lib/bookingSlots";
import { activeDeposit } from "@/app/lib/deposit";
import { cancelRequestUrl } from "@/app/lib/cancelLinks";
import { cleanLines, itemPrice, suggestedItems } from "@/app/lib/shop";
import { signToken } from "@/app/lib/bookingTokens";
import {
  invoiceReadyEmail,
  leaveReminderEmail,
  reminderEmail,
  reviewRequestEmail,
} from "@/app/lib/email/appointmentEmails";
import {
  cleanTravel,
  leaveNoticeMinutes,
  travelBufferMinutes,
  type BookingTravel,
} from "@/app/lib/mobileService";


const supabase =
  getSupabase();


const resend =
  new Resend(
    process.env.RESEND_API_KEY!
  );


/*
 * Resend officially supports up to 30 days.
 *
 * Use 29 days internally so we never sit exactly
 * on the API boundary.
 */
const SCHEDULE_WINDOW_MS =
  29 *
  24 *
  60 *
  60 *
  1000;


/*
 * Review request = 1 hour after the appointment ends.
 *
 * The appointment's length is its service duration (set per service by
 * the business, default 1 hour), so a 1-hour appointment gets its
 * review request 2 hours after it starts, as before.
 */
const REVIEW_AFTER_END_MS =
  60 *
  60 *
  1000;

const DEFAULT_APPOINTMENT_MINUTES =
  60;


export type EmailKind =
  | "reminder"
  | "review"
  | "rebook" // pet grooming, see rebookReminders.ts
  | "leave" // mobile services: "time to leave" email to the business
  | "invoice"; // "review and send the invoice" to the business, when the visit ends

/*
 * The fields ensureOneEmail needs from an appointment-like row.
 */
export type EmailTarget = Pick<
  AppointmentAutomationRow,
  "event_uid" | "site_id" | "customer_email" | "appointment_at"
>;

const EMAIL_TAGS: Record<EmailKind, string> = {
  reminder: "appointment_reminder",
  review: "appointment_review",
  rebook: "appointment_rebook",
  leave: "appointment_leave",
  invoice: "appointment_invoice",
};

/* Drive time when the client's location couldn't be placed on the map. */
const UNKNOWN_DRIVE_MINUTES = 30;


type EmailQuotaReservation = {
  allowed: boolean;

  duplicate: boolean;

  batchId?: string;

  status?:
    | "reserved"
    | "sent"
    | "partial"
    | "failed";
};


export type AppointmentAutomationRow = {
  event_uid: string;

  site_id: string;

  customer_email: string;

  customer_name:
    string | null;

  service: string;

  appointment_date: string;

  appointment_time: string;

  appointment_at: string;

  reminder_at: string;

  review_at: string;

  reminder_resend_id:
    string | null;

  review_resend_id:
    string | null;

  reminder_quota_counted:
    boolean;

  review_quota_counted:
    boolean;

  // Set in the Clients tab (supabase/deposit_tracking.sql).
  deposit_paid?: boolean;

  pet_name?: string | null;

  // Mobile services (supabase/mobile_services.sql).
  client_location?: string | null;
  client_lat?: number | null;
  client_lon?: number | null;
  travel_distance?: number | null;
  travel_unit?: string | null;
  travel_minutes?: number | null;
  travel_fee?: number | null;
  travel_currency?: string | null;
  leave_at?: string | null;
  leave_resend_id?: string | null;
  leave_quota_counted?: boolean;

  // Invoice review email to the owner at the end of the visit (supabase/phase5.sql).
  invoice_at?: string | null;
  invoice_resend_id?: string | null;
  invoice_quota_counted?: boolean;

  created_at?: string;

  updated_at?: string;
};


type ConfirmedAppointmentInput = {
  eventUID: string;

  siteId: string;

  customerEmail: string;

  customerName?: string;

  service: string;

  appointmentDate: string;

  appointmentTime: string;

  appointmentAt: string;

  /* Service duration in minutes (default 60). */
  durationMinutes?: number;

  /* Mobile service: client's location + estimated drive. */
  travel?: BookingTravel | null;
};

/* Appointment row columns for a mobile visit (all null when not mobile). */
function travelColumns(travel: BookingTravel | null | undefined) {
  return {
    client_location: travel?.location ?? null,
    client_lat: travel?.lat ?? null,
    client_lon: travel?.lon ?? null,
    travel_distance: travel?.distance ?? null,
    travel_unit: travel?.distance !== undefined ? travel?.unit ?? "km" : null,
    travel_minutes: travel ? travelBufferMinutes(travel) || null : null,
    travel_fee: travel?.fee ?? null,
    travel_currency: travel?.fee !== undefined ? travel?.currency ?? "$" : null,
  };
}

export function travelFromRow(row: Partial<AppointmentAutomationRow>): BookingTravel | null {
  return cleanTravel({
    location: row.client_location,
    lat: row.client_lat,
    lon: row.client_lon,
    distance: row.travel_distance,
    unit: row.travel_unit,
    driveMinutes: row.travel_minutes,
    fee: row.travel_fee,
    currency: row.travel_currency,
  });
}


/* =====================================================
   BASIC HELPERS
===================================================== */

export function escapeHtml(
  value: string
) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}


function sanitizeEmailDisplayName(
  value: string
) {
  return value
    .replace(/[\r\n]+/g, " ")
    .replace(/[<>"]/g, "")
    .trim()
    .slice(0, 100);
}

export function validUrl(
  value?: string | null
) {
  if (!value) {
    return null;
  }

  try {
    const url =
      new URL(
        value.trim()
      );

    if (
      url.protocol !== "http:" &&
      url.protocol !== "https:"
    ) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}


function isInsideResendWindow(
  sendAt: Date
) {
  return (
    sendAt.getTime() <=
    Date.now() +
      SCHEDULE_WINDOW_MS
  );
}


/* =====================================================
   LOAD BUSINESS CONFIG
===================================================== */

export async function loadBusiness(
  siteId: string
) {
  const {
    data,
    error,
  } =
    await supabase
      .from("sites")
      .select("data")
      .eq(
        "site_id",
        siteId
      )
      .single();


  if (
    error ||
    !data
  ) {
    console.error(
      "Appointment automation business lookup failed:",
      error
    );

    return null;
  }


  // Plan decides email branding (Pro: no "Booking by SimpleBookMe").
  return withEntitlements(siteId, data.data as CustomerConfig);
}


/* =====================================================
   EXISTING EMAIL QUOTA SYSTEM
===================================================== */

async function reserveOneQuotaUnit({
  siteId,
  eventUID,
  kind,
  sendAt,
}: {
  siteId: string;

  eventUID: string;

  kind: EmailKind;

  sendAt: string;
}) {
  /*
   * Include the scheduled time.
   *
   * If a reminder has already actually been sent and then
   * the appointment gets rescheduled, the replacement
   * reminder is a genuinely new email and may consume
   * another quota unit.
   */
  const key =
    `appointment-${kind}/${eventUID}/${sendAt}`
      .slice(
        0,
        250
      );


  const {
    data,
    error,
  } =
    await supabase.rpc(
      "reserve_site_email_batch",
      {
        p_site_id:
          siteId,

        p_units:
          1,

        /*
         * Reuse your existing booking quota category.
         */
        p_email_type:
          "booking",

        p_idempotency_key:
          key,
      }
    );


  if (error) {
    console.error(
      "Automatic appointment email quota error:",
      error
    );

    return null;
  }


  return data as EmailQuotaReservation;
}


async function finalizeQuota({
  batchId,
  sent,
  resendId,
  errorMessage,
}: {
  batchId: string;

  sent: boolean;

  resendId?: string;

  errorMessage?: string;
}) {
  const {
    error,
  } =
    await supabase.rpc(
      "finalize_site_email_batch",
      {
        p_batch_id:
          batchId,

        p_units_sent:
          sent
            ? 1
            : 0,

        p_resend_email_ids:
          resendId
            ? [resendId]
            : [],

        p_error_message:
          sent
            ? null
            : errorMessage ||
              "Automatic appointment email could not be scheduled.",
      }
    );


  if (error) {
    console.error(
      "Automatic appointment quota finalize error:",
      error
    );
  }
}


/* =====================================================
   EMAIL CONTENT
===================================================== */

function buildReminderEmail({
  row,
  customer,
}: {
  row: AppointmentAutomationRow;

  customer: CustomerConfig;
}) {
  // appointment_at is already an absolute instant from confirmation.
  // Convert only for display; never apply the business offset to send times.
  const businessTimeZone = customer.timeZone?.trim() ?? "";
  let appointmentDate = row.appointment_date;
  let appointmentTime = row.appointment_time.slice(0, 5);
  let timeZoneLabel = "";

  if (businessTimeZone) {
    const local = Temporal.Instant.from(row.appointment_at)
      .toZonedDateTimeISO(businessTimeZone);

    appointmentDate = local.toPlainDate().toString();
    appointmentTime = local.toPlainTime().toString({ smallestUnit: "minute" });
    timeZoneLabel = businessTimeZone;
  }

  return reminderEmail({
    customer,
    service: row.service,
    date: appointmentDate,
    time: appointmentTime,
    timeZoneLabel,
    durationMinutes: getServiceDuration(customer, row.service),
    clientName: row.customer_name || undefined,
    deposit: activeDeposit(customer),
    depositPaid: Boolean(row.deposit_paid),
    cancelRequestUrl: cancelRequestUrl(row.site_id, row.event_uid),
    petName: (row as { pet_name?: string | null }).pet_name || undefined,
    petProfileUrl: customer.templateId === "pet" ? petProfileUrl({ siteId: row.site_id, eventUID: row.event_uid, groomer: false }) : null,
    shopItems: cleanLines((row as { shop_items?: unknown }).shop_items),
    suggestedProducts: reminderSuggestions(row, customer),
    // Mobile visit: the client's place. Otherwise the email shows the salon address.
    travel: travelFromRow(row),
  });
}

/*
 * Shop (Pro): products the groomer assigned to the booked service(s), each
 * with a one-tap link that adds it to this appointment (/api/shop/confirm).
 */
function reminderSuggestions(row: AppointmentAutomationRow, customer: CustomerConfig) {
  const base = (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");
  const existing = cleanLines((row as { shop_items?: unknown }).shop_items);
  return suggestedItems(customer, row.service, existing).map((item) => {
    const price = itemPrice(customer, item);
    const token = signToken({ a: "shop", s: row.site_id, e: row.event_uid, i: `${item.id}:1`, n: `r-${item.id}` });
    return {
      name: item.name,
      price: price.text,
      oldPrice: price.originalText,
      description: item.description ?? null,
      imageUrl: item.imageUrl ?? null,
      addUrl: `${base}/api/shop/confirm?t=${encodeURIComponent(token)}`,
    };
  });
}


function buildReviewEmail({
  row,
  customer,
}: {
  row: AppointmentAutomationRow;

  customer: CustomerConfig;
}) {
  // The business's Google (or other) review link from setup / the editor.
  return reviewRequestEmail({
    customer,
    clientName: row.customer_name || undefined,
    reviewUrl: validUrl(customer.testimonials?.googleReviewLink),
  });
}


/* =====================================================
   CANCEL OLD SCHEDULED EMAIL DURING RESCHEDULE
===================================================== */

export async function prepareOldEmailForReplacement({
  resendId,
  quotaCounted,
}: {
  resendId: string | null;

  quotaCounted: boolean;
}) {
  if (
    !resendId
  ) {
    return {
      resendId: null,
      quotaCounted,
    };
  }


  /*
   * First try to cancel the old scheduled email.
   */
  const {
    error:
      cancelError,
  } =
    await resend
      .emails
      .cancel(
        resendId
      );


  if (
    !cancelError
  ) {
    /*
     * Old email never went out.
     *
     * The quota unit can conceptually be reused for
     * the replacement email.
     */
    return {
      resendId: null,

      quotaCounted,
    };
  }


  /*
   * Cancellation may fail because it already left
   * the scheduled state.
   *
   * Retrieve it to determine whether it was already
   * sent.
   */
  const {
    data:
      existingEmail,

    error:
      retrieveError,
  } =
    await resend
      .emails
      .get(
        resendId
      );


  if (
    !retrieveError &&
    existingEmail &&
    !existingEmail.scheduled_at
  ) {
    /*
     * The old message has already been sent / processed.
     *
     * A replacement is a NEW email and therefore must
     * consume another quota unit.
     */
    return {
      resendId: null,

      quotaCounted:
        false,
    };
  }


  /*
   * Don't risk creating a duplicate while an old email
   * might still be scheduled.
   */
  throw new Error(
    `Could not safely replace scheduled email ${resendId}.`
  );
}


/* =====================================================
   CREATE ONE AUTOMATIC EMAIL
===================================================== */

export async function ensureOneEmail({
  row,
  customer,
  kind,
  sendAt,
  currentResendId,
  quotaCounted,
  buildEmail,
  to,
  replyTo: replyToOverride,
}: {
  row: EmailTarget;

  customer: CustomerConfig;

  kind: EmailKind;

  /*
   * Called after the window checks and before quota is reserved,
   * so invalid stored data never leaves a reserved unit behind.
   */
  buildEmail: () => { subject: string; html: string; text?: string };

  sendAt: Date;

  currentResendId:
    string | null;

  quotaCounted:
    boolean;

  /* Send to someone other than the client (the business, for "leave"). */
  to?: string;

  replyTo?: string;
}) {
  /*
   * Already scheduled.
   */
  if (
    currentResendId
  ) {
    return {
      resendId:
        currentResendId,

      quotaCounted,
    };
  }


  /*
   * Don't schedule reminder emails after the
   * appointment has already started.
   */
  if (
    (kind === "reminder" || kind === "leave") &&
    new Date(
      row.appointment_at
    ).getTime() <=
      Date.now()
  ) {
    return {
      resendId: null,

      quotaCounted,
    };
  }


  /*
   * More than ~30 days away.
   *
   * Daily Vercel cron will handle it later.
   */
  if (
    !isInsideResendWindow(
      sendAt
    )
  ) {
    return {
      resendId: null,

      quotaCounted,
    };
  }


  // Resolve and validate timezone-dependent content before reserving quota.
  // Invalid stored time/zone data must not leave a newly reserved unit behind.
  const email =
    buildEmail();

  let counted =
    quotaCounted;


  let reservedBatchId:
    string | null =
      null;


  /*
   * Consume one quota unit only if this email has
   * never been counted before.
   */
  if (
    !counted
  ) {
    const quota =
      await reserveOneQuotaUnit({
        siteId:
          row.site_id,

        eventUID:
          row.event_uid,

        kind,

        sendAt:
          sendAt.toISOString(),
      });


    if (
      !quota
    ) {
      return {
        resendId: null,

        quotaCounted:
          false,
      };
    }


    /*
     * Idempotent duplicate reservation.
     */
    if (
      quota.duplicate
    ) {
      if (
        quota.status === "sent" ||
        quota.status === "partial"
      ) {
        counted =
          true;
      } else {
        return {
          resendId: null,

          quotaCounted:
            false,
        };
      }
    } else {

      if (
        !quota.allowed
      ) {
        /*
         * Monthly quota exhausted.
         *
         * Leave unscheduled. The daily cron may retry
         * later if the quota period resets before the
         * appointment.
         */
        return {
          resendId: null,

          quotaCounted:
            false,
        };
      }


      if (
        !quota.batchId
      ) {
        console.error(
          "Automatic appointment email quota reservation returned no batch ID."
        );

        return {
          resendId: null,

          quotaCounted:
            false,
        };
      }


      reservedBatchId =
        quota.batchId;
    }
  }

const senderName =
  sanitizeEmailDisplayName(
    customer.businessName ||
      "SimpleBookMe Bookings"
  ) ||
  "SimpleBookMe Bookings";



  const replyTo =
    replyToOverride ||
    customer.email
      ?.replyTo
      ?.trim() ||

    customer.contact
      ?.email
      ?.trim() ||

    customer.email
      ?.bookingNotifications
      ?.trim();


  /*
   * If the intended time has already arrived,
   * send immediately.
   *
   * Example:
   * business confirms an appointment only
   * 12 hours before it starts.
   */
  const shouldSendNow =
    sendAt.getTime() <=
    Date.now() +
      60 * 1000;


const emailPayload = {
  from:
    `${senderName} <booking@simplebookme.com>`,

  to:
    to || row.customer_email,

    ...(replyTo
      ? {
          replyTo,
        }
      : {}),

    subject:
      email.subject,

    html:
      email.html,

    // Plain-text part: multipart emails are less likely to be marked spam.
    ...(email.text ? { text: email.text } : {}),

    /*
     * Useful inside the Resend dashboard.
     */
    tags: [
      {
        name:
          "category",

        value:
          EMAIL_TAGS[kind],
      },
    ],

    ...(
      shouldSendNow
        ? {}
        : {
            scheduledAt:
              sendAt.toISOString(),
          }
    ),
  };


  const {
    data,
    error,
  } =
    await resend
      .emails
      .send(
        emailPayload,

        {
          idempotencyKey:
            `${kind}/${row.event_uid}/${sendAt.toISOString()}`
              .slice(
                0,
                256
              ),
        }
      );


  /*
   * Resend rejected the email.
   */
  if (
    error ||
    !data?.id
  ) {
    console.error(
      `Automatic ${kind} email scheduling failed:`,
      error
    );


    /*
     * If we just reserved a new quota unit,
     * return it.
     */
    if (
      reservedBatchId
    ) {
      await finalizeQuota({
        batchId:
          reservedBatchId,

        sent:
          false,

        errorMessage:
          error?.message ||
          `Automatic ${kind} email scheduling failed.`,
      });
    }


    return {
      resendId: null,

      /*
       * If this was a reused quota unit from a previously
       * cancelled email, retain it.
       */
      quotaCounted:
        quotaCounted,
    };
  }


  // Email caps: count it (soft cap, admin alert at 80% / 100%).
  await trackEmailUsage(row.site_id);

  /*
   * We made a NEW quota reservation and Resend accepted
   * the scheduled email.
   *
   * Count it now.
   */
  if (
    reservedBatchId
  ) {
    await finalizeQuota({
      batchId:
        reservedBatchId,

      sent:
        true,

      resendId:
        data.id,
    });


    counted =
      true;
  }


  return {
    resendId:
      data.id,

    quotaCounted:
      counted,
  };
}


/* =====================================================
   ENSURE BOTH EMAILS
===================================================== */

export async function ensureAppointmentEmails(
  row:
    AppointmentAutomationRow
) {
  const customer =
    await loadBusiness(
      row.site_id
    );


  if (
    !customer
  ) {
    return;
  }

  // Phone-only client (text only / added by the owner without an email):
  // no reminder or review emails, they get texts. The owner's emails still go.
  if (isPhoneEmail(row.customer_email)) {
    await ensureLeaveEmail(row, customer);
    await ensureInvoiceEmail(row, customer);
    return;
  }


  /* ---------------- REMINDER ---------------- */

  const reminderResult =
    await ensureOneEmail({
      row,

      customer,

      kind:
        "reminder",

      buildEmail: () =>
        buildReminderEmail({ row, customer }),

      sendAt:
        new Date(
          row.reminder_at
        ),

      currentResendId:
        row.reminder_resend_id,

      quotaCounted:
        row.reminder_quota_counted,
    });


  const {
    error:
      reminderUpdateError,
  } =
    await supabase
      .from(
        "booking_appointments"
      )
      .update({
        reminder_resend_id:
          reminderResult
            .resendId,

        reminder_quota_counted:
          reminderResult
            .quotaCounted,

        updated_at:
          new Date()
            .toISOString(),
      })
      .eq(
        "event_uid",
        row.event_uid
      );


  if (
    reminderUpdateError
  ) {
    console.error(
      "Could not save reminder scheduling state:",
      reminderUpdateError
    );
  }


  /*
   * Keep the local row current before processing review.
   */
  row.reminder_resend_id =
    reminderResult
      .resendId;

  row.reminder_quota_counted =
    reminderResult
      .quotaCounted;


  /* ---------------- REVIEW ---------------- */

  const reviewResult =
    await ensureOneEmail({
      row,

      customer,

      kind:
        "review",

      buildEmail: () =>
        buildReviewEmail({ row, customer }),

      sendAt:
        new Date(
          row.review_at
        ),

      currentResendId:
        row.review_resend_id,

      quotaCounted:
        row.review_quota_counted,
    });


  const {
    error:
      reviewUpdateError,
  } =
    await supabase
      .from(
        "booking_appointments"
      )
      .update({
        review_resend_id:
          reviewResult
            .resendId,

        review_quota_counted:
          reviewResult
            .quotaCounted,

        updated_at:
          new Date()
            .toISOString(),
      })
      .eq(
        "event_uid",
        row.event_uid
      );


  if (
    reviewUpdateError
  ) {
    console.error(
      "Could not save review scheduling state:",
      reviewUpdateError
    );
  }


  /* ---------------- TIME TO LEAVE (mobile) ---------------- */

  await ensureLeaveEmail(row, customer);


  /* ---------------- INVOICE REVIEW (owner, at the end) ---------------- */

  await ensureInvoiceEmail(row, customer);
}


/*
 * When the visit ends: email the owner the invoice summary with a private
 * "Review & send" link (app/lib/invoices.ts). Pro; owners can turn it off
 * (payments.invoiceEmail = false).
 */
export async function ensureInvoiceEmail(
  row: AppointmentAutomationRow,
  customer: CustomerConfig
) {
  const businessEmail = customer.email?.bookingNotifications?.trim();
  if (!row.invoice_at || !businessEmail) return;
  if (!ownerEmailsOn(customer)) return; // "Email me copies" off (app/lib/messaging.ts)
  if (customer.entitlements && customer.entitlements.tier !== "pro") return;
  if (customer.payments?.invoiceEmail === false) return;

  const result = await ensureOneEmail({
    row,
    customer,
    kind: "invoice",
    to: businessEmail,
    replyTo: row.customer_email,
    sendAt: new Date(row.invoice_at),
    currentResendId: row.invoice_resend_id ?? null,
    quotaCounted: Boolean(row.invoice_quota_counted),
    buildEmail: () => {
      const local = localParts(row, customer);
      return invoiceReadyEmail({
        customer,
        clientName: row.customer_name,
        clientEmail: row.customer_email,
        petName: row.pet_name,
        service: row.service,
        date: local.date,
        time: local.time,
        items: defaultInvoiceItems(customer, row as unknown as Record<string, unknown>),
        reviewUrl: invoiceReviewUrl(row.site_id, row.event_uid),
      });
    },
  });

  const { error } = await supabase
    .from("booking_appointments")
    .update({
      invoice_resend_id: result.resendId,
      invoice_quota_counted: result.quotaCounted,
      updated_at: new Date().toISOString(),
    })
    .eq("event_uid", row.event_uid);
  if (error) console.error("Could not save invoice email state:", error);

  row.invoice_resend_id = result.resendId;
  row.invoice_quota_counted = result.quotaCounted;
}


/*
 * invoice_at = the moment the visit ends. Rescheduling moves it (the old
 * scheduled email is cancelled). Separate update: works before phase5.sql
 * (the columns just aren't there yet).
 */
/* The invoice review email goes out exactly when the visit ends. */
export function invoiceAtFor(appointmentAt: string, durationMinutes: number): string {
  return new Date(new Date(appointmentAt).getTime() + durationMinutes * 60_000).toISOString();
}

async function syncInvoiceSchedule(
  row: AppointmentAutomationRow,
  existing: Partial<AppointmentAutomationRow> | null,
  appointmentChanged: boolean,
  durationMinutes: number
) {
  const invoiceAt = invoiceAtFor(row.appointment_at, durationMinutes);
  let resendId = existing?.invoice_resend_id ?? null;
  let counted = Boolean(existing?.invoice_quota_counted);

  const moved = Boolean(existing?.invoice_at) && existing!.invoice_at !== invoiceAt;
  if ((appointmentChanged || moved) && resendId) {
    const old = await prepareOldEmailForReplacement({ resendId, quotaCounted: counted });
    resendId = old.resendId;
    counted = old.quotaCounted;
  }

  const { error } = await supabase
    .from("booking_appointments")
    .update({ invoice_at: invoiceAt, invoice_resend_id: resendId, invoice_quota_counted: counted })
    .eq("event_uid", row.event_uid);
  if (error) return; // supabase/phase5.sql not run yet

  row.invoice_at = invoiceAt;
  row.invoice_resend_id = resendId;
  row.invoice_quota_counted = counted;
}


/*
 * Mobile visit: email the business when it's time to head out
 * (drive time + their notice before the appointment).
 */
export async function ensureLeaveEmail(
  row: AppointmentAutomationRow,
  customer: CustomerConfig
) {
  const travel = travelFromRow(row);
  const businessEmail = customer.email?.bookingNotifications?.trim();
  if (!row.leave_at || !travel || !businessEmail) return;
  if (!ownerEmailsOn(customer)) return; // "Email me copies" off (app/lib/messaging.ts)

  const result = await ensureOneEmail({
    row,
    customer,
    kind: "leave",
    to: businessEmail,
    replyTo: row.customer_email,
    sendAt: new Date(row.leave_at),
    currentResendId: row.leave_resend_id ?? null,
    quotaCounted: Boolean(row.leave_quota_counted),
    buildEmail: () => {
      const local = localParts(row, customer);
      const drive = travel.driveMinutes ?? UNKNOWN_DRIVE_MINUTES;
      const leaveBy = new Date(new Date(row.appointment_at).getTime() - drive * 60_000);
      return leaveReminderEmail({
        customer,
        service: row.service,
        date: local.date,
        time: local.time,
        timeZoneLabel: local.timeZoneLabel,
        durationMinutes: getServiceDuration(customer, row.service),
        clientName: row.customer_name || undefined,
        clientEmail: row.customer_email,
        petName: row.pet_name || undefined,
        travel,
        leaveByTime: local.at(leaveBy),
      });
    },
  });

  const { error } = await supabase
    .from("booking_appointments")
    .update({
      leave_resend_id: result.resendId,
      leave_quota_counted: result.quotaCounted,
      updated_at: new Date().toISOString(),
    })
    .eq("event_uid", row.event_uid);

  if (error) {
    console.error("Could not save leave reminder state:", error);
  }

  row.leave_resend_id = result.resendId;
  row.leave_quota_counted = result.quotaCounted;
}


/* Business-local date/time of an appointment row (and of any instant). */
function localParts(row: AppointmentAutomationRow, customer: CustomerConfig) {
  const tz = customer.timeZone?.trim() ?? "";
  if (!tz) {
    return {
      date: row.appointment_date,
      time: row.appointment_time.slice(0, 5),
      timeZoneLabel: "",
      at: (d: Date) => {
        // Floating times: shift by the same offset as the appointment.
        const [h, m] = row.appointment_time.slice(0, 5).split(":").map(Number);
        const diff = Math.round((new Date(row.appointment_at).getTime() - d.getTime()) / 60_000);
        const mins = (((h * 60 + m - diff) % 1440) + 1440) % 1440;
        return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
      },
    };
  }
  const local = Temporal.Instant.from(row.appointment_at).toZonedDateTimeISO(tz);
  return {
    date: local.toPlainDate().toString(),
    time: local.toPlainTime().toString({ smallestUnit: "minute" }),
    timeZoneLabel: tz,
    at: (d: Date) =>
      Temporal.Instant.fromEpochMilliseconds(d.getTime())
        .toZonedDateTimeISO(tz)
        .toPlainTime()
        .toString({ smallestUnit: "minute" }),
  };
}


/* =====================================================
   CONFIRMED / RESCHEDULED APPOINTMENT
===================================================== */

export async function syncConfirmedAppointment(
  input:
    ConfirmedAppointmentInput,
  opts?: { defer?: boolean }
): Promise<(() => Promise<void>) | undefined> {
  const appointmentAt =
    new Date(
      input.appointmentAt
    );


  if (
    Number.isNaN(
      appointmentAt.getTime()
    )
  ) {
    throw new Error(
      "Invalid appointment_at."
    );
  }


  const appointmentAtIso =
    appointmentAt
      .toISOString();


  const reminderAt =
    new Date(
      appointmentAt.getTime() -
      24 *
      60 *
      60 *
      1000
    );


  const durationMinutes =
    Number.isFinite(input.durationMinutes) &&
    (input.durationMinutes ?? 0) > 0
      ? (input.durationMinutes as number)
      : DEFAULT_APPOINTMENT_MINUTES;


  const reviewAt =
    new Date(
      appointmentAt.getTime() +
      durationMinutes * 60 * 1000 +
      REVIEW_AFTER_END_MS
    );


  /*
   * Load existing record so a confirmation click is
   * idempotent and rescheduling can replace old
   * scheduled emails.
   */
  const {
    data:
      existing,

    error:
      existingError,
  } =
    await supabase
      .from(
        "booking_appointments"
      )
      .select("*")
      .eq(
        "event_uid",
        input.eventUID
      )
      .maybeSingle();


  if (
    existingError
  ) {
    throw existingError;
  }


  let reminderResendId =
    existing
      ?.reminder_resend_id ??
    null;


  let reviewResendId =
    existing
      ?.review_resend_id ??
    null;


  let reminderQuotaCounted =
    existing
      ?.reminder_quota_counted ??
    false;


  let reviewQuotaCounted =
    existing
      ?.review_quota_counted ??
    false;


  let leaveResendId: string | null =
    existing?.leave_resend_id ?? null;

  let leaveQuotaCounted: boolean =
    existing?.leave_quota_counted ?? false;


  /*
   * Mobile visit: "time to leave" email = drive time + notice before.
   */
  const travel = input.travel ?? null;
  const leaveAt = travel
    ? new Date(
        appointmentAt.getTime() -
          ((travel.driveMinutes ?? UNKNOWN_DRIVE_MINUTES) + leaveNoticeMinutes(await loadBusiness(input.siteId))) *
            60_000
      )
    : null;

  const leaveChanged =
    Boolean(existing) &&
    (existing?.leave_at ? new Date(existing.leave_at).getTime() : null) !==
      (leaveAt ? leaveAt.getTime() : null);


  const appointmentChanged =
    existing &&
    new Date(
      existing.appointment_at
    ).getTime() !==
      appointmentAt.getTime();


  /*
   * RESCHEDULE
   */
  if (
    appointmentChanged
  ) {
    const oldReminder =
      await prepareOldEmailForReplacement({
        resendId:
          reminderResendId,

        quotaCounted:
          reminderQuotaCounted,
      });


    reminderResendId =
      oldReminder
        .resendId;


    reminderQuotaCounted =
      oldReminder
        .quotaCounted;


    const oldReview =
      await prepareOldEmailForReplacement({
        resendId:
          reviewResendId,

        quotaCounted:
          reviewQuotaCounted,
      });


    reviewResendId =
      oldReview
        .resendId;


    reviewQuotaCounted =
      oldReview
        .quotaCounted;
  }


  if (
    (appointmentChanged || leaveChanged) &&
    leaveResendId
  ) {
    const oldLeave =
      await prepareOldEmailForReplacement({
        resendId: leaveResendId,
        quotaCounted: leaveQuotaCounted,
      });

    leaveResendId = oldLeave.resendId;
    leaveQuotaCounted = oldLeave.quotaCounted;
  }


  const row:
    AppointmentAutomationRow =
      {
        event_uid:
          input.eventUID,

        site_id:
          input.siteId,

        customer_email:
          input.customerEmail,

        customer_name:
          input.customerName
            ?.trim() ||
          null,

        service:
          input.service,

        appointment_date:
          input.appointmentDate,

        appointment_time:
          input.appointmentTime,

        appointment_at:
          appointmentAtIso,

        reminder_at:
          reminderAt
            .toISOString(),

        review_at:
          reviewAt
            .toISOString(),

        reminder_resend_id:
          reminderResendId,

        review_resend_id:
          reviewResendId,

        reminder_quota_counted:
          reminderQuotaCounted,

        review_quota_counted:
          reviewQuotaCounted,
      };


  const mobileColumns = {
    ...travelColumns(travel),
    leave_at: leaveAt ? leaveAt.toISOString() : null,
    leave_resend_id: leaveResendId,
    leave_quota_counted: leaveQuotaCounted,
  };


  const upsert = (extra: object) =>
    supabase
      .from("booking_appointments")
      .upsert(
        { ...row, ...extra, updated_at: new Date().toISOString() },
        { onConflict: "event_uid" }
      );

  /*
   * Write the mobile columns for mobile visits, and for existing rows
   * that have them (so a reschedule clears old values). A plain new
   * appointment never touches them, so it works before the SQL is run.
   */
  const writeMobile =
    Boolean(travel) || Boolean(existing && "leave_at" in existing);

  let { error: upsertError } = await upsert(writeMobile ? mobileColumns : {});

  if (upsertError && writeMobile) {
    /*
     * Mobile columns not added yet (supabase/mobile_services.sql). Save
     * the appointment anyway so its time is blocked and the client's
     * reminder still goes out.
     */
    console.error("Saving mobile visit details failed, saving without them:", upsertError);
    ({ error: upsertError } = await upsert({}));
  } else if (!upsertError && writeMobile) {
    Object.assign(row, mobileColumns);
  }

  if (
    upsertError
  ) {
    throw upsertError;
  }


  /*
   * Schedule immediately if inside Resend's window.
   *
   * Otherwise daily cron will pick it up later.
   */
  const scheduleEmails = async () => {
    await syncInvoiceSchedule(row, existing ?? null, Boolean(appointmentChanged), durationMinutes);
    await ensureAppointmentEmails(row);
  };

  // opts.defer: the appointment is saved; the caller schedules its emails
  // later (e.g. after answering the groomer, so Confirm feels instant).
  if (opts?.defer) return scheduleEmails;
  await scheduleEmails();
}
