import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";
import { Temporal } from "@js-temporal/polyfill";
import { getSupabase } from "@/app/lib/supabase";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getEntitlements } from "@/app/lib/plan";
import { getOwnerEmail } from "@/app/lib/ownerSession";
import { trackEmailUsage } from "@/app/lib/emailUsage";
import { getDayPlan } from "@/app/lib/dayPlan";
import { dayPlanEmail } from "@/app/lib/email/appointmentEmails";
import { OWNER_STAFF_ID, hasTeam, staffOffered } from "@/app/lib/staff";
import { loadGroomers } from "@/app/lib/staffServer";
import { staffDayUrl } from "@/app/lib/staffDay";
import { ownerLanguage, ownerText, ownerTime } from "@/app/lib/i18n/owner";

/*
 * "My day" morning email (pet grooming, Pro, opt-in: dayPlan.morningEmail).
 * Runs from the daily cron (05:00 UTC, i.e. the evening before in North
 * America): builds the next morning's visits and schedules the email for
 * the groomer's chosen hour (default 6 AM, business time zone). Days with
 * no visits get no email. One per site per day (Resend idempotency key).
 *
 * Teams (app/lib/staff.ts): each groomer with an email address also gets
 * their own visits (same hour), with a link to their private "My day"
 * page, unless the owner turned it off for them. Client phone numbers only
 * when the owner allows it. The owner's email lists every visit with its
 * groomer.
 */

const BASE_URL = () => (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");

function clock(z: Temporal.ZonedDateTime) {
  const h = z.hour % 12 || 12;
  return `${h}:${String(z.minute).padStart(2, "0")} ${z.hour < 12 ? "AM" : "PM"}`;
}

async function sitesToEmail() {
  const supabase = getSupabase();
  const owners = await supabase.from("sites").select("site_id, data").eq("data->dayPlan->>morningEmail", "true").limit(1000);
  if (owners.error) throw new Error(`day plan sites: ${owners.error.message}`);
  const all = new Map(((owners.data ?? []) as { site_id: string; data: CustomerConfig }[]).map((s) => [s.site_id, s]));
  if (staffOffered()) {
    const teams = await supabase.from("sites").select("site_id, data").not("data->staff", "is", null).limit(1000);
    if (teams.error) console.error("Team sites lookup failed:", teams.error.message);
    for (const s of (teams.data ?? []) as { site_id: string; data: CustomerConfig }[]) all.set(s.site_id, s);
  }
  return [...all.values()];
}

export async function scheduleDayPlanEmails(now = Date.now()) {
  const resend = new Resend(process.env.RESEND_API_KEY!);

  let scheduled = 0;
  for (const site of await sitesToEmail()) {
    try {
      const customer = site.data;
      if (customer.templateId !== "pet") continue;
      const ownerOn = customer.dayPlan?.morningEmail === true;
      const groomers = await loadGroomers(site.site_id, customer);
      const staffToEmail = hasTeam(groomers)
        ? (customer.staff?.members ?? []).filter(
            (m) => !m.hidden && m.email && m.morningEmail !== false && groomers.some((g) => g.id === m.id && g.id !== OWNER_STAFF_ID)
          )
        : [];
      if (!ownerOn && !staffToEmail.length) continue;
      if (!(await getEntitlements(site.site_id, customer)).upcoming) continue; // Pro only

      const tz = customer.timeZone?.trim() || "UTC";
      const hour = Math.min(9, Math.max(5, Math.round(Number(customer.dayPlan?.emailHour ?? 6)) || 6));
      const nowZ = Temporal.Instant.fromEpochMilliseconds(now).toZonedDateTimeISO(tz);
      let sendAt = nowZ.with({ hour, minute: 0, second: 0, millisecond: 0, microsecond: 0, nanosecond: 0 });
      if (Temporal.ZonedDateTime.compare(sendAt, nowZ) <= 0) sendAt = sendAt.add({ days: 1 });
      const date = sendAt.toPlainDate().toString();
      const sameDay = nowZ.toPlainDate().equals(sendAt.toPlainDate());
      // In the salon owner's language (app/lib/i18n/owner.ts).
      const lang = ownerLanguage(customer);
      const hhmm = `${String(nowZ.hour).padStart(2, "0")}:${String(nowZ.minute).padStart(2, "0")}`;
      const preparedAt =
        lang === "en"
          ? `at ${clock(nowZ)}${sameDay ? "" : " the evening before"}`
          : ownerText(lang, sameDay ? "at {time}" : "at {time} the evening before", { time: ownerTime(hhmm, lang) });
      const at = sendAt.toInstant().epochMilliseconds;

      const send = async (to: string, email: { subject: string; html: string; text: string }, key: string, fromName = "SimpleBookMe") => {
        const { error: sendError } = await resend.emails.send(
          {
            from: `${fromName} <booking@simplebookme.com>`,
            to,
            subject: email.subject,
            html: email.html,
            text: email.text,
            ...(at - now > 60_000 ? { scheduledAt: new Date(at).toISOString() } : {}),
            tags: [{ name: "category", value: "day_plan" }],
          },
          { idempotencyKey: key.slice(0, 256) }
        );
        if (sendError) {
          console.error("Day plan email failed:", site.site_id, sendError);
          return;
        }
        await trackEmailUsage(site.site_id);
        scheduled++;
      };

      // The owner: every visit (with its groomer, for teams).
      if (ownerOn) {
        const plan = await getDayPlan(site.site_id, customer, [date], { privateNotes: customer.dayPlan?.emailPrivateNotes !== false });
        const visits = plan.days[0]?.visits ?? [];
        const to = customer.email?.bookingNotifications?.trim() || (await getOwnerEmail(site.site_id));
        if (visits.length && to) {
          const email = dayPlanEmail({
            customer,
            date,
            preparedAt,
            visits,
            todayUrl: customer.dayPlan?.offline ? `${BASE_URL()}/today/${encodeURIComponent(site.site_id)}` : null,
            settingsNote: ownerText(lang, "To stop or change this email, open your editor: Booking & payments → My day."),
          });
          await send(to, email, `day-plan/${site.site_id}/${date}`);
        }
      }

      // Each groomer: their own visits.
      for (const m of staffToEmail) {
        const plan = await getDayPlan(site.site_id, customer, [date], {
          privateNotes: true,
          staffId: m.id,
          hidePhones: customer.staff?.showPhones !== true,
        });
        const visits = plan.days[0]?.visits ?? [];
        if (!visits.length) continue;
        const name = groomers.find((g) => g.id === m.id)?.name ?? m.name;
        const email = dayPlanEmail({
          customer,
          date,
          preparedAt,
          visits,
          todayUrl: null,
          settingsNote: ownerText(lang, "To stop these emails, ask {name}.", { name: customer.staff?.ownerName?.trim() || customer.businessName || ownerText(lang, "the salon owner") }),
          groomer: { name, dayUrl: staffDayUrl(site.site_id, m) },
        });
        // From the salon's name, so the groomer knows who it's from.
        const salon = (customer.businessName || "").replace(/[\r\n"<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "SimpleBookMe";
        await send(m.email!, email, `day-plan/${site.site_id}/${date}/${m.id}`, salon);
      }
    } catch (e) {
      console.error("Day plan email error:", site.site_id, e);
    }
  }
  return { scheduled };
}
