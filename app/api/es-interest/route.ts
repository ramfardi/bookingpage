export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { SafeResend as Resend } from "@/app/lib/safeResend";

/*
 * POST /api/es-interest  { email, city?, page?, website? }
 *
 * "Avísame cuando esté en español" on the Spanish pet grooming pages
 * (/pet-grooming/es/...). Emails the admin (ADMIN_ALERT_EMAIL) so we can
 * count interest from Spanish speakers. No database. "website" is a
 * honeypot: people never fill it, bots usually do.
 */

const ADMIN_EMAIL = () => process.env.ADMIN_ALERT_EMAIL?.trim() || "support@simplebookme.com";
const noStore = { "Cache-Control": "no-store" };
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const email = String(body?.email ?? "").trim().toLowerCase().slice(0, 254);
  const city = String(body?.city ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  const page = String(body?.page ?? "").trim().slice(0, 120);

  // Bot filled the hidden field: pretend it worked.
  if (String(body?.website ?? "").trim()) return NextResponse.json({ ok: true }, { headers: noStore });
  if (!EMAIL.test(email)) {
    return NextResponse.json({ error: "Escribe un correo válido." }, { status: 400, headers: noStore });
  }

  const day = new Date().toISOString().slice(0, 10);
  const { error } = await new Resend(process.env.RESEND_API_KEY!).emails.send(
    {
      from: "SimpleBookMe <booking@simplebookme.com>",
      to: ADMIN_EMAIL(),
      replyTo: email,
      subject: `🇪🇸 Spanish interest: ${email}`,
      text: [`Someone wants SimpleBookMe in Spanish.`, ``, `Email: ${email}`, `City: ${city || "—"}`, `Page: ${page || "—"}`, ``, `Reply to this email to answer them.`].join("\n"),
      html:
        `<p>Someone wants SimpleBookMe in Spanish.</p>` +
        `<p>Email: <strong>${esc(email)}</strong><br>City: ${esc(city || "—")}<br>Page: ${esc(page || "—")}</p>` +
        `<p style="color:#6b7280">Reply to this email to answer them.</p>`,
      tags: [{ name: "category", value: "es_interest" }],
    },
    { idempotencyKey: `es-interest/${email}/${day}` }
  );
  if (error) {
    console.error("Spanish interest email failed:", error);
    return NextResponse.json({ error: "No se pudo enviar. Inténtalo de nuevo en un momento." }, { status: 500, headers: noStore });
  }
  return NextResponse.json({ ok: true }, { headers: noStore });
}
