import { NextResponse } from "next/server";
import { SafeResend as Resend } from "@/app/lib/safeResend";

import {
  OwnerAuthError,
  createOwnerCode,
  endOwnerSession,
  getOwnerEmail,
  maskEmail,
  ownerCanAccess,
  verifyOwnerCode,
} from "@/app/lib/ownerSession";
import { EmailBuilder, SIMPLEBOOKME_THEME, bold } from "@/app/lib/email/template";
import { getSupabase } from "@/app/lib/supabase";
import { ownerLanguage, ownerText } from "@/app/lib/i18n/owner";
import type { CustomerConfig } from "@/app/lib/customerConfig";

/*
 * Owner verification for the Clients tab.
 *
 * GET                         -> { verified, sentTo }  (sentTo is masked)
 * POST { action: "send" }     -> emails a 6-digit code to the owner email
 * POST { action: "verify", code } -> starts a 30-day session in this browser
 * POST { action: "logout" }   -> ends this browser's session
 */

const resend = new Resend(process.env.RESEND_API_KEY);
const noStore = { "Cache-Control": "no-store" };

export async function GET(
  _request: Request,
  context: { params: Promise<{ siteId: string }> }
) {
  const { siteId } = await context.params;
  try {
    const [verified, owner] = await Promise.all([ownerCanAccess(siteId), getOwnerEmail(siteId)]);
    return NextResponse.json(
      { verified, sentTo: owner ? maskEmail(owner) : null },
      { headers: noStore }
    );
  } catch (error) {
    console.error("Owner status error:", error);
    return NextResponse.json({ error: "Please try again." }, { status: 500, headers: noStore });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
) {
  const { siteId } = await context.params;
  const body = (await request.json().catch(() => null)) as { action?: string; code?: string } | null;

  try {
    if (body?.action === "send") {
      const { email, code, minutes } = await createOwnerCode(siteId);
      await sendCodeEmail(siteId, email, code, minutes);
      return NextResponse.json({ ok: true, sentTo: maskEmail(email) }, { headers: noStore });
    }

    if (body?.action === "verify") {
      await verifyOwnerCode(siteId, String(body.code ?? ""), request.headers.get("user-agent"));
      return NextResponse.json({ ok: true }, { headers: noStore });
    }

    if (body?.action === "logout") {
      await endOwnerSession();
      return NextResponse.json({ ok: true }, { headers: noStore });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  } catch (error) {
    if (error instanceof OwnerAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers: noStore });
    }
    console.error("Owner verification error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500, headers: noStore });
  }
}

async function sendCodeEmail(siteId: string, to: string, code: string, minutes: number) {
  const { data: site } = await getSupabase()
    .from("sites")
    .select("data")
    .eq("site_id", siteId)
    .maybeSingle();
  // In the owner's language (app/lib/i18n/owner.ts).
  const lang = ownerLanguage(site?.data as CustomerConfig | undefined);
  const ot = (en: string, vars?: Record<string, string | number>) => ownerText(lang, en, vars);
  const business = (site?.data as { businessName?: string } | undefined)?.businessName?.trim() || ot("your website");

  const e = new EmailBuilder(SIMPLEBOOKME_THEME, ot("Your code is {code}. It expires in {n} minutes.", { code, n: minutes }));
  e.heading(ot("Your verification code"));
  e.paragraph(bold(ot("Enter this code to confirm it's you on **{business}** (client details, payment and contact settings, or your subscription):", { business })));
  e.callout(
    {
      html: `<span style="font-size:32px;font-weight:700;letter-spacing:8px;color:#111827;">${code}</span>`,
      text: code,
    },
    "info"
  );
  e.small(ot("The code expires in {n} minutes and can be used once. This device will stay verified for 30 days.", { n: minutes }));
  e.small(ot("Didn't ask for a code? You can ignore this email: nothing changes without it. If you didn't share your edit link, someone may have it. Reply to this email and we'll send you a new one."));
  const { html, text } = e.build({
    lang,
    footer: [ot("You're receiving this because someone asked for a verification code on your SimpleBookMe website.")],
  });

  const { error } = await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || "SimpleBookMe <support@simplebookme.com>",
    to,
    subject: ot("{code} is your SimpleBookMe verification code", { code }),
    html,
    text,
    tags: [{ name: "category", value: "owner_code" }],
  });

  if (error) {
    throw new Error(`code email: ${error.message}`);
  }
}
