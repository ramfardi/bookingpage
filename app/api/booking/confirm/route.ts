import { after } from "next/server";
import { ownerEmailsOn, textOn } from "@/app/lib/messaging";
import { isPhoneEmail } from "@/app/lib/clientIdentity";
import { cleanPhone } from "@/app/lib/phone";
import { sendSiteText } from "@/app/lib/sms";
import { confirmedText, scheduleReviewText } from "@/app/lib/clientTexts";
export const runtime = "nodejs";

import { petProfileUrl } from "@/app/lib/petProfileLinks";
import { applyIntakeToPet, sendPetProfileRequest } from "@/app/lib/petProfileServer";
import { cleanAnswers } from "@/app/lib/serviceRules";
import { trackEmailUsage } from "@/app/lib/emailUsage";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { signToken, verifyToken } from "@/app/lib/bookingTokens";
import { getServiceDuration } from "@/app/lib/bookingSlots";
import { findConflict } from "@/app/lib/bookingConflicts";
import { OWNER_STAFF_ID, hasTeam, staffColumn } from "@/app/lib/staff";
import { loadGroomers } from "@/app/lib/staffServer";
import {
  confirmationToBusinessEmail,
  confirmationToClientEmail,
} from "@/app/lib/email/appointmentEmails";
import { createICS } from "@/app/lib/calendar";
import { Temporal } from "@js-temporal/polyfill";
import { SafeResend as Resend } from "@/app/lib/safeResend";
import { getSupabase } from "@/app/lib/supabase";
import {
  syncConfirmedAppointment,
} from "@/app/lib/appointmentEmailScheduler";
import { syncRebookReminder } from "@/app/lib/rebookReminders";
import { recordAgreement, recordAppointmentPet, recordClientPhone } from "@/app/lib/clients";
import { ensureSmsReminderFor } from "@/app/lib/sms";
import { activeDeposit } from "@/app/lib/deposit";
import { cleanTravel } from "@/app/lib/mobileService";
import { cleanPetType } from "@/app/lib/petType";
import { withEntitlements } from "@/app/lib/plan";
import { cancelRequestUrl } from "@/app/lib/cancelLinks";
import { cleanLines } from "@/app/lib/shop";
import { releaseHold } from "@/app/lib/bookingHolds";
import { getSupabase as getDb } from "@/app/lib/supabase";
const supabase = getSupabase();
const resend = new Resend(process.env.RESEND_API_KEY!);

/* =====================
   Quota response type
===================== */

type EmailQuotaReservation = {
  allowed: boolean;
  duplicate: boolean;

  batchId?: string;

  status?:
    | "reserved"
    | "sent"
    | "partial"
    | "failed";

  used?: number;
  limit?: number;
  remaining?: number;
  required?: number;

  unitsReserved?: number;
  unitsSent?: number;

  periodStartedAt?: string;
  periodEndsAt?: string;
};

/* =====================
   HTML safety
===================== */

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function sanitizeEmailDisplayName(value: string) {
  return value
    .replace(/[\r\n]+/g, " ")
    .replace(/[<>"]/g, "")
    .trim()
    .slice(0, 100);
}

function buildCalendarDateTimeRange(
  date: string,
  time: string,
  durationMinutes = 60
) {
  const [year, month, day] =
    date.split("-").map(Number);

  const [hour, minute] =
    time.split(":").map(Number);

  const start = new Date(
    Date.UTC(
      year,
      month - 1,
      day,
      hour,
      minute,
      0
    )
  );

  const end = new Date(
    start.getTime() +
      durationMinutes * 60_000
  );

  const pad = (value: number) =>
    String(value).padStart(2, "0");

  const format = (value: Date) =>
    `${value.getUTCFullYear()}` +
    `${pad(value.getUTCMonth() + 1)}` +
    `${pad(value.getUTCDate())}` +
    `T` +
    `${pad(value.getUTCHours())}` +
    `${pad(value.getUTCMinutes())}` +
    `${pad(value.getUTCSeconds())}`;

  return {
    start: format(start),
    end: format(end),
  };
}

/* =====================
   Error message helper
===================== */

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  try {
    return JSON.stringify(error);
  } catch {
    return "Unknown error";
  }
}

// Preserve the existing calendar helper's metadata and replace only event times.
function applyUtcCalendarTimes(ics: string, start: string, end: string) {
  let startCount = 0;
  let endCount = 0;
  const result = ics
    .replace(
      /^DTSTART(?:;[^:\r\n]*)?:[^\r\n]*(?:\r?\n[ \t][^\r\n]*)*/gm,
      () => {
        startCount += 1;
        return `DTSTART:${start}`;
      }
    )
    .replace(
      /^DTEND(?:;[^:\r\n]*)?:[^\r\n]*(?:\r?\n[ \t][^\r\n]*)*/gm,
      () => {
        endCount += 1;
        return `DTEND:${end}`;
      }
    );
  if (startCount !== 1 || endCount !== 1) {
    throw new Error("Calendar helper must produce one DTSTART and one DTEND");
  }
  return result;
}

/* =====================
   Browser response helper
===================== */

function createMessageResponse({
  title,
  message,
  status = 200,
  detail,
  action,
}: {
  title: string;
  message: string;
  status?: number;
  detail?: string;
  action?: { label: string; href: string };
}) {
  return new Response(
    `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />

          <meta
            name="viewport"
            content="width=device-width, initial-scale=1"
          />

          <title>${escapeHtml(title)}</title>
        </head>

        <body
          style="
            margin:0;
            padding:40px 20px;
            background:#f5f5f5;
            font-family:Arial,sans-serif;
            color:#111827;
          "
        >
          <main
            style="
              max-width:560px;
              margin:0 auto;
              padding:30px;
              background:#ffffff;
              border-radius:16px;
              box-shadow:0 4px 16px rgba(0,0,0,0.08);
            "
          >
            <h1
              style="
                margin-top:0;
                font-size:24px;
              "
            >
              ${escapeHtml(title)}
            </h1>

            <p
              style="
                margin-bottom:0;
                line-height:1.7;
                color:#4b5563;
              "
            >
              ${escapeHtml(message)}
            </p>

            ${
              detail
                ? `
                  <p
                    style="
                      margin-top:18px;
                      padding:14px;
                      background:#f3f4f6;
                      border-radius:8px;
                      line-height:1.6;
                    "
                  >
                    ${escapeHtml(detail)}
                  </p>
                `
                : ""
            }

            ${
              action
                ? `
                  <p style="margin-top:22px;margin-bottom:0;">
                    <a
                      href="${escapeHtml(action.href)}"
                      style="display:inline-block;padding:11px 18px;background:#111827;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;"
                    >${escapeHtml(action.label)}</a>
                  </p>
                `
                : ""
            }
          </main>
        </body>
      </html>
    `,
    {
      status,

      headers: {
        "Content-Type":
          "text/html; charset=utf-8",

        "Cache-Control":
          "no-store",
      },
    }
  );
}

/* =====================
   Finalize quota batch
===================== */

async function finalizeEmailBatch({
  batchId,
  unitsSent,
  resendEmailIds,
  errorMessage,
}: {
  batchId: string;
  unitsSent: number;
  resendEmailIds: string[];
  errorMessage: string | null;
}) {
  const { error } = await supabase.rpc(
    "finalize_site_email_batch",
    {
      p_batch_id: batchId,
      p_units_sent: unitsSent,
      p_resend_email_ids: resendEmailIds,
      p_error_message: errorMessage,
    }
  );

  if (error) {
    console.error(
      "Failed to finalize confirmation email quota:",
      error
    );

    return false;
  }

  return true;
}

export async function GET(req: Request) {
  /*
   * These values are kept outside the main try block so that
   * unexpected errors after quota reservation can release any
   * unused quota.
   */
  let reservedBatchId: string | null = null;
  let quotaFinalized = false;

  let successfullySentUnits = 0;

  const resendEmailIds: string[] = [];

  try {
    const token =
      new URL(req.url).searchParams.get(
        "token"
      );

    if (!token) {
      return createMessageResponse({
        title: "Missing confirmation link",
        message:
          "This confirmation link is incomplete.",
        status: 400,
      });
    }

    /* =====================
       Verify token
    ===================== */

    let data;

    try {
      data = verifyToken(token);
    } catch {
      return createMessageResponse({
        title: "Invalid confirmation link",
        message:
          "This confirmation link is invalid or has expired.",
        status: 400,
      });
    }

    const {
      siteId,
      service,
      preferred_date,
      preferred_time,
      customer_email,
      customer_name,
      customer_message,
      eventUID,
    } = data;

    const cleanSiteId =
      String(siteId ?? "").trim();

    const cleanService =
      String(service ?? "")
        .trim()
        .slice(0, 600);

    const cleanDate =
      String(preferred_date ?? "").trim();

    const cleanTime =
      String(preferred_time ?? "").trim();

    const clientEmail =
      String(customer_email ?? "").trim();

    const cleanEventUID =
      String(eventUID ?? "").trim();

    if (
      !cleanSiteId ||
      !cleanService ||
      !cleanDate ||
      !cleanTime ||
      !clientEmail ||
      !cleanEventUID
    ) {
      return createMessageResponse({
        title: "Invalid confirmation link",
        message:
          "The appointment information in this link is incomplete.",
        status: 400,
      });
    }

    const clientEmailIsValid =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        clientEmail
      );

    if (!clientEmailIsValid) {
      return createMessageResponse({
        title: "Invalid client email",
        message:
          "The appointment contains an invalid client email address.",
        status: 400,
      });
    }

    /* =====================
       Fetch site config
    ===================== */

    const {
      data: site,
      error: siteError,
    } = await supabase
      .from("sites")
      .select("data")
      .eq("site_id", cleanSiteId)
      .single();

    if (siteError || !site) {
      console.error(
        "Confirmation site lookup error:",
        siteError
      );

      return createMessageResponse({
        title: "Business not found",
        message:
          "The business website associated with this appointment could not be found.",
        status: 404,
      });
    }

// Plan decides email branding (Pro: no "Booking by SimpleBookMe").
const customer: CustomerConfig = await withEntitlements(
  cleanSiteId,
  site.data as CustomerConfig
);

// Preserve the signed instant even if the business timezone has since changed.
const businessTimeZone = customer.timeZone?.trim() ?? "";
let appointmentDate = cleanDate;
let appointmentTime = cleanTime;
let normalizedAppointmentAt = String(data.appointment_at ?? "").trim();
let calendarInstant: Temporal.Instant | null = null;
let timeZoneLabel = "";

if (businessTimeZone) {
  try {
    if (normalizedAppointmentAt) {
      calendarInstant = Temporal.Instant.from(normalizedAppointmentAt);
    } else {
      // Support older signed links that lack an absolute appointment time.
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate) ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(cleanTime)
      ) {
        throw new Error("Invalid local appointment date/time");
      }
      calendarInstant = Temporal.PlainDateTime.from(
        `${cleanDate}T${cleanTime}:00`
      ).toZonedDateTime(businessTimeZone, {
        disambiguation: "reject",
      }).toInstant();
    }

    const local = calendarInstant.toZonedDateTimeISO(businessTimeZone);
    appointmentDate = local.toPlainDate().toString();
    appointmentTime = local.toPlainTime().toString({ smallestUnit: "minute" });
    normalizedAppointmentAt = new Date(
      calendarInstant.epochMilliseconds
    ).toISOString();
    timeZoneLabel = `${businessTimeZone}, UTC${local.offset}`;
  } catch (error) {
    console.error("Invalid confirmation appointment timezone/time:", error);
    return createMessageResponse({
      title: "Appointment time needs checking",
      message:
        "The appointment time or business time zone could not be resolved. Please check the business time zone and request a new confirmation link.",
      status: 400,
    });
  }
}
// Sites without a timezone retain the existing floating calendar behavior.

/* =====================
   Double-booking check
   Another confirmed appointment overlapping this one (its service
   duration, default 1 hour) stops the confirmation unless the owner
   chooses "Confirm anyway" (e.g. two staff members).
===================== */

const durationMinutes = getServiceDuration(customer, cleanService);
// Mobile service: where to go, estimated distance / drive / fee (from the booking).
const travel = cleanTravel(data.travel);
const requestedStartMs = new Date(normalizedAppointmentAt).getTime();
const confirmAnyway = new URL(req.url).searchParams.get("force") === "1";
// Team (app/lib/staff.ts): the groomer picked at booking. A groomer no
// longer on the team hands the visit to the owner.
const groomers = await loadGroomers(cleanSiteId, customer);
const team = hasTeam(groomers);
const groomer = team
  ? groomers.find((g) => g.id === String(data.staff_id ?? "")) ?? groomers.find((g) => g.id === OWNER_STAFF_ID)!
  : null;

if (!Number.isNaN(requestedStartMs) && !confirmAnyway) {
  const conflict = await findConflict(
    cleanSiteId,
    customer,
    requestedStartMs,
    durationMinutes,
    cleanEventUID,
    travel?.driveMinutes ?? 0,
    groomer ? { groomers, staffId: groomer.id } : undefined
  );

  if (conflict) {
    const forceUrl = new URL(req.url);
    forceUrl.searchParams.set("force", "1");

    return createMessageResponse({
      title: "This time is already booked",
      message: `${groomer ? `${groomer.name} already has` : "You already confirmed"} another appointment${
        conflict.service ? ` (${conflict.service})` : ""
      } that overlaps ${appointmentDate} at ${appointmentTime}. This request has not been confirmed.`,
      detail:
        "Reply to the client to suggest another time, or confirm anyway if you can take both.",
      action: { label: "Confirm anyway", href: forceUrl.toString() },
      status: 409,
    });
  }
}

/* Owner-only link in the confirmation email: frees the time again. */
const cancelUrl =
  `${process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com"}/api/booking/cancel?token=` +
  encodeURIComponent(
    signToken({
      action: "cancel",
      siteId: cleanSiteId,
      eventUID: cleanEventUID,
      service: cleanService,
      date: appointmentDate,
      time: appointmentTime,
      customer_email: clientEmail,
      customer_name: String(customer_name ?? "").trim().slice(0, 100),
    })
  );

const senderName =
  sanitizeEmailDisplayName(
    customer.businessName || "Booking"
  ) || "Booking";

const providerEmail =
  customer.email?.bookingNotifications?.trim();

    if (!providerEmail) {
      return createMessageResponse({
        title: "Business email unavailable",
        message:
          "The business has not configured an appointment notification email.",
        status: 400,
      });
    }

    const providerEmailIsValid =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        providerEmail
      );

    if (!providerEmailIsValid) {
      return createMessageResponse({
        title: "Invalid business email",
        message:
          "The business appointment email is invalid.",
        status: 400,
      });
    }

    /* =====================
       Clean and escape values
    ===================== */

    const cleanCustomerName =
      String(customer_name ?? "")
        .trim()
        .slice(0, 100);

    const cleanCustomerMessage =
      String(customer_message ?? "")
        .trim()
        .slice(0, 1000);

    const safeBusinessName = escapeHtml(
      customer.businessName ||
        "the business"
    );

    const safeCustomerEmail =
      escapeHtml(clientEmail);

    const safeCustomerName =
      escapeHtml(cleanCustomerName);

    const safeCustomerMessage =
      escapeHtml(
        cleanCustomerMessage
      ).replace(/\r?\n/g, "<br />");

    const safeService =
      escapeHtml(cleanService);

    const safeDate =
      escapeHtml(appointmentDate);

    const safeTime =
      escapeHtml(appointmentTime);

    const safeTimeZone = escapeHtml(timeZoneLabel);
	  
	  /* =====================
   Business contact info
===================== */

const businessContactEmail =
  customer.contact?.email?.trim() ||
  customer.email?.replyTo?.trim() ||
  providerEmail;

const businessContactPhone =
  customer.contact?.phone?.trim() || "";

const safeBusinessContactEmail =
  escapeHtml(businessContactEmail);

const safeBusinessContactPhone =
  escapeHtml(businessContactPhone);

    /* =====================
       Calendar
    ===================== */

    // The service's duration as set by the business (default 1 hour).
    const APPOINTMENT_DURATION_MINUTES =
      durationMinutes;

    const formatUtcCalendarTime = (milliseconds: number) =>
      new Date(milliseconds).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

    const { start: calendarStart, end: calendarEnd } = calendarInstant
      ? {
          start: formatUtcCalendarTime(calendarInstant.epochMilliseconds),
          end: formatUtcCalendarTime(
            calendarInstant.epochMilliseconds + APPOINTMENT_DURATION_MINUTES * 60_000
          ),
        }
      : buildCalendarDateTimeRange(
          cleanDate,
          cleanTime,
          APPOINTMENT_DURATION_MINUTES
        );

    /*
     * Calendar title:
     *
     * Haircut — John Smith
     *
     * or simply Haircut if
     * no client name was provided.
     */
    const calendarTitle =
      cleanCustomerName
        ? `${cleanService} — ${cleanCustomerName}`
        : cleanService;

    /*
     * Information stored inside
     * the calendar event.
     */
    const calendarDescription = [
      `Service: ${cleanService}`,

      cleanCustomerName
        ? `Client: ${cleanCustomerName}`
        : null,

      `Client email: ${clientEmail}`,

      cleanCustomerMessage
        ? `Client message: ${cleanCustomerMessage}`
        : null,

      travel ? `Mobile visit at: ${travel.location}` : null,

      customer.businessName
        ? `Business: ${customer.businessName}`
        : null,

      timeZoneLabel ? `Business time zone: ${timeZoneLabel}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    /*
     * ICS attachment.
     *
     * Works with Apple Calendar,
     * Outlook and most calendar apps.
     */
    const originalIcs = createICS({
      uid:
        cleanEventUID,

      title:
        calendarTitle,

      description:
        calendarDescription,

      date:
        cleanDate,

      time:
        cleanTime,

      durationMinutes:
        APPOINTMENT_DURATION_MINUTES,

      location: travel?.location,
    });

    const ics = calendarInstant
      ? applyUtcCalendarTimes(originalIcs, calendarStart, calendarEnd)
      : originalIcs;

    const attachment = {
      filename:
        `appointment-${appointmentDate}-${appointmentTime.replace(
          ":",
          "-"
        )}.ics`,

      content:
        Buffer.from(ics).toString(
          "base64"
        ),
    };

    /*
     * Google Calendar direct-add link.
     */

    const googleCalendarUrl =
      "https://calendar.google.com/calendar/render" +
      "?action=TEMPLATE" +
      `&text=${encodeURIComponent(
        calendarTitle
      )}` +
      `&dates=${calendarStart}/${calendarEnd}` +
      `&details=${encodeURIComponent(
        calendarDescription
      )}` +
      (calendarInstant ? `&ctz=${encodeURIComponent(businessTimeZone)}` : "") +
      (travel ? `&location=${encodeURIComponent(travel.location)}` : "");

    const safeGoogleCalendarUrl =
      escapeHtml(
        googleCalendarUrl
      );

/*
 * OLD CLIENT RESCHEDULE LINK
 *
 * Disabled because long tokenized links in confirmation
 * emails may increase the chance of spam filtering.
 */

/*
const baseUrl =
  process.env.NEXT_PUBLIC_BASE_URL ??
  "https://simplebookme.com";

const rescheduleUrl =
  `${baseUrl}/api/booking/reschedule?token=${encodeURIComponent(
    token
  )}&actor=client`;
*/

    /*
     * Confirmation sends:
     *
     * 1 email to the client
     * 1 email to the provider
     *
     * Total: 2 quota units
     */
    const requiredEmailUnits = 2;

    /*
     * Including the appointment date and time allows a newly
     * accepted reschedule proposal to create a new confirmation
     * batch while repeated clicks for the same date and time
     * remain idempotent.
     */
    const confirmationKey = [
      "booking-confirmation",
      cleanEventUID,
      cleanDate,
      cleanTime,
    ].join("/");

    /* =====================
       Reserve email quota
    ===================== */

    const {
      data: quotaData,
      error: quotaError,
    } = await supabase.rpc(
      "reserve_site_email_batch",
      {
        p_site_id: cleanSiteId,

        p_units:
          requiredEmailUnits,

        p_email_type:
          "booking_confirmation",

        p_idempotency_key:
          confirmationKey.slice(0, 256),
      }
    );

    if (quotaError) {
      console.error(
        "Confirmation quota error:",
        quotaError
      );

      return createMessageResponse({
        title:
          "Confirmation email unavailable",

        message:
          "The appointment emails could not be processed right now. Please contact the client directly to confirm the appointment.",

        status: 503,

        detail:
          `Client email: ${clientEmail}`,
      });
    }

    const quota =
      quotaData as EmailQuotaReservation;

    /* =====================
       Duplicate confirmation
    ===================== */

    if (quota.duplicate) {
      if (quota.status === "sent") {
        return createMessageResponse({
          title:
            "Appointment already confirmed",

          message:
            "The confirmation emails for this appointment were already sent.",

          status: 200,
        });
      }

      if (quota.status === "partial") {
        return createMessageResponse({
          title:
            "Appointment already confirmed",

          message:
            "The client confirmation was already sent, but the business copy could not be delivered.",

          status: 200,

          detail:
            `Client email: ${clientEmail}`,
        });
      }

      return createMessageResponse({
        title:
          "Confirmation is processing",

        message:
          "This appointment confirmation is already being processed. Please wait before trying again.",

        status: 409,
      });
    }

    /* =====================
       Monthly limit reached
    ===================== */

    if (!quota.allowed) {
      console.warn(
        "Confirmation email quota reached:",
        {
          siteId: cleanSiteId,
          used: quota.used,
          limit: quota.limit,
          remaining:
            quota.remaining,
          required:
            quota.required,
          periodEndsAt:
            quota.periodEndsAt,
        }
      );

      return createMessageResponse({
        title:
          "Monthly email limit reached",

        message:
          "The appointment confirmation emails were not sent. Please contact the client directly to confirm the appointment.",

        status: 409,

        detail:
          `Client email: ${clientEmail}`,
      });
    }

    if (!quota.batchId) {
      console.error(
        "Confirmation quota reservation has no batch ID:",
        quota
      );

      return createMessageResponse({
        title:
          "Confirmation could not be processed",

        message:
          "The appointment confirmation could not be completed. Please contact the client directly.",

        status: 500,

        detail:
          `Client email: ${clientEmail}`,
      });
    }

    reservedBatchId =
      quota.batchId;

    /* =====================
       Email → client
    ===================== */

    const appointmentInfo = {
      customer,
      service: cleanService,
      date: appointmentDate,
      time: appointmentTime,
      timeZoneLabel: timeZoneLabel || businessTimeZone,
      durationMinutes,
      clientName: cleanCustomerName,
      clientEmail,
      petName: String(data.pet_name ?? "").trim().slice(0, 50),
      petType: cleanPetType(data.pet_type),
      clientPhone: typeof data.customer_phone === "string" ? data.customer_phone : null,
      message: cleanCustomerMessage,
      deposit: activeDeposit(customer),
      travel,
      groomer: groomer?.name ?? null,
      // Shop items the client added (the groomer brings them).
      shopItems: cleanLines(data.shop_items),
    };

    // Pet grooming: the shared pet profile, for the client and the groomer.
    const petSite = customer.templateId === "pet";

    const clientConfirmation = confirmationToClientEmail({
      ...appointmentInfo,
      cancelRequestUrl: cancelRequestUrl(cleanSiteId, cleanEventUID),
      petProfileUrl: petSite ? petProfileUrl({ siteId: cleanSiteId, eventUID: cleanEventUID, groomer: false }) : null,
    });

    const businessConfirmation = confirmationToBusinessEmail({
      ...appointmentInfo,
      googleCalendarUrl,
      cancelUrl,
      petProfileUrl: petSite ? petProfileUrl({ siteId: cleanSiteId, eventUID: cleanEventUID, groomer: true }) : null,
    });

    // Both confirmation emails at the same time (each is a call to Resend).
    const [clientResult, providerResult] = await Promise.all([
      resend.emails.send(
        {
          from: `${senderName} <booking@simplebookme.com>`,
          to: clientEmail,
          replyTo: customer.email?.replyTo?.trim() || providerEmail,
          subject: clientConfirmation.subject,
          html: clientConfirmation.html,
          text: clientConfirmation.text,
          tags: [{ name: "category", value: "booking_confirmation" }],
        },
        {
          idempotencyKey: ["booking-confirmation-client", cleanEventUID, cleanDate, cleanTime].join("/").slice(0, 256),
        }
      ),
      // The owner's copy, unless they switched "Email me copies" off (app/lib/messaging.ts).
      !ownerEmailsOn(customer)
        ? Promise.resolve({ data: { id: "skipped-owner-copy" }, error: null })
        : resend.emails.send(
        {
          from: `${senderName} <booking@simplebookme.com>`,
          to: providerEmail,
          replyTo: clientEmail,
          subject: businessConfirmation.subject,
          html: businessConfirmation.html,
          text: businessConfirmation.text,
          attachments: [attachment],
          tags: [{ name: "category", value: "booking_confirmation_business" }],
        },
        {
          idempotencyKey: ["booking-confirmation-provider", cleanEventUID, cleanDate, cleanTime].join("/").slice(0, 256),
        }
      ),
    ]);

    const clientSent = !clientResult.error && Boolean(clientResult.data?.id);
    const providerSent = !providerResult.error && Boolean(providerResult.data?.id);
    // Skipped ones (phone-only client, owner copies off) aren't counted as sent.
    if (clientSent && !clientResult.data!.id.startsWith("skipped-")) resendEmailIds.push(clientResult.data!.id);
    if (providerSent && !providerResult.data!.id.startsWith("skipped-")) resendEmailIds.push(providerResult.data!.id);
    successfullySentUnits = resendEmailIds.length;

    // Email caps: count them (soft cap, admin alert at 80% / 100%), after answering.
    if (successfullySentUnits) {
      const units = successfullySentUnits;
      after(() => trackEmailUsage(cleanSiteId, units));
    }

    if (!clientSent) {
      const clientErrorMessage = clientResult.error?.message ?? "Resend did not return a client confirmation email ID.";
      console.error("Confirmed client email error:", clientResult.error ?? clientErrorMessage);

      quotaFinalized = await finalizeEmailBatch({
        batchId: reservedBatchId,
        unitsSent: successfullySentUnits,
        resendEmailIds,
        errorMessage: clientErrorMessage,
      });

      return createMessageResponse({
        title: "Client confirmation could not be sent",
        message: "The appointment email could not be sent to the client. Please contact the client directly.",
        status: 500,
        detail: `Client email: ${clientEmail}`,
      });
    }

    const providerErrorMessage = providerSent
      ? null
      : providerResult.error?.message ?? "Resend did not return a provider confirmation email ID.";
    if (!providerSent) console.error("Confirmed provider email error:", providerResult.error ?? providerErrorMessage);

    quotaFinalized = await finalizeEmailBatch({
      batchId: reservedBatchId,
      unitsSent: successfullySentUnits,
      resendEmailIds,
      errorMessage: providerErrorMessage,
    });

    /* =====================================================
       SAVE THE APPOINTMENT (before answering: its time is blocked from now on)
    ===================================================== */

    let scheduleEmails: (() => Promise<void>) | undefined;
    try {
      scheduleEmails = await syncConfirmedAppointment(
        {
          eventUID: String(data.eventUID),
          siteId: String(data.siteId),
          customerEmail: String(data.customer_email).trim(),
          customerName: String(data.customer_name || "").trim().slice(0, 100),
          service: String(data.service).trim(),
          appointmentDate,
          appointmentTime,
          appointmentAt: normalizedAppointmentAt,
          // Review request goes out 1 hour after this service ends.
          durationMinutes,
          // Mobile service: drive-time buffer + "time to leave" email.
          travel,
        },
        { defer: true }
      );
    } catch (automationError) {
      /*
       * Do NOT undo a valid appointment confirmation
       * just because saving / automation had a problem.
       */
      console.error("Appointment automation setup failed:", automationError);
    }

    // The groomer (teams) and shop items on the appointment, then the request's hold is no longer needed.
    const shopItems = cleanLines(data.shop_items);
    await Promise.all([
      team
        ? getDb()
            .from("booking_appointments")
            .update({ staff_id: staffColumn(groomer?.id) })
            .eq("event_uid", String(data.eventUID))
            .eq("site_id", String(data.siteId))
            .then(({ error }) => {
              if (error) console.error("Saving the groomer failed:", error.message);
            })
        : null,
      shopItems.length
        ? getDb()
            .from("booking_appointments")
            .update({ shop_items: shopItems })
            .eq("event_uid", String(data.eventUID))
            .eq("site_id", String(data.siteId))
            .then(({ error }) => {
              if (error) console.error("Saving shop items failed:", error.message);
            })
        : null,
      releaseHold(String(data.eventUID)).catch(() => {}),
    ]);

    /* =====================================================
       AFTER ANSWERING: reminder / review / invoice emails, rebook reminder,
       client and pet profile, text reminder. None of it can undo the
       confirmation, and the groomer doesn't wait for it.
    ===================================================== */

    after(async () => {
      if (scheduleEmails) {
        await scheduleEmails().catch((e) => console.error("Appointment email scheduling failed:", e));
      }

      await syncRebookReminder({
        eventUID: String(data.eventUID),
        siteId: String(data.siteId),
        customerEmail: String(data.customer_email).trim(),
        customerName: String(data.customer_name || "").trim().slice(0, 100),
        petName: String(data.pet_name || "").trim().slice(0, 50),
        service: String(data.service).trim(),
        appointmentAt: normalizedAppointmentAt,
      }).catch((rebookError) => console.error("Rebook reminder setup failed:", rebookError));

      /* Client profile: pet name on the visit, pet added to the client (best-effort). */
      try {
        await recordAppointmentPet({
          siteId: String(data.siteId),
          eventUID: String(data.eventUID),
          clientEmail: String(data.customer_email).trim(),
          petName: String(data.pet_name || ""),
          petType: cleanPetType(data.pet_type),
        });
        // Shared pet profile: the booking answers go onto it, and a first-time
        // pet's owner is asked to fill in the rest (vaccines, vet, health...).
        try {
          const intake = cleanAnswers(data.pet_intake);
          await applyIntakeToPet(String(data.siteId), String(data.customer_email).trim(), String(data.pet_name || ""), intake);
          if (data.first_visit === true && customer.templateId === "pet") {
            await sendPetProfileRequest({
              siteId: String(data.siteId),
              customer,
              eventUID: String(data.eventUID),
              clientEmail: String(data.customer_email).trim(),
              clientName: String(data.customer_name || "").trim() || undefined,
              petName: String(data.pet_name || ""),
              prefilled: Boolean(intake),
            });
          }
        } catch (profileError) {
          console.error("Pet profile setup failed:", profileError);
        }
        await recordAgreement({
          siteId: String(data.siteId),
          eventUID: String(data.eventUID),
          agreement: data.agreement,
        });
        await recordClientPhone({
          siteId: String(data.siteId),
          eventUID: String(data.eventUID),
          clientEmail: String(data.customer_email).trim(),
          clientName: String(data.customer_name || ""),
          phone: data.customer_phone,
          smsConsent: data.sms_consent === true,
        });
      } catch (clientError) {
        console.error("Client profile update failed:", clientError);
      }

      // Automatic text reminder (Pro, when switched on): schedule, or move it
      // after a reschedule.
      await ensureSmsReminderFor(String(data.siteId), String(data.eventUID)).catch((smsError) =>
        console.error("Text reminder scheduling failed:", smsError)
      );

      // Texts (app/lib/messaging.ts): the confirmation and the after-visit review
      // link, to text-only clients or clients who ticked "text me".
      const phone = cleanPhone(data.customer_phone);
      if (phone && (isPhoneEmail(clientEmail) || data.sms_consent === true)) {
        const startMs = Date.parse(normalizedAppointmentAt);
        if (textOn(customer, "confirmation")) {
          const r = await sendSiteText({
            siteId: cleanSiteId,
            to: phone,
            body: confirmedText(customer, startMs, String(data.pet_name || "") || null, cleanService),
            kind: "confirmation",
            eventUID: cleanEventUID,
          });
          if (!r.ok) console.warn("Confirmation text not sent:", r.reason);
        }
        await scheduleReviewText({
          siteId: cleanSiteId,
          customer,
          eventUID: cleanEventUID,
          phone,
          endMs: startMs + durationMinutes * 60_000,
        }).catch((e) => console.error("Review text failed:", e));
      }
    });

    if (!providerSent) {
      return createMessageResponse({
        title: "Appointment confirmed",
        message: "The confirmation email was sent to the client, but the business copy could not be delivered.",
        status: 200,
        detail: `Client email: ${clientEmail}`,
      });
    }

    return createMessageResponse({
      title: "Appointment confirmed",
      message: isPhoneEmail(clientEmail)
        ? "The client books by text: they get the confirmation by text (when texts are on). You may close this tab."
        : "The client and business confirmation emails were sent successfully. You may close this tab.",
      status: 200,
    });
  } catch (err) {
    const errorMessage =
      getErrorMessage(err);

    console.error(
      "Confirm booking error:",
      err
    );

    /*
     * Return any units that were reserved but not successfully
     * accepted by Resend.
     */
    if (
      reservedBatchId &&
      !quotaFinalized
    ) {
      await finalizeEmailBatch({
        batchId:
          reservedBatchId,

        unitsSent:
          successfullySentUnits,

        resendEmailIds,

        errorMessage,
      });
    }

    return createMessageResponse({
      title:
        "Confirmation could not be completed",

      message:
        "An unexpected error occurred while confirming the appointment. Please contact the client directly.",

      status: 500,
    });
  }
}
