import "server-only";

import crypto from "crypto";
import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { SafeResend as Resend } from "@/app/lib/safeResend";
import { findConflict, localToEpoch } from "@/app/lib/bookingConflicts";
import { getServiceDuration } from "@/app/lib/bookingSlots";
import { syncConfirmedAppointment, travelFromRow } from "@/app/lib/appointmentEmailScheduler";
import { confirmationToClientEmail } from "@/app/lib/email/appointmentEmails";
import { clientEmailForPhone, normalizeEmail, recordAppointmentPet, recordClientPhone } from "@/app/lib/clients";
import { deliverableEmail, isPhoneEmail, phoneEmail } from "@/app/lib/clientIdentity";
import { cleanPhone, formatPhone } from "@/app/lib/phone";
import { emailsToClients, textOn } from "@/app/lib/messaging";
import { isMobileService } from "@/app/lib/mobileService";
import { lookupTravel } from "@/app/lib/mobileTravel";
import { cleanPetType } from "@/app/lib/petType";
import { cancelRequestUrl } from "@/app/lib/cancelLinks";
import { petProfileUrl } from "@/app/lib/petProfileLinks";
import { staffColumn, staffIdFor } from "@/app/lib/staff";
import { loadGroomers } from "@/app/lib/staffServer";
import { trackEmailUsage } from "@/app/lib/emailUsage";
import { cancelSiteTexts, ensureSmsReminderFor, sendSiteText } from "@/app/lib/sms";
import { sendReply, TextError } from "@/app/lib/smsInbox";
import { clientLanguage } from "@/app/lib/i18n";
import { confirmedText, movedText, scheduleReviewText } from "@/app/lib/clientTexts";
import { syncRebookReminder } from "@/app/lib/rebookReminders";

/*
 * Owner booking: the groomer adds an appointment themselves (a phone or
 * walk-in client) from Upcoming → + New appointment. Confirmed at once.
 *
 * - The client: email and / or mobile number. Without an email they get a
 *   phone stand-in (app/lib/clientIdentity.ts); the same number always
 *   updates the same client and pet profiles.
 * - No deposit, no "we come to you" step. Home visits (mobile groomers):
 *   an optional address for the route and drive time.
 * - Messages: reminder / review emails only when there's a real email;
 *   the confirmation (if the owner ticks "Let the client know") by email
 *   and / or text, and the day-before text, per the site's settings
 *   (app/lib/messaging.ts).
 */

export class OwnerBookingError extends Error {
  constructor(message: string, readonly status = 400, readonly code?: string) {
    super(message);
  }
}

export type OwnerBookingInput = {
  service: string;
  date: string; // YYYY-MM-DD, business time
  time: string; // HH:MM
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  petName?: string;
  petType?: string;
  notes?: string;
  staffId?: string | null; // team
  location?: string; // home visit (optional)
  notifyClient?: boolean; // send the confirmation
  force?: boolean; // book even if the time is taken
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

export async function createOwnerBooking(siteId: string, customer: CustomerConfig, input: OwnerBookingInput) {
  const service = String(input.service ?? "").trim().slice(0, 300);
  const date = String(input.date ?? "");
  const time = String(input.time ?? "");
  if (!service) throw new OwnerBookingError("Choose a service.");
  if (!DATE.test(date) || !TIME.test(time)) throw new OwnerBookingError("Choose a date and time.");

  const rawEmail = String(input.clientEmail ?? "").trim().toLowerCase();
  if (rawEmail && !deliverableEmail(rawEmail)) throw new OwnerBookingError("Check the client's email address.");
  const phone = cleanPhone(input.clientPhone);
  if (input.clientPhone?.trim() && !phone) throw new OwnerBookingError("Check the client's phone number.");
  if (!rawEmail && !phone) throw new OwnerBookingError("Add the client's email or phone number.");

  const tz = customer.timeZone?.trim() || null;
  const startMs = (tz ? localToEpoch(date, time, tz) : null) ?? Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(startMs)) throw new OwnerBookingError("That time doesn't exist (clock change). Choose another.");
  const durationMinutes = getServiceDuration(customer, service);
  const location = String(input.location ?? "").trim().slice(0, 300);

  // At the same time: who the client is (their email, else whoever already has
  // this number, else a phone stand-in), the home-visit address (optional:
  // route + drive time), and the team.
  const [knownEmail, lookup, groomers] = await Promise.all([
    rawEmail ? Promise.resolve(null) : clientEmailForPhone(siteId, phone),
    location && isMobileService(customer, service, "mobile") ? lookupTravel(siteId, customer, location).catch(() => null) : Promise.resolve(null),
    loadGroomers(siteId, customer),
  ]);
  const clientEmail = rawEmail ? normalizeEmail(rawEmail) : knownEmail ?? phoneEmail(phone)!;
  const travel = lookup && "travel" in lookup && lookup.travel ? lookup.travel : null;

  // Team: the chosen groomer (or the owner).
  const staffId = staffIdFor(groomers, input.staffId ?? null);
  const team = groomers.length > 1;

  if (!input.force) {
    const clash = await findConflict(siteId, customer, startMs, durationMinutes, undefined, travel?.driveMinutes ?? 0, team ? { groomers, staffId } : undefined);
    if (clash) throw new OwnerBookingError("That time overlaps another appointment.", 409, "TIME_TAKEN");
  }

  const eventUID = `owner-${crypto.randomUUID()}`;
  const appointmentAt = new Date(startMs).toISOString();
  const local = tz
    ? Temporal.Instant.fromEpochMilliseconds(startMs).toZonedDateTimeISO(tz)
    : null;

  // Saves the appointment; its reminder / review emails are scheduled after
  // the extra details are on the row (they skip phone-only clients).
  const scheduleEmails = await syncConfirmedAppointment(
    {
      eventUID,
      siteId,
      customerEmail: clientEmail,
      customerName: input.clientName?.trim().slice(0, 100) || "",
      service,
      appointmentDate: local ? local.toPlainDate().toString() : date,
      appointmentTime: local ? local.toPlainTime().toString({ smallestUnit: "minute" }) : time,
      appointmentAt,
      durationMinutes,
      travel,
    },
    { defer: true }
  );

  const db = getSupabase();
  const notes = String(input.notes ?? "").trim().slice(0, 1000);
  const extra: Record<string, unknown> = {
    ...(team ? { staff_id: staffColumn(staffId) } : {}),
    ...(notes ? { customer_message: notes } : {}),
  };
  // The groomer, notes, pet and phone on the appointment, at the same time
  // (different columns).
  const petName = String(input.petName ?? "").trim().slice(0, 50);
  await Promise.all([
    Object.keys(extra).length
      ? db
          .from("booking_appointments")
          .update(extra)
          .eq("event_uid", eventUID)
          .eq("site_id", siteId)
          .then(({ error }) => {
            if (error) console.error("Saving owner booking details failed:", error.message);
          })
      : null,
    recordAppointmentPet({ siteId, eventUID, clientEmail, petName, petType: cleanPetType(input.petType) }).catch((e) =>
      console.error("Owner booking pet failed:", e)
    ),
    // The client gave the groomer their number for this appointment: reminder texts are fine.
    phone
      ? recordClientPhone({ siteId, eventUID, clientEmail, clientName: input.clientName, phone, smsConsent: true }).catch((e) =>
          console.error("Owner booking phone failed:", e)
        )
      : null,
  ]);

  // How the client will hear about it (said right away; sent in the background).
  const notify = input.notifyClient !== false;
  const byEmail = notify && deliverableEmail(clientEmail) && emailsToClients(customer);
  const byText = notify && Boolean(phone) && textOn(customer, "confirmation");
  const told = [byEmail && "email", byText && "text"].filter(Boolean) as string[];

  /*
   * Everything else runs after the groomer sees "Booked" (the caller runs
   * it with next/server after()): reminder / review emails, the reminder
   * text, the review text and the confirmation email / text.
   */
  const background = async () => {
  if (scheduleEmails) await scheduleEmails().catch((e) => console.error("Owner booking email scheduling failed:", e));
  await ensureSmsReminderFor(siteId, eventUID, customer).catch((e) => console.error("Owner booking reminder text failed:", e));
  // After-visit review link by text (when the site sends it by text).
  await scheduleReviewText({ siteId, customer, eventUID, phone, endMs: startMs + durationMinutes * 60_000 }).catch((e) =>
    console.error("Owner booking review text failed:", e)
  );

  // Let the client know: email (real address, emails on) and / or text.
  if (notify) {
    const groomer = groomers.find((g) => g.id === staffId);
    const shownDate = local ? local.toPlainDate().toString() : date;
    const shownTime = local ? local.toPlainTime().toString({ smallestUnit: "minute" }) : time;
    if (byEmail) {
      const email = confirmationToClientEmail({
        customer,
        service,
        date: shownDate,
        time: shownTime,
        timeZoneLabel: tz ?? "",
        durationMinutes,
        clientName: input.clientName?.trim() || undefined,
        clientEmail,
        petName,
        petType: cleanPetType(input.petType),
        clientPhone: phone,
        message: notes || undefined,
        deposit: null, // owner bookings never ask for a deposit
        travel,
        groomer: team ? groomer?.name ?? null : null,
        shopItems: [],
        cancelRequestUrl: cancelRequestUrl(siteId, eventUID),
        petProfileUrl: customer.templateId === "pet" ? petProfileUrl({ siteId, eventUID, groomer: false }) : null,
      });
      const { data, error } = await new Resend(process.env.RESEND_API_KEY!).emails.send(
        {
          from: `${(customer.businessName || "Booking").replace(/[<>"]/g, "").slice(0, 60)} <booking@simplebookme.com>`,
          to: clientEmail,
          replyTo: customer.email?.replyTo?.trim() || customer.email?.bookingNotifications?.trim() || undefined,
          subject: email.subject,
          html: email.html,
          text: email.text,
          tags: [{ name: "category", value: "booking_confirmation" }],
        },
        { idempotencyKey: `owner-booking-client/${eventUID}` }
      );
      if (!error && data?.id) await trackEmailUsage(siteId);
      else if (error) console.error("Owner booking confirmation email failed:", error);
    }
    if (byText && phone) {
      try {
        await sendReply(siteId, customer, phone, confirmationText(customer, startMs, tz, petName, service));
      } catch (e) {
        if (!(e instanceof TextError)) console.error("Owner booking confirmation text failed:", e);
        else console.warn("Owner booking confirmation text not sent:", e.message);
      }
    }
  }
  };

  return { eventUID, clientEmail, told, background };
}

/* "Suds: Bella's Full Groom is booked for Tue, Jan 5 at 10:00 AM. Need to change it? Reply here or call 604-555-0100." */
export function confirmationText(customer: CustomerConfig, startMs: number, tz: string | null, pet: string, service: string): string {
  // French sites: the French confirmation (app/lib/clientTexts.ts).
  if (clientLanguage(customer) === "fr") return confirmedText({ ...customer, timeZone: tz || customer.timeZone }, startMs, pet || null, service);
  const business = (customer.businessName || "Your groomer").replace(/\s+/g, " ").trim().slice(0, 40);
  const at = new Date(startMs);
  const opts = tz ? { timeZone: tz } : { timeZone: "UTC" };
  const day = at.toLocaleDateString("en-US", { ...opts, weekday: "short", month: "short", day: "numeric" });
  const clock = at.toLocaleTimeString("en-US", { ...opts, hour: "numeric", minute: "2-digit" });
  const phone = customer.contact?.phone?.trim();
  const call = phone ? ` or call ${formatPhone(cleanPhone(phone) ?? phone) || phone}` : "";
  return `${business}: ${pet ? `${pet}'s ` : "your "}${service.slice(0, 60)} is booked for ${day} at ${clock}. Need to change it? Reply here${call}.`;
}

/* ---------------- changing an appointment (Upcoming → Edit) ---------------- */

export type OwnerUpdateInput = Partial<Omit<OwnerBookingInput, "force" | "notifyClient">> & {
  notifyClient?: boolean; // tell the client about a new time
  force?: boolean;
};

/*
 * The groomer changes an appointment directly (any appointment, often
 * one they added themselves): time, service, groomer, pet, client details,
 * notes, home-visit address. Everything scheduled moves with it: reminder
 * and review emails, "time to leave", the invoice, the rebook reminder,
 * the reminder text and the review text. A new time is sent to the client
 * (email and / or text) when "Let the client know" is ticked.
 */
export async function updateOwnerAppointment(siteId: string, customer: CustomerConfig, eventUID: string, input: OwnerUpdateInput) {
  const db = getSupabase();
  const { data: row, error } = await db.from("booking_appointments").select("*").eq("site_id", siteId).eq("event_uid", eventUID).maybeSingle();
  if (error || !row) throw new OwnerBookingError("That appointment was cancelled or already changed. Refresh and try again.", 404);

  const tz = customer.timeZone?.trim() || null;
  const oldMs = new Date(String(row.appointment_at)).getTime();
  const oldLocal = tz ? Temporal.Instant.fromEpochMilliseconds(oldMs).toZonedDateTimeISO(tz) : null;
  const date = input.date ?? (oldLocal ? oldLocal.toPlainDate().toString() : String(row.appointment_date));
  const time = input.time ?? (oldLocal ? oldLocal.toPlainTime().toString({ smallestUnit: "minute" }) : String(row.appointment_time).slice(0, 5));
  if (!DATE.test(date) || !TIME.test(time)) throw new OwnerBookingError("Choose a date and time.");
  const service = (input.service ?? String(row.service ?? "")).trim().slice(0, 300);
  if (!service) throw new OwnerBookingError("Choose a service.");

  const startMs = (tz ? localToEpoch(date, time, tz) : null) ?? Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(startMs)) throw new OwnerBookingError("That time doesn't exist (clock change). Choose another.");
  const durationMinutes = getServiceDuration(customer, service);

  // Client: a new email or phone (same rules as a new booking); else as before.
  const rawEmail = input.clientEmail?.trim().toLowerCase() ?? "";
  if (rawEmail && !deliverableEmail(rawEmail)) throw new OwnerBookingError("Check the client's email address.");
  const phone = input.clientPhone !== undefined ? cleanPhone(input.clientPhone) : cleanPhone(row.customer_phone);
  if (input.clientPhone?.trim() && !phone) throw new OwnerBookingError("Check the client's phone number.");
  let clientEmail = String(row.customer_email ?? "");
  if (rawEmail) clientEmail = normalizeEmail(rawEmail);
  else if (input.clientPhone !== undefined && phone && !deliverableEmail(clientEmail)) {
    clientEmail = (await clientEmailForPhone(siteId, phone)) ?? phoneEmail(phone)!;
  }

  // Home visit: a new address is looked up again; otherwise the same place.
  let travel = travelFromRow(row);
  const location = input.location?.trim();
  if (location !== undefined && isMobileService(customer, service, "mobile")) {
    travel = null;
    if (location) {
      const lookup = await lookupTravel(siteId, customer, location).catch(() => null);
      if (lookup && "travel" in lookup && lookup.travel) travel = lookup.travel;
    }
  }

  const groomers = await loadGroomers(siteId, customer);
  const team = groomers.length > 1;
  const staffId = staffIdFor(groomers, input.staffId !== undefined ? input.staffId : (row.staff_id as string | null));

  const moved = startMs !== oldMs;
  if (!input.force && (moved || service !== row.service || (team && staffId !== staffIdFor(groomers, row.staff_id as string | null)))) {
    const clash = await findConflict(siteId, customer, startMs, durationMinutes, eventUID, travel?.driveMinutes ?? 0, team ? { groomers, staffId } : undefined);
    if (clash) throw new OwnerBookingError("That time overlaps another appointment.", 409, "TIME_TAKEN");
  }

  const local = tz ? Temporal.Instant.fromEpochMilliseconds(startMs).toZonedDateTimeISO(tz) : null;
  const appointmentAt = new Date(startMs).toISOString();
  const clientName = input.clientName !== undefined ? input.clientName.trim().slice(0, 100) : String(row.customer_name ?? "");

  // Saves the change and moves the reminder / review / leave / invoice emails.
  await syncConfirmedAppointment({
    eventUID,
    siteId,
    customerEmail: clientEmail,
    customerName: clientName,
    service,
    appointmentDate: local ? local.toPlainDate().toString() : date,
    appointmentTime: local ? local.toPlainTime().toString({ smallestUnit: "minute" }) : time,
    appointmentAt,
    durationMinutes,
    travel,
  });

  const extra: Record<string, unknown> = {
    ...(team ? { staff_id: staffColumn(staffId) } : {}),
    ...(input.notes !== undefined ? { customer_message: input.notes.trim().slice(0, 1000) || null } : {}),
  };
  if (Object.keys(extra).length) {
    const { error: upError } = await db.from("booking_appointments").update(extra).eq("event_uid", eventUID).eq("site_id", siteId);
    if (upError) console.error("Saving appointment details failed:", upError.message);
  }
  const petName = input.petName !== undefined ? input.petName.trim().slice(0, 50) : String(row.pet_name ?? "");
  if (input.petName !== undefined || input.petType !== undefined) {
    await recordAppointmentPet({ siteId, eventUID, clientEmail, petName, petType: cleanPetType(input.petType ?? row.pet_type) }).catch((e) =>
      console.error("Updating the pet failed:", e)
    );
  }
  if (phone && (input.clientPhone !== undefined || rawEmail)) {
    await recordClientPhone({ siteId, eventUID, clientEmail, clientName, phone, smsConsent: true }).catch((e) =>
      console.error("Updating the phone failed:", e)
    );
  }

  // How the client will hear about a new time (said right away; sent in the background).
  const tellClient = moved && input.notifyClient !== false && startMs > Date.now();
  const byEmail = tellClient && deliverableEmail(clientEmail) && emailsToClients(customer);
  const byText = tellClient && Boolean(phone) && (isPhoneEmail(clientEmail) || row.sms_consent === true) && textOn(customer, "changes");
  const told = [byEmail && "email", byText && "text"].filter(Boolean) as string[];

  // After the groomer sees "Saved" (the caller runs it with after()).
  const background = async () => {
  // The rest of what's scheduled: rebook reminder, reminder text, review text.
  await syncRebookReminder({ eventUID, siteId, customerEmail: clientEmail, customerName: clientName, petName, service, appointmentAt }).catch((e) =>
    console.error("Rebook reminder update failed:", e)
  );
  await ensureSmsReminderFor(siteId, eventUID, customer).catch((e) => console.error("Reminder text update failed:", e));
  await cancelSiteTexts(siteId, eventUID, ["review"]).catch(() => {});
  await scheduleReviewText({ siteId, customer, eventUID, phone, endMs: startMs + durationMinutes * 60_000 }).catch((e) =>
    console.error("Review text update failed:", e)
  );

  // A new time: let the client know (email and / or text, per the settings).
  if (tellClient) {
    if (byEmail) {
      const email = confirmationToClientEmail({
        customer,
        service,
        date: local ? local.toPlainDate().toString() : date,
        time: local ? local.toPlainTime().toString({ smallestUnit: "minute" }) : time,
        timeZoneLabel: tz ?? "",
        durationMinutes,
        clientName: clientName || undefined,
        clientEmail,
        petName,
        petType: cleanPetType(row.pet_type),
        clientPhone: phone,
        deposit: null,
        travel,
        groomer: team ? groomers.find((g) => g.id === staffId)?.name ?? null : null,
        shopItems: [],
        cancelRequestUrl: cancelRequestUrl(siteId, eventUID),
        petProfileUrl: customer.templateId === "pet" ? petProfileUrl({ siteId, eventUID, groomer: false }) : null,
      });
      const { data, error: sendError } = await new Resend(process.env.RESEND_API_KEY!).emails.send(
        {
          from: `${(customer.businessName || "Booking").replace(/[<>"]/g, "").slice(0, 60)} <booking@simplebookme.com>`,
          to: clientEmail,
          replyTo: customer.email?.replyTo?.trim() || customer.email?.bookingNotifications?.trim() || undefined,
          subject: `New time: ${email.subject}`.slice(0, 200),
          html: email.html,
          text: email.text,
          tags: [{ name: "category", value: "appointment_moved" }],
        },
        { idempotencyKey: `owner-moved/${eventUID}/${startMs}` }
      );
      if (!sendError && data?.id && !data.id.startsWith("skipped-")) await trackEmailUsage(siteId);
    }
    if (byText && phone) {
      const r = await sendSiteText({ siteId, to: phone, body: movedText(customer, startMs, petName || null, service), kind: "change", eventUID });
      if (!r.ok) console.warn("Moved text not sent:", r.reason);
    }
  }
  };

  return { eventUID, told, background };
}
