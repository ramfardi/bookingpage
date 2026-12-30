import { after } from "next/server";
import { deliverableEmail, phoneEmail } from "@/app/lib/clientIdentity";
import { onlineBooking, ownerAlerts, ownerCell, textOnly } from "@/app/lib/messaging";
import { sendSiteText } from "@/app/lib/sms";
import { ownerAlertText } from "@/app/lib/clientTexts";
import { shortLink } from "@/app/lib/shortLinks";
import { clientEmailForPhone } from "@/app/lib/clients";
import { isCanadianMobile } from "@/app/lib/canada";
export const runtime = "nodejs";

import { petProfileUrl } from "@/app/lib/petProfileLinks";
import { blockedServices, cleanAnswers, intakeSummary, rulesActive } from "@/app/lib/serviceRules";
import { trackEmailUsage } from "@/app/lib/emailUsage";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { SafeResend as Resend } from "@/app/lib/safeResend";
import { signToken } from "@/app/lib/bookingTokens";
import { hasTeam, staffColumn, type Groomer } from "@/app/lib/staff";
import { loadGroomers } from "@/app/lib/staffServer";
import { getServiceDuration } from "@/app/lib/bookingSlots";
import { bookingRequestEmail } from "@/app/lib/email/appointmentEmails";
import { clientHistoryFor, petCareFor } from "@/app/lib/clients";
import { parseSelection, shopLines } from "@/app/lib/shop";
import { HOLD_HOURS, holdSlot, releaseHold } from "@/app/lib/bookingHolds";
import { activeDeposit } from "@/app/lib/deposit";
import { daysText, isMobileService, type BookingTravel } from "@/app/lib/mobileService";
import { weekdayOf } from "@/app/lib/bookingSlots";
import { lookupTravel } from "@/app/lib/mobileTravel";
import { cleanPetType } from "@/app/lib/petType";
import { cleanPhone } from "@/app/lib/phone";
import { activeAgreement } from "@/app/lib/agreement";
import { getEntitlements } from "@/app/lib/plan";
import { toPublicEntitlements } from "@/app/lib/petPlans";
import {
  checkAgainstSchedule,
  findConflict,
  groomersFor,
  pickGroomer,
} from "@/app/lib/bookingConflicts";
import crypto from "crypto";
import { getSupabase } from "@/app/lib/supabase";
import { Temporal } from "@js-temporal/polyfill";

const supabase = getSupabase();
const resend = new Resend(process.env.RESEND_API_KEY);

/* =====================
   Quota result type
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
   Simple rate limiter
===================== */

const rateLimit = new Map<
  string,
  {
    count: number;
    ts: number;
  }
>();

function isRateLimited(
  ip: string,
  limit = 3,
  windowMs = 10 * 60 * 1000
) {
  const now = Date.now();
  const record = rateLimit.get(ip);

  if (!record) {
    rateLimit.set(ip, {
      count: 1,
      ts: now,
    });

    return false;
  }

  if (now - record.ts > windowMs) {
    rateLimit.set(ip, {
      count: 1,
      ts: now,
    });

    return false;
  }

  record.count += 1;

  return record.count > limit;
}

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

/* =====================
   Finalize quota batch

   Any reserved units that were not successfully sent
   are returned to the site's available quota.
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
      "Failed to finalize booking email quota:",
      error
    );

    return false;
  }

  return true;
}

export async function POST(req: Request) {
  /*
   * These variables remain available to the catch block.
   * If an unexpected error happens after quota reservation,
   * the unused quota can still be returned.
   */
  let reservedBatchId: string | null = null;
  let quotaFinalized = false;

  let successfullySentUnits = 0;
  const resendEmailIds: string[] = [];

  try {
    const body = await req.json();

const {
  customerKey,
  service,
  preferred_date,
  preferred_time,
  appointment_at,
  customer_email,
  customer_name,
  customer_message,
  pet_name,
  pet_type,
  customer_phone,
  sms_consent,
  agreement,
  agreement_version,
  client_location,
  visit_mode,
  company,
  shop_items,
  pet_intake,
  first_visit,
  staff_id, // team: a groomer's id, or "any" / missing (app/lib/staff.ts)
} = body;

    /* =====================
       Honeypot
    ===================== */

    if (company) {
      return Response.json({
        success: true,
      });
    }

    /* =====================
       Rate limit
    ===================== */

    const ip =
      req.headers
        .get("x-forwarded-for")
        ?.split(",")[0]
        ?.trim() ?? "unknown";

    if (isRateLimited(ip)) {
      return Response.json(
        {
          error: "Too many requests",
        },
        {
          status: 429,
        }
      );
    }

    /* =====================
       Clean input
    ===================== */

    const cleanCustomerKey = String(
      customerKey ?? ""
    ).trim();

    // Text-only sites (app/lib/messaging.ts): no email, the phone stands in
    // for it once the site is loaded (app/lib/clientIdentity.ts).
    let clientEmail = String(
      customer_email ?? ""
    ).trim().toLowerCase();

    const cleanService = String(service ?? "")
      .trim()
      .slice(0, 600);

    const cleanDate = String(
      preferred_date ?? ""
    ).trim();

    const cleanTime = String(
      preferred_time ?? ""
    ).trim();
	

    const cleanCustomerName = String(
      customer_name ?? ""
    )
      .trim()
      .slice(0, 100);

    const rawCustomerMessage = String(
      customer_message ?? ""
    )
      .trim()
      .slice(0, 1000);

    /*
     * Pet grooming sites ask for the pet's name. It goes in the
     * signed token (for the rebook reminder) and at the top of the
     * message, so the groomer sees it in every booking email.
     */
    // Optional mobile number, for text updates from the groomer.
    const cleanCustomerPhone = cleanPhone(customer_phone);

    const cleanPetName = String(pet_name ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 50);

    // Dog / cat / other (pet sites): map icon + pet profile.
    const cleanPetTypeValue = cleanPetType(pet_type);

    let cleanCustomerMessage = cleanPetName
      ? [`Pet: ${cleanPetName}`, rawCustomerMessage]
          .filter(Boolean)
          .join("\n")
      : rawCustomerMessage;

    if (
      !cleanCustomerKey ||
      !cleanService ||
      !cleanDate ||
      !cleanTime ||
      (!clientEmail && !cleanCustomerPhone)
    ) {
      return Response.json(
        {
          error: "Invalid booking request",
        },
        {
          status: 400,
        }
      );
    }

    // Empty is fine here: text-only sites use the phone (checked once the site is loaded).
    const emailIsValid =
      !clientEmail ||
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        clientEmail
      );

    if (!emailIsValid) {
      return Response.json(
        {
          error: "Invalid email address",
        },
        {
          status: 400,
        }
      );
    }

    /* =====================
       Load site
    ===================== */

    const {
      data: site,
      error: siteError,
    } = await supabase
      .from("sites")
      .select("data")
      .eq("site_id", cleanCustomerKey)
      .single();

    if (siteError || !site) {
      console.error(
        "Booking site lookup error:",
        siteError
      );

      return Response.json(
        {
          error: "Site not found",
        },
        {
          status: 404,
        }
      );
    }

    /*
     * Pet grooming plans: after the free trial without a plan, online
     * booking is paused (the site stays up). The plan also decides
     * mobile features and email branding (app/lib/plan.ts).
     */
    const entitlements = await getEntitlements(
      cleanCustomerKey,
      site.data as CustomerConfig
    );

    if (!entitlements.bookingOpen) {
      const paused = site.data as CustomerConfig;
      return Response.json(
        {
          error:
            "Online booking is paused. Please contact the business directly.",
          code: "BOOKING_PAUSED",
          contact: {
            businessName: paused.businessName ?? null,
            phone: paused.contact?.phone?.trim() || null,
            email: paused.contact?.email?.trim() || null,
          },
        },
        { status: 403 }
      );
    }

    const customer: CustomerConfig = {
      ...(site.data as CustomerConfig),
      entitlements: toPublicEntitlements(entitlements),
    };

    // The owner books appointments themselves: no online booking (app/lib/messaging.ts).
    if (!onlineBooking(customer)) {
      return Response.json(
        {
          error: "Online booking is off. Please call or text to book.",
          code: "BOOKING_PAUSED",
          contact: {
            businessName: customer.businessName ?? null,
            phone: customer.contact?.phone?.trim() || null,
            email: customer.contact?.email?.trim() || null,
          },
        },
        { status: 403 }
      );
    }

    // Who the client is: their email, or for text-only sites their mobile number
    // (same number = same client and pet profiles).
    if (textOnly(customer) && !deliverableEmail(clientEmail)) {
      if (!cleanCustomerPhone || !isCanadianMobile(cleanCustomerPhone)) {
        return Response.json({ error: "Please enter your mobile number so we can text you about your booking." }, { status: 400 });
      }
      clientEmail = (await clientEmailForPhone(cleanCustomerKey, cleanCustomerPhone)) ?? phoneEmail(cleanCustomerPhone)!;
    } else if (!deliverableEmail(clientEmail)) {
      return Response.json({ error: "Invalid email address" }, { status: 400 });
    }

    /*
     * Service rules (pet grooming): a new pet's answers. A service the
     * owner doesn't allow for this pet can't be booked online; otherwise
     * the answers go at the top of the message for the groomer.
     */
    const intake = rulesActive(customer) ? cleanAnswers(pet_intake) : null;
    if (intake) {
      if (blockedServices(customer, cleanService, intake).length) {
        return Response.json(
          {
            error: "Based on the information you gave, this service isn't available to book online. Please contact the groomer directly.",
            code: "SERVICE_NOT_AVAILABLE",
            contact: {
              businessName: customer.businessName ?? null,
              phone: customer.contact?.phone?.trim() || null,
              email: customer.contact?.email?.trim() || null,
            },
          },
          { status: 403 }
        );
      }
      const summary = intakeSummary(customer.serviceRules, intake);
      if (summary) cleanCustomerMessage = [summary, cleanCustomerMessage].filter(Boolean).join("\n\n");
    }

    // Shop items to bring (only real products, at the shop's prices).
    const shopItemLines = shopLines(customer, parseSelection(typeof shop_items === "string" ? shop_items : ""));

    const businessTimeZone = customer.timeZone?.trim() ?? "";
    let normalizedAppointmentAt: string;

    if (businessTimeZone) {
      try {
        new Intl.DateTimeFormat("en-US", {
          timeZone: businessTimeZone,
        }).format();
      } catch {
        return Response.json(
          {
            error:
              "The business time zone is invalid. Please contact the business.",
          },
          { status: 400 }
        );
      }

      try {
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate) ||
          !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(cleanTime)
        ) {
          throw new Error("Invalid local date/time format");
        }

        const localDateTime = Temporal.PlainDateTime.from(
          `${cleanDate}T${cleanTime}:00`
        );
        const zonedDateTime = localDateTime.toZonedDateTime(
          businessTimeZone,
          { disambiguation: "reject" }
        );

        normalizedAppointmentAt = new Date(
          zonedDateTime.epochMilliseconds
        ).toISOString();
      } catch {
        return Response.json(
          {
            error:
              "This appointment date or time is invalid or falls within a clock change. Please choose another time.",
          },
          { status: 400 }
        );
      }
    } else {
      // Temporary compatibility for businesses without a saved timezone.
      const cleanAppointmentAt = String(appointment_at ?? "").trim();

      if (!/(?:Z|[+-]\d{2}:\d{2})$/i.test(cleanAppointmentAt)) {
        return Response.json(
          { error: "Invalid appointment date/time" },
          { status: 400 }
        );
      }

      const parsedAppointmentAt = new Date(cleanAppointmentAt);

      if (Number.isNaN(parsedAppointmentAt.getTime())) {
        return Response.json(
          { error: "Invalid appointment date/time" },
          { status: 400 }
        );
      }

      normalizedAppointmentAt = parsedAppointmentAt.toISOString();
    }

    /* =====================
       Open hours + double-booking
    ===================== */

    const durationMinutes = getServiceDuration(customer, cleanService);
    const requestedStart = new Date(normalizedAppointmentAt).getTime();

    if (requestedStart <= Date.now()) {
      return Response.json(
        { error: "Please choose a time in the future." },
        { status: 400 }
      );
    }

    /*
     * Grooming policy: if the groomer has one, the client must agree to the
     * current version (the form sends the version it showed).
     */
    const policy = activeAgreement(customer);
    const agreedPolicy =
      policy && (agreement === "on" || agreement === true) && String(agreement_version ?? "") === policy.version
        ? { at: new Date().toISOString(), version: policy.version }
        : null;

    if (policy && !agreedPolicy) {
      return Response.json(
        {
          error: `Please read and agree to the ${policy.title.toLowerCase()} to book.`,
          code: "AGREEMENT_REQUIRED",
        },
        { status: 400 }
      );
    }

    /*
     * Mobile service: the client's location is required. We estimate
     * distance, drive time and travel fee from the owner's base, and the
     * drive time is blocked before the appointment.
     */
    let travel: BookingTravel | null = null;

    // Home visit or salon: the service decides, or the client when it can be either.
    if (isMobileService(customer, cleanService, visit_mode === "salon" ? "salon" : "mobile")) {
      const lookup = await lookupTravel(cleanCustomerKey, customer, String(client_location ?? ""));

      if (lookup.status === "not_found") {
        return Response.json(
          {
            error:
              "We couldn't find that location. Please add your street, city or postal code so the business knows where to come.",
            code: "LOCATION_NOT_FOUND",
          },
          { status: 400 }
        );
      }

      if (lookup.status === "ok" && lookup.estimate.outOfRange) {
        return Response.json(
          {
            error: `Sorry, that's outside ${customer.businessName || "the business"}'s service area (up to ${customer.mobile?.maxDistance} ${lookup.estimate.unit}). Please contact the business directly.`,
            code: "OUT_OF_RANGE",
          },
          { status: 400 }
        );
      }

      // Zone days: a client in a zone can only book the days the groomer is there.
      if (lookup.status === "ok" && lookup.zone) {
        const day = weekdayOf(cleanDate);
        if (!day || !lookup.zone.days.includes(day)) {
          return Response.json(
            {
              error: `${customer.businessName || "The groomer"} is in your area (${lookup.zone.names.join(", ")}) on ${daysText(lookup.zone.days)}. Please choose one of those days.`,
              code: "NOT_ZONE_DAY",
            },
            { status: 400 }
          );
        }
      }

      travel = lookup.travel;
    }

    // Team (app/lib/staff.ts): the request goes to the chosen groomer, or
    // to one who's free for "anyone available" (picked below).
    const groomers = await loadGroomers(cleanCustomerKey, customer, entitlements);
    const team = hasTeam(groomers);
    let groomer: Groomer | null = team ? groomers.find((g) => g.id === String(staff_id ?? "")) ?? null : null;
    if (groomer && !groomersFor(customer, groomers, cleanService).some((g) => g.id === groomer!.id)) {
      return Response.json(
        { error: `${groomer.name} doesn't do this service. Please choose another groomer or "Anyone available".`, code: "STAFF_SERVICE" },
        { status: 400 }
      );
    }

    // "Anyone available" is checked against each groomer's hours in pickGroomer.
    const scheduleError = team && !groomer ? null : checkAgainstSchedule(
      customer,
      cleanDate,
      cleanTime,
      durationMinutes,
      groomer ?? undefined
    );

    if (scheduleError) {
      return Response.json(
        { error: scheduleError, code: "OUTSIDE_SCHEDULE" },
        { status: 400 }
      );
    }

    // Same request again (same client, service and time) has the same ID:
    // its own hold doesn't count as a clash.
    const requestEventUID = `booking-${crypto
      .createHash("sha1")
      .update([cleanCustomerKey, clientEmail.toLowerCase(), cleanService.toLowerCase(), cleanDate, cleanTime].join("-"))
      .digest("hex")}`;

    if (team && !groomer) {
      groomer = await pickGroomer({
        siteId: cleanCustomerKey,
        customer,
        groomers,
        service: cleanService,
        date: cleanDate,
        time: cleanTime,
        startMs: requestedStart,
        durationMinutes,
        excludeEventUID: requestEventUID,
        travelMinutes: travel?.driveMinutes ?? 0,
        point: travel?.lat != null && travel?.lon != null ? { lat: travel.lat, lon: travel.lon } : null,
      });
    }

    const conflict =
      team && !groomer
        ? true // nobody who does this service is free then
        : await findConflict(
            cleanCustomerKey,
            customer,
            requestedStart,
            durationMinutes,
            requestEventUID,
            travel?.driveMinutes ?? 0,
            groomer ? { groomers, staffId: groomer.id } : undefined
          );

    if (conflict) {
      return Response.json(
        {
          error:
            "Sorry, that time is already booked. Please choose another time.",
          code: "SLOT_TAKEN",
        },
        { status: 409 }
      );
    }
	  
	  const senderName =
  sanitizeEmailDisplayName(
    customer.businessName || "Booking"
  ) || "Booking";

    if (
      !customer.email?.bookingNotifications
    ) {
      return Response.json(
        {
          error:
            "Booking email not configured",
        },
        {
          status: 400,
        }
      );
    }

    const providerEmail =
      customer.email.bookingNotifications.trim();

    const providerEmailIsValid =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        providerEmail
      );

    if (!providerEmailIsValid) {
      return Response.json(
        {
          error:
            "The business booking email is invalid.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * These are the public contact fields shown when the
     * site's email quota has been reached.
     *
     * The private bookingNotifications address is not exposed.
     */
    const publicBusinessPhone =
      customer.contact?.phone?.trim() ||
      null;

    const publicBusinessEmail =
      customer.contact?.email?.trim() ||
      null;

    /* =====================
       Booking identity
    ===================== */

    const eventUID = requestEventUID;

    // Hold this time while the groomer decides, so nobody else can book it.
    await holdSlot({
      siteId: cleanCustomerKey,
      eventUID,
      startMs: requestedStart,
      durationMinutes,
      travelMinutes: travel?.driveMinutes ?? null,
      lat: travel?.lat ?? null,
      lon: travel?.lon ?? null,
      staffId: staffColumn(groomer?.id),
    });

    /*
     * Store the optional name and message in the signed token.
     * This allows confirmation and rescheduling routes to
     * preserve them.
     */
const token = signToken({
  siteId:
    cleanCustomerKey,

  service:
    cleanService,

  preferred_date:
    cleanDate,

  preferred_time:
    cleanTime,

  /*
   * Absolute appointment time.
   */
  appointment_at:
    normalizedAppointmentAt,

  customer_email:
    clientEmail,

  customer_name:
    cleanCustomerName,

  customer_message:
    cleanCustomerMessage,

  pet_name:
    cleanPetName,

  ...(cleanPetTypeValue ? { pet_type: cleanPetTypeValue } : {}),
  ...(cleanCustomerPhone ? { customer_phone: cleanCustomerPhone } : {}),
  // Ticked "Text me a reminder" (only offered when the site sends texts).
  ...(cleanCustomerPhone && sms_consent === true ? { sms_consent: true } : {}),

  // Grooming policy accepted (time + version).
  ...(agreedPolicy ? { agreement: agreedPolicy } : {}),

  // Mobile service: where to go + estimated distance / drive / fee.
  ...(travel ? { travel } : {}),

  // Shop items the groomer brings to the visit.
  ...(shopItemLines.length ? { shop_items: shopItemLines } : {}),

  // Pet grooming: first groom for this pet (profile email once confirmed),
  // and its answers to the Service rules questions (go onto its profile).
  ...(first_visit === true ? { first_visit: true } : {}),
  ...(intake ? { pet_intake: intake } : {}),

  // Team: who the visit is with (the owner can change it later).
  ...(groomer ? { staff_id: groomer.id } : {}),

  eventUID,
});

    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL ??
      "https://simplebookme.com";

    const confirmUrl =
      `${baseUrl}/api/booking/confirm?token=${encodeURIComponent(
        token
      )}`;

    const rescheduleUrl =
      `${baseUrl}/api/booking/reschedule?token=${encodeURIComponent(
        token
      )}`;

    /* =====================
       Escaped email values
    ===================== */


    const safeClientEmail =
      escapeHtml(clientEmail);

    const safeService =
      escapeHtml(cleanService);

    const safeDate =
      escapeHtml(cleanDate);

    const safeTime =
      escapeHtml(cleanTime);

    const safeTimeZone = escapeHtml(businessTimeZone);

    const safeCustomerName =
      escapeHtml(cleanCustomerName);

    const safeCustomerMessage =
      escapeHtml(
        cleanCustomerMessage
      ).replace(/\r?\n/g, "<br />");

    /*
     * This route sends:
     *
     * 1 email to the provider
     * 1 email to the client
     *
     * Therefore, one booking request requires 2 quota units.
     */
    const requiredEmailUnits = 1;

    /* =====================
       Reserve email quota
    ===================== */

    const {
      data: quotaData,
      error: quotaError,
    } = await supabase.rpc(
      "reserve_site_email_batch",
      {
        p_site_id: cleanCustomerKey,
        p_units: requiredEmailUnits,
        p_email_type: "booking",
        p_idempotency_key:
          `booking/${eventUID}`,
      }
    );

    if (quotaError) {
      console.error(
        "Booking email quota error:",
        quotaError
      );

      /*
       * Fail closed:
       * do not send emails that cannot be counted.
       */
      return Response.json(
        {
          success: false,

          code:
            "EMAIL_QUOTA_UNAVAILABLE",

          error:
            "Online booking is temporarily unavailable. Please contact the business directly.",

          contact: {
            businessName:
              customer.businessName || null,

            phone:
              publicBusinessPhone,

            email:
              publicBusinessEmail,
          },
        },
        {
          status: 503,
        }
      );
    }

    const quota =
      quotaData as EmailQuotaReservation;

    /* =====================
       Handle duplicate request
    ===================== */

if (quota.duplicate) {
  if (
    quota.status === "sent" ||
    quota.status === "partial"
  ) {
    return Response.json({
      success: true,
      duplicate: true,

      message:
        "This booking request was already sent to the business.",
    });
  }

  return Response.json(
    {
      success: false,

      code:
        "BOOKING_ALREADY_PROCESSING",

      error:
        "This booking request is already being processed.",
    },
    {
      status: 409,
    }
  );
}

    /* =====================
       Monthly quota reached
    ===================== */

    if (!quota.allowed) {
      console.warn(
        "Booking email quota reached:",
        {
          siteId: cleanCustomerKey,
          used: quota.used,
          limit: quota.limit,
          remaining: quota.remaining,
          required: quota.required,
          periodEndsAt:
            quota.periodEndsAt,
        }
      );

      return Response.json(
        {
          success: false,

          code:
            "EMAIL_LIMIT_REACHED",

          error:
            "Online booking requests are temporarily unavailable for this business. Please contact the business directly.",

          contact: {
            businessName:
              customer.businessName || null,

            phone:
              publicBusinessPhone,

            email:
              publicBusinessEmail,
          },
        },
        {
          status: 409,
        }
      );
    }

    if (!quota.batchId) {
      console.error(
        "Quota reservation succeeded without a batch ID:",
        quota
      );

      return Response.json(
        {
          success: false,

          error:
            "The booking request could not be processed.",
        },
        {
          status: 500,
        }
      );
    }

    reservedBatchId = quota.batchId;

    /* =====================
       Provider email
    ===================== */

    // New, returning, top-spending client? And the pet's card: difficulty,
    // usual groom time, health issues. Looked up at the same time; neither
    // ever blocks the request.
    const [clientHistory, petCare] = await Promise.all([
      clientHistoryFor(cleanCustomerKey, customer, clientEmail).catch((error) => {
        console.error("Client history lookup failed:", error);
        return null;
      }),
      cleanPetName ? petCareFor(cleanCustomerKey, clientEmail, cleanPetName).catch(() => null) : Promise.resolve(null),
    ]);

    const requestEmail = bookingRequestEmail({
      holdHours: HOLD_HOURS,
      clientHistory,
      petCare,
      shopItems: shopItemLines,
      customer,
      service: cleanService,
      date: cleanDate,
      time: cleanTime,
      timeZoneLabel: businessTimeZone,
      durationMinutes,
      clientName: cleanCustomerName,
      clientEmail,
      petName: cleanPetName,
      petType: cleanPetTypeValue,
      clientPhone: cleanCustomerPhone,
      agreedPolicyTitle: agreedPolicy ? policy!.title : null,
      message: cleanCustomerMessage,
      confirmUrl,
      rescheduleUrl,
      deposit: activeDeposit(customer),
      travel,
      groomer: groomer?.name ?? null,
      // Returning pet: the groomer can open its shared profile.
      petProfileUrl:
        customer.templateId === "pet" && cleanPetName && first_visit !== true
          ? petProfileUrl({ siteId: cleanCustomerKey, email: clientEmail, petName: cleanPetName, groomer: true })
          : null,
    });

    /* =====================
       New request by text to the owner (app/lib/messaging.ts ownerAlerts)
    ===================== */

    const alerts = ownerAlerts(customer);
    let ownerTexted = false;
    if (alerts !== "email") {
      const r = await sendSiteText({
        siteId: cleanCustomerKey,
        to: ownerCell(customer) ?? "",
        body: ownerAlertText(customer, {
          startMs: Date.parse(normalizedAppointmentAt),
          pet: cleanPetName || null,
          service: cleanService,
          client: cleanCustomerName || null,
          phone: cleanCustomerPhone,
          confirmUrl: await shortLink(confirmUrl, { siteId: cleanCustomerKey, days: 14 }),
        }),
        kind: "owner_alert",
        eventUID,
        toOwner: true,
      });
      ownerTexted = r.ok;
      if (!r.ok) console.warn("Owner alert text not sent (emailing instead):", r.reason);
    }

    // Text only, and the text went out: no email (never lose a request: the
    // email goes whenever the text didn't).
    if (alerts === "sms" && ownerTexted) {
      quotaFinalized = true;
      const batchId = reservedBatchId;
      after(async () => {
        await finalizeEmailBatch({ batchId, unitsSent: 0, resendEmailIds: [], errorMessage: null }).catch((e) =>
          console.error("Finalizing the email quota failed:", e)
        );
      });
      return Response.json({ success: true });
    }

    const {
      data: providerEmailData,
      error: providerEmailError,
    } = await resend.emails.send(
      {
from:
  `${senderName} <booking@simplebookme.com>`,

        to: providerEmail,

        // Replying replies to the person booking.
        // Replying replies to the person booking (not to a text-only client's stand-in).
        ...(deliverableEmail(clientEmail) ? { replyTo: clientEmail } : {}),

        subject: requestEmail.subject,

        html: requestEmail.html,

        text: requestEmail.text,

        tags: [{ name: "category", value: "booking_request" }],
      },
      {
        idempotencyKey:
          `booking-provider/${eventUID}`.slice(
            0,
            256
          ),
      }
    );

    // Email caps: count it (soft cap, admin alert at 80% / 100%), after answering.
    if (!providerEmailError && providerEmailData?.id) after(() => trackEmailUsage(cleanCustomerKey));

    if (
      providerEmailError ||
      !providerEmailData?.id
    ) {
      const providerErrorMessage =
        providerEmailError?.message ??
        "Resend did not return a provider email ID.";

      console.error(
        "Provider booking email error:",
        providerEmailError ??
          providerErrorMessage
      );

      /*
       * Neither email succeeded.
       * Return both reserved units.
       */
      quotaFinalized =
        await finalizeEmailBatch({
          batchId: reservedBatchId,
          unitsSent: 0,
          resendEmailIds: [],
          errorMessage:
            providerErrorMessage,
        });

      // The groomer never got it: free the time again.
      await releaseHold(eventUID);

      return Response.json(
        {
          success: false,

          error:
            "The booking request could not be emailed to the business.",
        },
        {
          status: 500,
        }
      );
    }

    successfullySentUnits = 1;

    resendEmailIds.push(
      providerEmailData.id
    );
	
    // The email went out: close the quota reservation after answering the client.
    quotaFinalized = true;
    const batchId = reservedBatchId;
    const sentIds = [...resendEmailIds];
    after(async () => {
      await finalizeEmailBatch({
        batchId,
        unitsSent: 1,
        resendEmailIds: sentIds,
        errorMessage: null,
      }).catch((e) => console.error("Finalizing the email quota failed:", e));
    });

    return Response.json({
      success: true,
    });


  } catch (err) {
    const errorMessage =
      getErrorMessage(err);

    console.error(
      "Send booking error:",
      err
    );

    /*
     * Handle an unexpected exception after quota reservation.
     * Keep only units that Resend already accepted and return
     * all remaining reserved units.
     */
    if (
      reservedBatchId &&
      !quotaFinalized
    ) {
      await finalizeEmailBatch({
        batchId: reservedBatchId,
        unitsSent:
          successfullySentUnits,
        resendEmailIds,
        errorMessage,
      });
    }

    return Response.json(
      {
        success: false,
        error:
          "Failed to send booking",
      },
      {
        status: 500,
      }
    );
  }
}
