import { onboardingCc } from "@/app/lib/onboardingCc";
import { NextResponse } from "next/server";
import { SafeResend as Resend } from "@/app/lib/safeResend";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { onboardingEmail } from "@/app/lib/email/onboardingEmail";
import { editUrlFor } from "@/app/lib/siteAccess";

/*
 * "Your website is live" email, sent by /setup right after a site is
 * created.
 *
 * The request carries only the siteId. Recipient, business name and
 * links all come from the saved site, so this route can't be used to
 * send arbitrary text or links to arbitrary addresses (which would get
 * simplebookme.com flagged as a spam/phishing sender).
 * Resend's idempotency key makes repeat calls send at most once a day.
 */

const resend = new Resend(process.env.RESEND_API_KEY);
const supabase = getSupabase();

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com";

export async function POST(req: Request) {
  try {
    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: "Missing RESEND_API_KEY." }, { status: 500 });
    }

    const body = await req.json().catch(() => null);
    const siteId = String(body?.siteId ?? "").trim().slice(0, 100);

    if (!siteId) {
      return NextResponse.json({ error: "Missing siteId." }, { status: 400 });
    }

    const { data: site, error: siteError } = await supabase
      .from("sites")
      .select("site_id, subdomain, data, edit_token")
      .eq("site_id", siteId)
      .single();

    if (siteError || !site) {
      return NextResponse.json({ error: "Site not found." }, { status: 404 });
    }

    const customer = site.data as CustomerConfig;
    const to = customer.email?.bookingNotifications?.trim() ?? "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return NextResponse.json({ error: "Site has no valid email." }, { status: 400 });
    }

    const subdomain = String(site.subdomain ?? customer.subdomain ?? "").trim();
    const publicUrl = subdomain ? `https://${subdomain}.simplebookme.com` : BASE_URL;
    if (!site.edit_token) {
      return NextResponse.json({ error: "Site has no edit token." }, { status: 500 });
    }

    const editUrl = editUrlFor(siteId, String(site.edit_token));

    const email = onboardingEmail({ customer, publicUrl, editUrl });

    const { data, error } = await resend.emails.send(
      {
        from: process.env.RESEND_FROM_EMAIL || "SimpleBookMe <support@simplebookme.com>",
        to,
        // Optional second address from setup (welcome email + links).
        ...(onboardingCc(customer, to) ? { cc: [onboardingCc(customer, to)!] } : {}),
        replyTo: "support@simplebookme.com",
        subject: email.subject,
        html: email.html,
        text: email.text,
        tags: [{ name: "category", value: "onboarding" }],
      },
      { idempotencyKey: `website-ready/${siteId}`.slice(0, 256) }
    );

    if (error) {
      console.error("Website links email error:", error);
      return NextResponse.json({ error: "Failed to send website links email." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, emailId: data?.id });
  } catch (error) {
    console.error("Send website links route error:", error);
    return NextResponse.json({ error: "Unexpected email error." }, { status: 500 });
  }
}
