import "server-only";

import { Resend } from "resend";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { ACTIVE_STATUSES, BASIC_FEATURES, PET_PLANS, PRO_EXTRA_FEATURES, PRO_MOBILE_FEATURES, formatPlanPrice } from "@/app/lib/petPlans";
import { EmailBuilder, SIMPLEBOOKME_THEME, ACCENTS, bold, link, join } from "@/app/lib/email/template";
import { planCheckoutUrl } from "@/app/lib/email/onboardingEmail";

/*
 * Pet grooming trial emails, sent by the daily cron
 * (app/api/cron/schedule-appointment-emails):
 *   - "Your trial ends in N days" when 3 days or fewer are left;
 *   - "Your trial has ended" once it's over without a plan.
 * Each is sent once per site (trial_reminder_sent_at / trial_ended_email_sent_at).
 */

const DAY = 86_400_000;
const REMIND_DAYS_BEFORE = 3;

type Kind = "ending" | "ended";

export function trialEmail(kind: Kind, info: { business: string; siteId: string; trialEndsAt: string }) {
  const basic = PET_PLANS.basic;
  const pro = PET_PLANS.pro;
  const end = new Date(info.trialEndsAt);
  const endText = end.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const daysLeft = Math.max(1, Math.ceil((end.getTime() - Date.now()) / DAY));

  const e = new EmailBuilder(
    { ...SIMPLEBOOKME_THEME, accent: ACCENTS.pet },
    kind === "ending"
      ? `Your free trial ends ${endText}. Choose a plan to keep taking bookings.`
      : `Online booking on ${info.business} is paused. Choose a plan to turn it back on.`
  );

  if (kind === "ending") {
    e.heading(`Your free trial ends in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`);
    e.paragraph(
      bold(
        `Your Pro trial for **${info.business}** ends on **${endText}**. Choose a plan now and your booking page keeps working without a break.`
      )
    );
  } else {
    e.heading("Your free trial has ended");
    e.paragraph(
      bold(
        `Your website for **${info.business}** is still online, but **online booking is paused**: clients see your phone and email instead of the booking form. Choose a plan and booking turns back on straight away. All your settings and clients are kept.`
      )
    );
  }

  e.buttons([
    { label: `Choose Pro · ${formatPlanPrice(pro)}/mo`, href: planCheckoutUrl(info.siteId, "pro") },
    { label: `Choose Basic · ${formatPlanPrice(basic)}/mo`, href: planCheckoutUrl(info.siteId, "basic") },
  ]);

  e.subheading(`Basic · ${formatPlanPrice(basic)}/month`);
  e.steps(BASIC_FEATURES);
  e.subheading(`Pro · ${formatPlanPrice(pro)}/month: everything in Basic, plus`);
  e.steps(PRO_EXTRA_FEATURES);
  e.subheading("Pro for mobile groomers: also includes");
  e.steps(PRO_MOBILE_FEATURES);
  e.small("Prices in USD or CAD, plus applicable tax. No contract: cancel anytime from Billing in your editor.");
  e.paragraph(
    join("Questions? Just reply to this email or write to ", link("support@simplebookme.com", "mailto:support@simplebookme.com"), ".")
  );

  return {
    subject:
      kind === "ending"
        ? `Your SimpleBookMe trial ends ${endText} – ${info.business}`
        : `Online booking is paused – choose a plan for ${info.business}`,
    ...e.build({
      footer: ["You're receiving this because you created a booking website on SimpleBookMe."],
    }),
  };
}

type Row = { site_id: string; trial_ends_at: string; status: string | null };

export async function sendTrialEmails(now = Date.now()) {
  const supabase = getSupabase();
  const resend = new Resend(process.env.RESEND_API_KEY!);
  const result = { ending: 0, ended: 0, failed: 0 };

  const notSubscribed = (r: Row) => !r.status || !ACTIVE_STATUSES.includes(r.status);

  const [ending, ended] = await Promise.all([
    supabase
      .from("site_subscriptions")
      .select("site_id, trial_ends_at, status")
      .is("trial_reminder_sent_at", null)
      .gt("trial_ends_at", new Date(now).toISOString())
      .lte("trial_ends_at", new Date(now + REMIND_DAYS_BEFORE * DAY).toISOString())
      .limit(200),
    supabase
      .from("site_subscriptions")
      .select("site_id, trial_ends_at, status")
      .is("trial_ended_email_sent_at", null)
      .lte("trial_ends_at", new Date(now).toISOString())
      .limit(200),
  ]);
  if (ending.error || ended.error) {
    throw new Error(`trial emails: ${ending.error?.message ?? ended.error?.message}`);
  }

  const jobs: [Kind, Row][] = [
    ...((ending.data ?? []) as Row[]).filter(notSubscribed).map((r) => ["ending", r] as [Kind, Row]),
    ...((ended.data ?? []) as Row[]).filter(notSubscribed).map((r) => ["ended", r] as [Kind, Row]),
  ];

  for (const [kind, row] of jobs) {
    try {
      const { data: site } = await supabase
        .from("sites")
        .select("data, owner_email")
        .eq("site_id", row.site_id)
        .maybeSingle();
      const customer = site?.data as CustomerConfig | undefined;
      const to = site?.owner_email || customer?.email?.bookingNotifications;
      const column = kind === "ending" ? "trial_reminder_sent_at" : "trial_ended_email_sent_at";

      if (customer && to && customer.templateId === "pet") {
        const email = trialEmail(kind, {
          business: customer.businessName?.trim() || "your business",
          siteId: row.site_id,
          trialEndsAt: row.trial_ends_at,
        });
        const { error } = await resend.emails.send(
          {
            from: process.env.RESEND_FROM_EMAIL || "SimpleBookMe <support@simplebookme.com>",
            to,
            replyTo: "support@simplebookme.com",
            subject: email.subject,
            html: email.html,
            text: email.text,
            tags: [{ name: "category", value: `trial_${kind}` }],
          },
          { idempotencyKey: `trial-${kind}/${row.site_id}/${row.trial_ends_at}`.slice(0, 256) }
        );
        if (error) throw new Error(error.message);
        result[kind] += 1;
      }

      // Mark it either way, so a deleted / non-pet site isn't retried daily.
      await supabase
        .from("site_subscriptions")
        .update({ [column]: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq("site_id", row.site_id);
    } catch (error) {
      result.failed += 1;
      console.error(`Trial ${kind} email failed:`, row.site_id, error);
    }
  }

  return result;
}
