import { onboardingCc } from "@/app/lib/onboardingCc";
import { NextResponse } from "next/server";
import { SafeResend as Resend } from "@/app/lib/safeResend";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { editUrlFor } from "@/app/lib/siteAccess";
import { EmailBuilder, SIMPLEBOOKME_THEME, bold } from "@/app/lib/email/template";

/*
 * POST { siteId } -> emails the site's edit link to the site's own
 * booking email. Used by the "Email me my edit link" button when an old
 * or invalid edit link is opened.
 *
 * Safe to expose: the link only ever goes to the owner's saved address,
 * the response never says whether the site exists, and Resend's
 * idempotency key limits it to one email per site per hour.
 */

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const siteId = String(body?.siteId ?? "").trim().slice(0, 100);

  // Same answer whether or not the site exists.
  const done = () => NextResponse.json({ ok: true });

  if (!siteId) return done();

  const { data: site, error } = await getSupabase()
    .from("sites")
    .select("site_id, edit_token, data")
    .eq("site_id", siteId)
    .maybeSingle();

  if (error) {
    console.error("Edit link lookup failed:", error.message);
    return NextResponse.json({ error: "Please try again." }, { status: 500 });
  }

  const customer = site?.data as CustomerConfig | undefined;
  const to = customer?.email?.bookingNotifications?.trim() ?? "";

  if (!site?.edit_token || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return done();

  const business = customer?.businessName?.trim() || "your website";
  const editUrl = editUrlFor(site.site_id, site.edit_token);

  const e = new EmailBuilder(SIMPLEBOOKME_THEME, `Your private edit link for ${business}.`);
  e.heading("Your edit link");
  e.paragraph(bold(`Here is the private link to edit the booking website for **${business}**.`));
  e.button("Edit my website", editUrl);
  e.callout(
    "Keep this link to yourself: anyone with it can change your website. Your old edit link no longer works.",
    "warning",
    "Keep it private"
  );
  e.small("Didn't ask for this? You can ignore this email; nothing has changed on your website.");
  const { html, text } = e.build({
    footer: ["You're receiving this because someone asked for the edit link of your SimpleBookMe website."],
  });

  const hour = new Date().toISOString().slice(0, 13); // one per site per hour
  const { error: sendError } = await resend.emails.send(
    {
      from: process.env.RESEND_FROM_EMAIL || "SimpleBookMe <support@simplebookme.com>",
      to,
      ...(onboardingCc(customer, to) ? { cc: [onboardingCc(customer, to)!] } : {}),
      replyTo: "support@simplebookme.com",
      subject: `Your edit link for ${business}`.slice(0, 150),
      html,
      text,
      tags: [{ name: "category", value: "edit_link" }],
    },
    { idempotencyKey: `edit-link/${site.site_id}/${hour}`.slice(0, 256) }
  );

  if (sendError) {
    console.error("Edit link email failed:", sendError.message);
    return NextResponse.json({ error: "Please try again." }, { status: 500 });
  }

  return done();
}
