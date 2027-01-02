export const runtime = "nodejs";

import {
  ensureAppointmentEmails,
  type AppointmentAutomationRow,
} from "@/app/lib/appointmentEmailScheduler";
import { scheduleDueRebookReminders } from "@/app/lib/rebookReminders";
import { sendTrialEmails } from "@/app/lib/trialEmails";
import { extendAllSeries } from "@/app/lib/recurring";
import { getSupabase } from "@/app/lib/supabase";
import { scheduleDueSmsReminders } from "@/app/lib/sms";
import { settleOverdueRoutePlans } from "@/app/lib/routeProposals";
import { scheduleDayPlanEmails } from "@/app/lib/dayPlanEmails";
import { purgeDueDeletions } from "@/app/lib/accountDeletion";
import { sendYearEndEmails } from "@/app/lib/yearEnd";

const supabase = getSupabase();
const DAY_MS = 24 * 60 * 60 * 1000;

/*
 * Same safety margin used in the scheduler.
 */
const SCHEDULE_WINDOW_MS = 29 * DAY_MS;

export async function GET(request: Request) {
  /* ===================================================
     SECURITY
  =================================================== */
  const authorization = request.headers.get("authorization");

  if (
    !process.env.CRON_SECRET ||
    authorization !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return new Response("Unauthorized", { status: 401 });
  }

  const now = new Date();
  const cutoff = new Date(now.getTime() + SCHEDULE_WINDOW_MS);

  /*
   * Accounts whose 7 days to cancel are over (app/lib/accountDeletion.ts).
   * First, so nothing below schedules emails for a site about to go.
   */
  let deletions: Awaited<ReturnType<typeof purgeDueDeletions>> | { error: string } = { error: "not run" };
  try {
    deletions = await purgeDueDeletions(now.getTime());
  } catch (error) {
    console.error("Daily account deletion error:", error);
    deletions = { error: error instanceof Error ? error.message : String(error) };
  }

  /*
   * Appointments whose reminder has now entered
   * Resend's scheduling window.
   */
  const { data: reminderRows, error: reminderError } = await supabase
    .from("booking_appointments")
    .select("*")
    .is("reminder_resend_id", null)
    /*
     * No reminder after appointment has started.
     */
    .gt("appointment_at", now.toISOString())
    .lte("reminder_at", cutoff.toISOString())
    .limit(100);

  if (reminderError) {
    console.error(
      "Daily reminder scheduling lookup failed:",
      reminderError
    );
  }

  /*
   * Review emails that have entered the scheduling window.
   */
  const { data: reviewRows, error: reviewError } = await supabase
    .from("booking_appointments")
    .select("*")
    .is("review_resend_id", null)
    .lte("review_at", cutoff.toISOString())
    .limit(100);

  if (reviewError) {
    console.error(
      "Daily review scheduling lookup failed:",
      reviewError
    );
  }

  /*
   * Mobile visits: "time to leave" emails entering the window.
   * (Errors only if supabase/mobile_services.sql hasn't been run.)
   */
  const { data: leaveRows, error: leaveError } = await supabase
    .from("booking_appointments")
    .select("*")
    .is("leave_resend_id", null)
    .not("leave_at", "is", null)
    .gt("appointment_at", now.toISOString())
    .lte("leave_at", cutoff.toISOString())
    .limit(100);

  if (leaveError) {
    console.error("Daily leave reminder lookup failed:", leaveError);
  }

  /*
   * Combine the lists so an appointment only needs
   * to be processed once.
   */
  const appointments = new Map<string, AppointmentAutomationRow>();

  for (const row of reminderRows || []) {
    appointments.set(row.event_uid, row as AppointmentAutomationRow);
  }

  for (const row of reviewRows || []) {
    appointments.set(row.event_uid, row as AppointmentAutomationRow);
  }

  for (const row of leaveRows || []) {
    appointments.set(row.event_uid, row as AppointmentAutomationRow);
  }

  /*
   * Invoice review emails (owner, at the end of the visit) entering the window.
   * (Errors only if supabase/phase5.sql hasn't been run.)
   */
  const { data: invoiceRows, error: invoiceError } = await supabase
    .from("booking_appointments")
    .select("*")
    .is("invoice_resend_id", null)
    .not("invoice_at", "is", null)
    .gt("invoice_at", new Date(now.getTime() - DAY_MS).toISOString())
    .lte("invoice_at", cutoff.toISOString())
    .limit(100);

  if (invoiceError) {
    console.error("Daily invoice email lookup failed:", invoiceError);
  }

  for (const row of invoiceRows || []) {
    appointments.set(row.event_uid, row as AppointmentAutomationRow);
  }

  let processed = 0;
  let failed = 0;

  for (const appointment of appointments.values()) {
    try {
      await ensureAppointmentEmails(appointment);
      processed += 1;
    } catch (error) {
      failed += 1;
      console.error("Daily appointment scheduling error:", {
        eventUID: appointment.event_uid,
        error,
      });
    }
  }

  /*
   * Pet grooming rebook reminders entering the window.
   * Isolated so a problem here never affects the emails above.
   */
  let rebook = { found: 0, processed: 0, failed: 0 };

  try {
    rebook = await scheduleDueRebookReminders(cutoff);
  } catch (error) {
    console.error("Daily rebook reminder scheduling error:", error);
  }

  /*
   * Pet grooming trial emails (ends in 3 days / has ended).
   * Isolated: errors here never affect appointment emails.
   */
  let trial: Awaited<ReturnType<typeof sendTrialEmails>> | { error: string } = { error: "not run" };

  try {
    trial = await sendTrialEmails();
  } catch (error) {
    console.error("Daily trial email error:", error);
    trial = { error: error instanceof Error ? error.message : String(error) };
  }

  /*
   * Recurring appointments: keep each series booked ~2 months ahead.
   * Isolated like the others.
   */
  let recurring: Awaited<ReturnType<typeof extendAllSeries>> | { error: string } = { error: "not run" };

  try {
    recurring = await extendAllSeries();
  } catch (error) {
    console.error("Daily recurring error:", error);
    recurring = { error: error instanceof Error ? error.message : String(error) };
  }

  /*
   * Automatic text reminders that came within Twilio's scheduling window.
   * Isolated like the others; does nothing until Twilio is set up.
   */
  let sms: Awaited<ReturnType<typeof scheduleDueSmsReminders>> | { error: string } = { error: "not run" };

  try {
    sms = await scheduleDueSmsReminders();
  } catch (error) {
    console.error("Daily text reminder error:", error);
    sms = { error: error instanceof Error ? error.message : String(error) };
  }

  /*
   * "Optimize my route": requests with no answer by their deadline keep
   * the original time (clients who said yes are told). Isolated too.
   */
  let routePlans: Awaited<ReturnType<typeof settleOverdueRoutePlans>> | { error: string } = { error: "not run" };

  try {
    routePlans = await settleOverdueRoutePlans();
  } catch (error) {
    console.error("Daily route plan error:", error);
    routePlans = { error: error instanceof Error ? error.message : String(error) };
  }

  /*
   * "My day" morning emails (Pro, opt-in): tomorrow morning's visits,
   * scheduled for each groomer's chosen hour. Isolated too.
   */
  let dayPlans: Awaited<ReturnType<typeof scheduleDayPlanEmails>> | { error: string } = { error: "not run" };

  try {
    dayPlans = await scheduleDayPlanEmails(now.getTime());
  } catch (error) {
    console.error("Daily day plan email error:", error);
    dayPlans = { error: error instanceof Error ? error.message : String(error) };
  }

  /*
   * January: last year's summary to Pro groomers (app/lib/yearEnd.ts).
   * Isolated like the others; a few per day, once per site and year.
   */
  let yearEnd: Awaited<ReturnType<typeof sendYearEndEmails>> | { error: string } = { error: "not run" };

  try {
    yearEnd = await sendYearEndEmails(now.getTime());
  } catch (error) {
    console.error("Daily year-end email error:", error);
    yearEnd = { error: error instanceof Error ? error.message : String(error) };
  }

  return Response.json({
    success: true,
    deletions,
    yearEnd,
    dayPlans,
    sms,
    routePlans,
    trial,
    recurring,
    checkedAt: now.toISOString(),
    found: appointments.size,
    processed,
    failed,
    rebook,
  });
}
