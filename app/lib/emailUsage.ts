import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { computeEntitlements, type SubscriptionRow } from "@/app/lib/petPlans";

/*
 * Email caps per groomer (not advertised; soft: never blocks).
 *
 * Every email a groomer's site sends (bookings, reminders, invoices, ...)
 * is counted per calendar month (UTC) in public.site_email_usage
 * (supabase/email_caps.sql). When a site reaches 80% and then 100% of its
 * plan's cap, SimpleBookMe's admin gets one email for each.
 * Platform emails (onboarding, login codes, trial, billing) are not counted.
 */

export const EMAIL_CAPS = {
  basic: Number(process.env.EMAIL_CAP_BASIC) || 1000,
  pro: Number(process.env.EMAIL_CAP_PRO) || 2500, // trial uses the Pro cap
};
export const ALERT_LEVELS = [80, 100] as const;

const ADMIN_EMAIL = () => process.env.ADMIN_ALERT_EMAIL?.trim() || "support@simplebookme.com";
export const monthKey = (d = new Date()) => d.toISOString().slice(0, 7); // "2027-01"

/* The cap for a site: per-site override, else its plan. null = not capped (non-pet). */
export function capFor(
  customer: Pick<CustomerConfig, "templateId"> | null | undefined,
  sub: (SubscriptionRow & { email_cap?: number | null }) | null
): number | null {
  if (sub?.email_cap && sub.email_cap > 0) return sub.email_cap;
  if (customer?.templateId !== "pet") return null;
  const ent = computeEntitlements(sub);
  return ent.tier === "basic" || ent.tier === "none" ? EMAIL_CAPS.basic : EMAIL_CAPS.pro;
}

/* Which alerts are due: levels crossed and not sent yet this month. */
export function dueAlerts(count: number, cap: number, sent: { alert80_at?: string | null; alert100_at?: string | null }) {
  return ALERT_LEVELS.filter((level) => count >= (cap * level) / 100 && !sent[`alert${level}_at` as const]);
}

/*
 * Count `units` emails for a site and alert the admin if a level was
 * crossed. Best-effort: never throws, never blocks an email.
 */
export async function trackEmailUsage(siteId: string | null | undefined, units = 1): Promise<void> {
  if (!siteId || units <= 0) return;
  try {
    const supabase = getSupabase();
    const month = monthKey();
    const { data, error } = await supabase.rpc("increment_site_email_usage", {
      p_site_id: siteId,
      p_month: month,
      p_units: units,
    });
    if (error) return; // supabase/email_caps.sql not run yet
    const usage = (Array.isArray(data) ? data[0] : data) as { count: number; alert80_at: string | null; alert100_at: string | null } | null;
    if (!usage) return;

    const [{ data: site }, { data: sub }] = await Promise.all([
      supabase.from("sites").select("data, owner_email").eq("site_id", siteId).maybeSingle(),
      supabase.from("site_subscriptions").select("*").eq("site_id", siteId).maybeSingle(),
    ]);
    const customer = site?.data as CustomerConfig | undefined;
    const cap = capFor(customer, sub as SubscriptionRow | null);
    if (!cap) return;

    for (const level of dueAlerts(usage.count, cap, usage)) {
      // Claim the alert first so it's sent once even with parallel sends.
      const column = `alert${level}_at`;
      const { data: claimed } = await supabase
        .from("site_email_usage")
        .update({ [column]: new Date().toISOString() })
        .eq("site_id", siteId)
        .eq("month", month)
        .is(column, null)
        .select("site_id");
      if (!claimed?.length) continue;
      await sendAdminAlert({
        level,
        siteId,
        month,
        count: usage.count,
        cap,
        business: customer?.businessName ?? siteId,
        subdomain: customer?.subdomain ?? null,
        ownerEmail: site?.owner_email ?? customer?.email?.bookingNotifications ?? null,
        plan: computeEntitlements(sub as SubscriptionRow | null),
      });
    }
  } catch (error) {
    console.error("Email usage tracking failed:", error);
  }
}

async function sendAdminAlert(a: {
  level: number;
  siteId: string;
  month: string;
  count: number;
  cap: number;
  business: string;
  subdomain: string | null;
  ownerEmail: string | null;
  plan: ReturnType<typeof computeEntitlements>;
}) {
  const planName =
    a.plan.source === "trial" ? "Free trial (Pro cap)" : a.plan.plan === "proplus" ? "Pro Plus" : a.plan.plan === "pro" ? "Pro" : a.plan.plan === "basic" ? "Basic" : "No plan";
  const text = [
    `${a.business} has used ${a.count} of ${a.cap} emails this month (${Math.round((a.count / a.cap) * 100)}%, ${a.month}).`,
    "",
    `Plan: ${planName}`,
    `Site ID: ${a.siteId}`,
    a.subdomain ? `Website: https://${a.subdomain}.simplebookme.com` : "",
    a.ownerEmail ? `Owner: ${a.ownerEmail}` : "",
    "",
    a.level >= 100
      ? "They are now over their cap. Emails keep sending (soft cap). To give them more, set site_subscriptions.email_cap for this site."
      : "Nothing is blocked. You'll get one more email if they reach 100%.",
    "",
    "Caps: Basic " + EMAIL_CAPS.basic + ", Pro/trial " + EMAIL_CAPS.pro + " emails a month (EMAIL_CAP_BASIC / EMAIL_CAP_PRO).",
  ]
    .filter((l) => l !== null)
    .join("\n");

  const { error } = await new Resend(process.env.RESEND_API_KEY!).emails.send(
    {
      from: "SimpleBookMe Alerts <support@simplebookme.com>",
      to: ADMIN_EMAIL(),
      subject: `Email usage ${a.level}%: ${a.business} (${a.count}/${a.cap})`,
      text,
      tags: [{ name: "category", value: "admin_email_usage" }],
    },
    { idempotencyKey: `email-usage/${a.siteId}/${a.month}/${a.level}` }
  );
  if (error) console.error("Admin usage alert failed:", error);
}
