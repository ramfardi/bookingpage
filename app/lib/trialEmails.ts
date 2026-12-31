import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { ACTIVE_STATUSES, BASIC_FEATURES, FREE_BOOKINGS, PET_PLANS, PRO_EXTRA_FEATURES, PRO_MOBILE_FEATURES, PRO_PLUS_FEATURES, formatPlanPrice, proPlusOffered } from "@/app/lib/petPlans";
import { STAFF_PRICE, STAFF_REPLY_PRICE, staffPriceText, staffReplyPriceText } from "@/app/lib/staff";
import { countFreeBookings } from "@/app/lib/plan";
import { EmailBuilder, SIMPLEBOOKME_THEME, ACCENTS, bold, link, join } from "@/app/lib/email/template";
import { planCheckoutUrl } from "@/app/lib/email/onboardingEmail";
import { ownerLanguage, ownerLocale, ownerText, type OwnerLanguage } from "@/app/lib/i18n/owner";
import { frCA } from "@/app/lib/marketing/frCA";
import { esMX } from "@/app/lib/marketing/esMX";

/*
 * Pet grooming free-start emails, sent by the daily cron
 * (app/api/cron/schedule-appointment-emails). The free start ends after
 * FREE_BOOKINGS bookings or on trial_ends_at, whichever comes first:
 *   - "ending": 3 days or fewer left, or WARN_AT bookings used;
 *   - "ended": the date passed or all free bookings used, without a plan.
 * Each is sent once per site (trial_reminder_sent_at / trial_ended_email_sent_at).
 */

const DAY = 86_400_000;
const REMIND_DAYS_BEFORE = 3;
const WARN_AT = Math.round(FREE_BOOKINGS * 0.8);

type Kind = "ending" | "ended";
type Reason = "time" | "bookings";

export function trialEmail(
  kind: Kind,
  info: { business: string; siteId: string; trialEndsAt: string; reason?: Reason; bookingsUsed?: number | null; groomers?: number;
    // What they use during the free start, for "Keep your features for $X": Pro Plus given by hand, groomers who can reply ($8 seats).
    usesProPlus?: boolean; groomerReplies?: boolean;
    lang?: OwnerLanguage } // the groomer's language (app/lib/i18n/owner.ts)
) {
  const lang = info.lang ?? "en";
  const ot = (en: string, vars?: Record<string, string | number>) => ownerText(lang, en, vars);
  // Feature names from the translated marketing site.
  const local = lang === "fr" ? frCA : lang === "es" ? esMX : null;
  const feats = (list: string[]) => (local ? list.map((f) => local.petFeatures[f]?.title ?? f) : list);
  const basic = PET_PLANS.basic;
  const pro = PET_PLANS.pro;
  const plus = PET_PLANS.proplus;
  const groomers = Math.max(0, Math.floor(info.groomers ?? 0));
  const offerPlus = proPlusOffered();
  // Monthly total with the team: plan + groomers x seat price.
  const total = (plan: number, seat = 0) => `$${(plan + groomers * seat).toFixed(2)}`;
  const reason: Reason = info.reason ?? "time";
  const end = new Date(info.trialEndsAt);
  const endText = end.toLocaleDateString(ownerLocale(lang), { weekday: "long", month: "long", day: "numeric" });
  const daysLeft = Math.max(1, Math.ceil((end.getTime() - Date.now()) / DAY));
  const used = Math.min(FREE_BOOKINGS, info.bookingsUsed ?? 0);
  const left = Math.max(0, FREE_BOOKINGS - used);

  const preview =
    kind === "ending"
      ? reason === "bookings"
        ? ot("You've used {used} of your {max} free bookings. Choose a plan to keep taking bookings.", { used, max: FREE_BOOKINGS })
        : ot("Your free bookings end {date}. Choose a plan to keep taking bookings.", { date: endText })
      : ot("Online booking on {business} is paused. Choose a plan to turn it back on.", { business: info.business });
  const e = new EmailBuilder({ ...SIMPLEBOOKME_THEME, accent: ACCENTS.pet }, preview);

  if (kind === "ending" && reason === "bookings") {
    e.heading(ot(left === 1 ? "1 free booking left" : "{n} free bookings left", { n: left }));
    e.paragraph(
      bold(
        ot("**{business}** has taken **{used} of {max}** free bookings, nice work! After your last free booking, online booking pauses until you choose a plan. Choose one now and your booking page keeps working without a break.", { business: info.business, used, max: FREE_BOOKINGS })
      )
    );
  } else if (kind === "ending") {
    e.heading(ot(daysLeft === 1 ? "Your free period ends in 1 day" : "Your free period ends in {n} days", { n: daysLeft }));
    e.paragraph(
      bold(
        ot("Your free Pro period for **{business}** ends on **{date}**. Choose a plan now and your booking page keeps working without a break.", { business: info.business, date: endText })
      )
    );
  } else {
    e.heading(reason === "bookings" ? ot("You've used all {n} free bookings", { n: FREE_BOOKINGS }) : ot("Your free period has ended"));
    e.paragraph(
      bold(
        ot("Your website for **{business}** is still online, but **online booking is paused**: clients see your phone and email instead of the booking form. Choose a plan and booking turns back on straight away. All your settings and clients are kept.", { business: info.business })
      )
    );
  }

  const team = groomers ? ` + ${ot(groomers === 1 ? "1 groomer" : "{n} groomers", { n: groomers })}` : "";
  // Keep your features: exactly what they use now (plan + groomers x their seat type).
  const keepPlus = offerPlus && info.usesProPlus === true;
  const keepPlan = keepPlus ? plus : pro;
  const keepReply = keepPlus && info.groomerReplies === true;
  const keepSeat = keepReply ? STAFF_REPLY_PRICE : STAFF_PRICE;
  const keepTotal = total(keepPlan.monthlyPrice, keepSeat);
  const seatWord = keepReply ? ot("can reply to clients' texts") : keepPlus ? ot("replies forwarded to them") : "";
  e.callout(
    bold(
      groomers
        ? ot("That's **{plan}** ({price}) + **{team} × ${seat}**{note}: everything you use today, nothing changes for you or your clients.", { plan: keepPlan.name, price: formatPlanPrice(keepPlan), team: ot(groomers === 1 ? "1 groomer" : "{n} groomers", { n: groomers }), seat: keepSeat, note: seatWord ? ` (${seatWord})` : "" })
        : ot("That's **{plan}**: everything you use today, nothing changes for you or your clients.", { plan: keepPlan.name })
    ),
    "success",
    ot("Keep your features for {price}/month", { price: keepTotal })
  );
  e.buttons([
    {
      label: ot("Keep my features · {plan} · {price}/mo", { plan: `${keepPlan.name}${team}`, price: keepTotal }),
      href: planCheckoutUrl(info.siteId, keepPlus ? "proplus" : "pro", keepPlus && groomers ? (keepReply ? "reply" : "forward") : undefined),
    },
  ]);

  // Or any other plan, with the team priced in.
  e.subheading(ot("Or choose another plan"));
  e.buttons([
    ...(offerPlus && groomers
      ? [
          { label: `Pro Plus${team} · ${ot("groomers can reply")} · ${total(plus.monthlyPrice, STAFF_REPLY_PRICE)}/${ot("mo")}`, href: planCheckoutUrl(info.siteId, "proplus", "reply") },
          { label: `Pro Plus${team} · ${ot("replies forwarded")} · ${total(plus.monthlyPrice, STAFF_PRICE)}/${ot("mo")}`, href: planCheckoutUrl(info.siteId, "proplus", "forward") },
        ]
      : offerPlus
        ? [{ label: `Pro Plus · ${formatPlanPrice(plus)}/${ot("mo")}`, href: planCheckoutUrl(info.siteId, "proplus") }]
        : []),
    { label: `Pro${team} · ${total(pro.monthlyPrice, STAFF_PRICE)}/${ot("mo")}`, href: planCheckoutUrl(info.siteId, "pro") },
    { label: `Basic · ${formatPlanPrice(basic)}/${ot("mo")}`, href: planCheckoutUrl(info.siteId, "basic") },
  ]);
  if (groomers) {
    e.small(
      offerPlus
        ? ot("Your team: {team} besides you. Pro and Pro Plus: {price}/month each, or {reply}/month each on Pro Plus so they can answer clients' texts from their own phone. Basic has no team: your groomers' calendars pause.", { team: ot(groomers === 1 ? "1 groomer" : "{n} groomers", { n: groomers }), price: staffPriceText(), reply: staffReplyPriceText() })
        : ot("Your team: {team} besides you. Pro and Pro Plus: {price}/month each. Basic has no team: your groomers' calendars pause.", { team: ot(groomers === 1 ? "1 groomer" : "{n} groomers", { n: groomers }), price: staffPriceText() })
    );
  }

  if (offerPlus) {
    e.subheading(ot("Pro Plus · {price}/month: everything in Pro, plus", { price: formatPlanPrice(plus) }));
    e.steps(feats(PRO_PLUS_FEATURES));
  }
  e.subheading(ot("Pro · {price}/month: everything in Basic, plus", { price: formatPlanPrice(pro) }));
  e.steps(feats(PRO_EXTRA_FEATURES));
  e.subheading(ot("Pro for mobile groomers: also includes"));
  e.steps(feats(PRO_MOBILE_FEATURES));
  e.subheading(ot("Basic · {price}/month", { price: formatPlanPrice(basic) }));
  e.steps(feats(BASIC_FEATURES));
  e.small(ot("Prices in USD or CAD, plus applicable tax. No contract: cancel anytime from Subscription in your editor."));
  e.paragraph(
    join(ot("Questions? Just reply to this email or write to "), link("support@simplebookme.com", "mailto:support@simplebookme.com"), ".")
  );

  const subject =
    kind === "ending"
      ? reason === "bookings"
        ? `${ot(left === 1 ? "1 free booking left" : "{n} free bookings left", { n: left })} – ${info.business}`
        : ot("Your free SimpleBookMe period ends {date} – {business}", { date: endText, business: info.business })
      : ot("Keep your features for {price}/month – online booking is paused for {business}", { price: keepTotal, business: info.business });

  return {
    subject,
    ...e.build({
      lang,
      footer: [ot("You're receiving this because you created a booking website on SimpleBookMe.")],
    }),
  };
}

type Row = {
  site_id: string;
  trial_ends_at: string;
  status: string | null;
  trial_reminder_sent_at?: string | null;
};
type Job = { kind: Kind; reason: Reason; row: Row; used: number | null };

export async function sendTrialEmails(now = Date.now()) {
  const supabase = getSupabase();
  const resend = new Resend(process.env.RESEND_API_KEY!);
  const result = { ending: 0, ended: 0, failed: 0 };

  const notSubscribed = (r: Row) => !r.status || !ACTIVE_STATUSES.includes(r.status);
  const cols = "site_id, trial_ends_at, status, trial_reminder_sent_at";

  const [ending, ended, active] = await Promise.all([
    supabase
      .from("site_subscriptions")
      .select(cols)
      .is("trial_reminder_sent_at", null)
      .gt("trial_ends_at", new Date(now).toISOString())
      .lte("trial_ends_at", new Date(now + REMIND_DAYS_BEFORE * DAY).toISOString())
      .limit(200),
    supabase
      .from("site_subscriptions")
      .select(cols)
      .is("trial_ended_email_sent_at", null)
      .lte("trial_ends_at", new Date(now).toISOString())
      .limit(200),
    // Still in the free period by date: check how many bookings they've used.
    supabase
      .from("site_subscriptions")
      .select(cols)
      .is("trial_ended_email_sent_at", null)
      .gt("trial_ends_at", new Date(now).toISOString())
      .limit(500),
  ]);
  if (ending.error || ended.error || active.error) {
    throw new Error(`trial emails: ${ending.error?.message ?? ended.error?.message ?? active.error?.message}`);
  }

  const jobs: Job[] = [];
  const queued = new Set<string>();
  const add = (job: Job) => {
    if (queued.has(job.row.site_id)) return;
    queued.add(job.row.site_id);
    jobs.push(job);
  };

  // Booking-based first, so a site that ran out of bookings gets "ended", not a date reminder.
  for (const row of ((active.data ?? []) as Row[]).filter(notSubscribed)) {
    const used = await countFreeBookings(row.site_id);
    if (used === null) continue;
    if (used >= FREE_BOOKINGS) add({ kind: "ended", reason: "bookings", row, used });
    else if (used >= WARN_AT && !row.trial_reminder_sent_at) add({ kind: "ending", reason: "bookings", row, used });
  }
  for (const row of ((ending.data ?? []) as Row[]).filter(notSubscribed)) add({ kind: "ending", reason: "time", row, used: null });
  for (const row of ((ended.data ?? []) as Row[]).filter(notSubscribed)) add({ kind: "ended", reason: "time", row, used: null });

  for (const { kind, reason, row, used } of jobs) {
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
        // Pro Plus given by hand during the free start (supabase/proplus_grants.sql; skipped if not there).
        const { data: grant } = await supabase.from("site_subscriptions").select("proplus_until").eq("site_id", row.site_id).maybeSingle();
        const email = trialEmail(kind, {
          business: customer.businessName?.trim() || ownerText(ownerLanguage(customer), "your business"),
          lang: ownerLanguage(customer),
          siteId: row.site_id,
          trialEndsAt: row.trial_ends_at,
          reason,
          bookingsUsed: used,
          groomers: (customer.staff?.members ?? []).filter((m) => !m.hidden).length,
          usesProPlus: Boolean((grant as { proplus_until?: string | null } | null)?.proplus_until),
          groomerReplies: customer.staff?.groomerReplies === true,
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
          { idempotencyKey: `trial-${kind}/${row.site_id}/${reason === "bookings" ? "bookings" : row.trial_ends_at}`.slice(0, 256) }
        );
        if (error) throw new Error(error.message);
        result[kind] += 1;
      }

      // Mark it either way, so a deleted / non-pet site isn't retried daily.
      // "Ended" also counts as reminded, so no late "ending" email follows.
      await supabase
        .from("site_subscriptions")
        .update({
          [column]: new Date().toISOString(),
          ...(kind === "ended" && !row.trial_reminder_sent_at ? { trial_reminder_sent_at: new Date().toISOString() } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("site_id", row.site_id);
    } catch (error) {
      result.failed += 1;
      console.error(`Trial ${kind} email failed:`, row.site_id, error);
    }
  }

  return result;
}
