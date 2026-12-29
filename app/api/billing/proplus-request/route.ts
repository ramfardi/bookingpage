export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { SafeResend as Resend } from "@/app/lib/safeResend";
import { getSupabase } from "@/app/lib/supabase";
import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { businessInCanada } from "@/app/lib/canada";

/*
 * POST /api/billing/proplus-request  { siteId }  (header: edit token)
 *
 * "Activate Pro Plus": Pro Plus is switched on by hand (supabase/proplus_grants.sql
 * or a Stripe plan). This emails the admin (ADMIN_ALERT_EMAIL) the site's
 * details and the SQL to paste. Canada only. One email per site per day.
 */
const ADMIN_EMAIL = () => process.env.ADMIN_ALERT_EMAIL?.trim() || "support@simplebookme.com";
const noStore = { "Cache-Control": "no-store" };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { siteId?: string } | null;
  const siteId = String(body?.siteId ?? "").trim().slice(0, 100);
  const site = siteId ? await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER)) : null;
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });

  const c = site.data;
  if (c.templateId !== "pet") return NextResponse.json({ error: "Pro Plus is for pet grooming sites." }, { status: 400, headers: noStore });
  if (!businessInCanada(c)) {
    return NextResponse.json(
      {
        error:
          "Pro Plus is available to grooming businesses in Canada only. If you're in Canada, set your country or province (Contact tab) or your Canadian time zone (Schedule tab), save, and try again.",
        code: "CANADA_ONLY",
      },
      { status: 400, headers: noStore }
    );
  }

  const { data: owner } = await getSupabase().from("sites").select("owner_email").eq("site_id", siteId).maybeSingle();
  const ownerEmail = String(owner?.owner_email ?? c.email?.bookingNotifications ?? "").trim();
  const { data: sub } = await getSupabase().from("site_subscriptions").select("plan, status, trial_ends_at, proplus_until").eq("site_id", siteId).maybeSingle();

  const sql = `update public.site_subscriptions\nset proplus_until = now() + interval '14 days'\nwhere site_id = '${siteId}';`;
  const rows: [string, string][] = [
    ["Business", c.businessName || "(no name)"],
    ["Site ID", siteId],
    ["Website", c.subdomain ? `https://${c.subdomain}.simplebookme.com` : "(no subdomain)"],
    ["Owner email", ownerEmail || "(unknown)"],
    ["Phone", c.contact?.phone?.trim() || "—"],
    ["Location", [c.contact?.city, c.contact?.province, c.contact?.country].filter((x) => x?.trim()).join(", ") || "—"],
    ["Time zone", c.timeZone?.trim() || "—"],
    ["Current plan", sub ? `${sub.plan ?? "trial"} · ${sub.status ?? "no subscription"} · trial ends ${sub.trial_ends_at ?? "—"}` : "—"],
    ["Pro Plus until", sub?.proplus_until ?? "—"],
  ];

  const day = new Date().toISOString().slice(0, 10);
  const { error } = await new Resend(process.env.RESEND_API_KEY!).emails.send(
    {
      from: "SimpleBookMe <booking@simplebookme.com>",
      to: ADMIN_EMAIL(),
      ...(ownerEmail ? { replyTo: ownerEmail } : {}),
      subject: `Pro Plus request: ${c.businessName || siteId}`,
      text: [
        `${c.businessName || siteId} asked to activate Pro Plus.`,
        "",
        ...rows.map(([k, v]) => `${k}: ${v}`),
        "",
        "To activate (Supabase → SQL Editor), change the interval as you like:",
        sql,
        "",
        "Reply to this email to answer the groomer.",
      ].join("\n"),
      html:
        `<p><strong>${esc(c.businessName || siteId)}</strong> asked to activate Pro Plus.</p>` +
        `<table cellpadding="4">${rows.map(([k, v]) => `<tr><td style="color:#6b7280">${esc(k)}</td><td><strong>${esc(v)}</strong></td></tr>`).join("")}</table>` +
        `<p>To activate (Supabase → SQL Editor), change the interval as you like:</p>` +
        `<pre style="background:#f3f4f6;padding:12px;border-radius:8px">${esc(sql)}</pre>` +
        `<p style="color:#6b7280">Reply to this email to answer the groomer.</p>`,
      tags: [{ name: "category", value: "proplus_request" }],
    },
    { idempotencyKey: `proplus-request/${siteId}/${day}` }
  );
  if (error) {
    console.error("Pro Plus request email failed:", error);
    return NextResponse.json({ error: "Couldn't send your request. Please try again, or email support@simplebookme.com." }, { status: 500, headers: noStore });
  }
  return NextResponse.json({ ok: true }, { headers: noStore });
}
