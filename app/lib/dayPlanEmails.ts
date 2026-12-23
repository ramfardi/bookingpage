import "server-only";

import { Resend } from "resend";
import { Temporal } from "@js-temporal/polyfill";
import { getSupabase } from "@/app/lib/supabase";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getEntitlements } from "@/app/lib/plan";
import { getOwnerEmail } from "@/app/lib/ownerSession";
import { trackEmailUsage } from "@/app/lib/emailUsage";
import { getDayPlan } from "@/app/lib/dayPlan";
import { dayPlanEmail } from "@/app/lib/email/appointmentEmails";

/*
 * "My day" morning email (pet grooming, Pro, opt-in: dayPlan.morningEmail).
 * Runs from the daily cron (05:00 UTC, i.e. the evening before in North
 * America): builds the next morning's visits and schedules the email for
 * the groomer's chosen hour (default 6 AM, business time zone). Days with
 * no visits get no email. One per site per day (Resend idempotency key).
 */

const BASE_URL = () => (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");

function clock(z: Temporal.ZonedDateTime) {
  const h = z.hour % 12 || 12;
  return `${h}:${String(z.minute).padStart(2, "0")} ${z.hour < 12 ? "AM" : "PM"}`;
}

export async function scheduleDayPlanEmails(now = Date.now()) {
  const supabase = getSupabase();
  const resend = new Resend(process.env.RESEND_API_KEY!);
  const { data, error } = await supabase
    .from("sites")
    .select("site_id, data")
    .eq("data->dayPlan->>morningEmail", "true")
    .limit(1000);
  if (error) throw new Error(`day plan sites: ${error.message}`);

  let scheduled = 0;
  for (const site of (data ?? []) as { site_id: string; data: CustomerConfig }[]) {
    try {
      const customer = site.data;
      if (customer.templateId !== "pet" || customer.dayPlan?.morningEmail !== true) continue;
      if (!(await getEntitlements(site.site_id, customer)).upcoming) continue; // Pro only

      const tz = customer.timeZone?.trim() || "UTC";
      const hour = Math.min(9, Math.max(5, Math.round(Number(customer.dayPlan.emailHour ?? 6)) || 6));
      const nowZ = Temporal.Instant.fromEpochMilliseconds(now).toZonedDateTimeISO(tz);
      let sendAt = nowZ.with({ hour, minute: 0, second: 0, millisecond: 0, microsecond: 0, nanosecond: 0 });
      if (Temporal.ZonedDateTime.compare(sendAt, nowZ) <= 0) sendAt = sendAt.add({ days: 1 });
      const date = sendAt.toPlainDate().toString();

      const plan = await getDayPlan(site.site_id, customer, [date], { privateNotes: customer.dayPlan.emailPrivateNotes !== false });
      const visits = plan.days[0]?.visits ?? [];
      if (!visits.length) continue;

      const to = customer.email?.bookingNotifications?.trim() || (await getOwnerEmail(site.site_id));
      if (!to) continue;

      const sameDay = nowZ.toPlainDate().equals(sendAt.toPlainDate());
      const email = dayPlanEmail({
        customer,
        date,
        preparedAt: `at ${clock(nowZ)}${sameDay ? "" : " the evening before"}`,
        visits,
        todayUrl: customer.dayPlan.offline ? `${BASE_URL()}/today/${encodeURIComponent(site.site_id)}` : null,
        settingsNote: "To stop or change this email, open your editor: Booking & payments → My day.",
      });
      const at = sendAt.toInstant().epochMilliseconds;
      const { error: sendError } = await resend.emails.send(
        {
          from: "SimpleBookMe <booking@simplebookme.com>",
          to,
          subject: email.subject,
          html: email.html,
          text: email.text,
          ...(at - now > 60_000 ? { scheduledAt: new Date(at).toISOString() } : {}),
          tags: [{ name: "category", value: "day_plan" }],
        },
        { idempotencyKey: `day-plan/${site.site_id}/${date}`.slice(0, 256) }
      );
      if (sendError) {
        console.error("Day plan email failed:", site.site_id, sendError);
        continue;
      }
      await trackEmailUsage(site.site_id);
      scheduled++;
    } catch (e) {
      console.error("Day plan email error:", site.site_id, e);
    }
  }
  return { scheduled };
}
