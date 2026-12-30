import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";
import { getSupabase } from "@/app/lib/supabase";
import { businessInCanada } from "@/app/lib/canada";
import { signToken, verifyToken } from "@/app/lib/bookingTokens";
import { STAFF_PRICE, STAFF_REPLY_PRICE } from "@/app/lib/staff";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { clientLanguage } from "@/app/lib/i18n";

/*
 * "Ask for Pro Plus" (welcome email, end of setup, Billing): Pro Plus is
 * switched on by hand on /admin/plans. A request is saved on the site
 * (site_subscriptions.proplus_requested_at / _team, supabase/proplus_requests.sql)
 * and emailed to the admin with the option the groomer picked and a link
 * straight to that site on /admin/plans.
 *
 * team: "forward" ($5 seats: replies forwarded to the groomer), "reply"
 * ($8 seats: groomers can reply), or null (solo).
 */

export type ProPlusTeam = "forward" | "reply" | null;

const ADMIN_EMAIL = () => process.env.ADMIN_ALERT_EMAIL?.trim() || "support@simplebookme.com";
const BASE = () => (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export class ProPlusRequestError extends Error {
  constructor(message: string, readonly status = 400, readonly code?: string) {
    super(message);
  }
}

/* A one-tap link for emails: asks for Pro Plus with this option, no login. */
export function proplusRequestUrl(siteId: string, team: ProPlusTeam) {
  const t = signToken({ a: "proplus", s: siteId, team: team ?? "" });
  return `${BASE()}/api/billing/proplus-request?t=${encodeURIComponent(t)}`;
}

/* The site and option from a one-tap link, or null. */
export function readProplusLink(token: string): { siteId: string; team: ProPlusTeam } | null {
  try {
    const p = verifyToken(token) as { a?: string; s?: string; team?: string };
    if (p?.a !== "proplus" || !p.s) return null;
    return { siteId: String(p.s), team: p.team === "forward" || p.team === "reply" ? p.team : null };
  } catch {
    return null;
  }
}

export async function requestProPlus(siteId: string, team: ProPlusTeam, via: string): Promise<void> {
  const db = getSupabase();
  const { data: site } = await db.from("sites").select("data, owner_email").eq("site_id", siteId).maybeSingle();
  const c = site?.data as CustomerConfig | undefined;
  if (!c) throw new ProPlusRequestError("Site not found.", 404);
  if (c.templateId !== "pet") throw new ProPlusRequestError("Pro Plus is for pet grooming sites.");
  if (!businessInCanada(c)) {
    throw new ProPlusRequestError(
      "Pro Plus is available to grooming businesses in Canada only. If you're in Canada, set your country or province (Contact tab) or your Canadian time zone (Schedule tab), save, and try again.",
      400,
      "CANADA_ONLY"
    );
  }

  // Saved for /admin/plans (columns from supabase/proplus_requests.sql; skipped if not run yet).
  const { data: row } = await db.from("site_subscriptions").select("site_id, plan, status, trial_ends_at, proplus_until").eq("site_id", siteId).maybeSingle();
  const saved = { proplus_requested_at: new Date().toISOString(), proplus_requested_team: team };
  const { error: saveError } = row
    ? await db.from("site_subscriptions").update(saved).eq("site_id", siteId)
    : await db.from("site_subscriptions").insert({ site_id: siteId, ...saved });
  if (saveError) console.warn("Pro Plus request not saved (run supabase/proplus_requests.sql?):", saveError.message);

  const ownerEmail = String(site?.owner_email ?? c.email?.bookingNotifications ?? "").trim();
  const groomers = (c.staff?.members ?? []).filter((m) => !m.hidden).length;
  // French sites (from /fr/... or set in the editor): answer them in French.
  const lang = clientLanguage(c);
  const langName: Record<string, string> = { en: "English", fr: "French", es: "Spanish", pt: "Portuguese", de: "German", ar: "Arabic" };
  const langTag = lang === "en" ? "" : `[${lang.toUpperCase()}] `;
  const option =
    team === "reply"
      ? `Pro Plus with $${STAFF_REPLY_PRICE} seats (groomers can reply)`
      : team === "forward"
        ? `Pro Plus with $${STAFF_PRICE} seats (replies forwarded to the groomer)`
        : "Pro Plus";
  const key = process.env.ADMIN_REPORT_KEY?.trim();
  const adminUrl = `${BASE()}/admin/plans?${key ? `key=${encodeURIComponent(key)}&` : ""}sub=${encodeURIComponent(c.subdomain || siteId)}`;
  const rows: [string, string][] = [
    ["Wants", option],
    ["Clients' language", `${langName[lang] ?? lang}${lang === "fr" ? " (French site: answer in French)" : ""}`],
    ["Business", c.businessName || "(no name)"],
    ["Website", c.subdomain ? `https://${c.subdomain}.simplebookme.com` : "(no subdomain)"],
    ["Site ID", siteId],
    ["Groomers", String(groomers)],
    ["Owner email", ownerEmail || "(unknown)"],
    ["Phone", c.contact?.phone?.trim() || "—"],
    ["Location", [c.contact?.city, c.contact?.province, c.contact?.country].filter((x) => x?.trim()).join(", ") || "—"],
    ["Current plan", row ? `${row.plan ?? "free start"} · ${row.status ?? "no subscription"} · free start ends ${row.trial_ends_at ?? "—"}` : "—"],
    ["Pro Plus until", row?.proplus_until ?? "—"],
    ["Asked from", via],
  ];

  const day = new Date().toISOString().slice(0, 10);
  const { error } = await new Resend(process.env.RESEND_API_KEY!).emails.send(
    {
      from: "SimpleBookMe <booking@simplebookme.com>",
      to: ADMIN_EMAIL(),
      ...(ownerEmail ? { replyTo: ownerEmail } : {}),
      subject: `${langTag}Pro Plus request: ${c.businessName || siteId} (${team === "reply" ? `$${STAFF_REPLY_PRICE} seats` : team === "forward" ? `$${STAFF_PRICE} seats` : "solo"})`,
      text: [`${c.businessName || siteId} asked for ${option}.`, "", ...rows.map(([k, v]) => `${k}: ${v}`), "", `Switch it on: ${adminUrl}`, "", "Reply to this email to answer the groomer."].join("\n"),
      html:
        `<p><strong>${esc(c.businessName || siteId)}</strong> asked for <strong>${esc(option)}</strong>.</p>` +
        `<table cellpadding="4">${rows.map(([k, v]) => `<tr><td style="color:#6b7280">${esc(k)}</td><td><strong>${esc(v)}</strong></td></tr>`).join("")}</table>` +
        `<p><a href="${esc(adminUrl)}" style="display:inline-block;background:#4f46e5;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">Switch it on in /admin/plans</a></p>` +
        `<p style="color:#6b7280">Reply to this email to answer the groomer.</p>`,
      tags: [{ name: "category", value: "proplus_request" }],
    },
    { idempotencyKey: `proplus-request/${siteId}/${team ?? "solo"}/${day}` }
  );
  if (error) {
    console.error("Pro Plus request email failed:", error);
    throw new ProPlusRequestError("Couldn't send your request. Please try again, or email support@simplebookme.com.", 500);
  }
}
