export const runtime = "nodejs";

import { trackEmailUsage } from "@/app/lib/emailUsage";
import { NextResponse } from "next/server";
import { SafeResend as Resend } from "@/app/lib/safeResend";
import { Temporal } from "@js-temporal/polyfill";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro, withEntitlements } from "@/app/lib/plan";
import { getSupabase } from "@/app/lib/supabase";
import { onTheWayEmail } from "@/app/lib/email/appointmentEmails";

/*
 * POST /api/site/{siteId}/notify { eventUID, kind: "on_my_way" | "late", minutes }
 *
 * Mobile groomers, one tap from Route / Upcoming: emails the client
 * "on my way, about 15 min" or "running about 10 min late". Only for
 * today's appointments. Edit token + owner session + Pro (mobile).
 */

const resend = new Resend(process.env.RESEND_API_KEY!);
const HOUR = 3_600_000;
const noStore = { "Cache-Control": "no-store" };

function sanitizeName(value: string) {
  return value.replace(/[\r\n"<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

export async function POST(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });

  let verified = false;
  try {
    verified = await ownerCanAccess(siteId);
  } catch (error) {
    console.error("Owner session check failed:", error);
  }
  if (!verified) {
    return NextResponse.json(
      { error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" },
      { status: 401, headers: noStore }
    );
  }

  const notPro = await requirePro(siteId, site.data, "mobile");
  if (notPro) return NextResponse.json(notPro, { status: 402, headers: noStore });

  const body = await request.json().catch(() => null);
  const eventUID = String(body?.eventUID ?? "").trim();
  const kind = body?.kind === "late" ? "late" : body?.kind === "on_my_way" ? "on_my_way" : null;
  const minutes = Math.round(Number(body?.minutes));
  if (!eventUID || !kind || !Number.isFinite(minutes) || minutes < 1 || minutes > 240) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: noStore });
  }

  const { data: row, error } = await getSupabase()
    .from("booking_appointments")
    .select("*")
    .eq("site_id", siteId)
    .eq("event_uid", eventUID)
    .maybeSingle();
  if (error || !row) return NextResponse.json({ error: "Appointment not found." }, { status: 404, headers: noStore });

  // Only around today's appointments (not a way to email old clients).
  const startMs = new Date(row.appointment_at).getTime();
  if (!(startMs > Date.now() - 12 * HOUR && startMs < Date.now() + 24 * HOUR)) {
    return NextResponse.json(
      { error: "You can only send this on the day of the appointment." },
      { status: 400, headers: noStore }
    );
  }

  const customer = await withEntitlements(siteId, site.data);
  const tz = customer.timeZone?.trim();
  const local = (ms: number) =>
    tz
      ? Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(tz).toPlainTime().toString({ smallestUnit: "minute" })
      : null;
  const etaMs = kind === "on_my_way" ? Date.now() + minutes * 60_000 : Math.max(startMs, Date.now()) + minutes * 60_000;

  const email = onTheWayEmail({
    customer,
    clientName: row.customer_name,
    petName: row.pet_name,
    service: String(row.service ?? "appointment"),
    time: local(startMs) ?? String(row.appointment_time ?? "").slice(0, 5),
    kind,
    minutes,
    etaTime: local(etaMs),
  });

  const sender = sanitizeName(customer.businessName || "Your groomer") || "Your groomer";
  const replyTo =
    customer.email?.replyTo?.trim() || customer.contact?.email?.trim() || customer.email?.bookingNotifications?.trim();

  const { error: sendError } = await resend.emails.send(
    {
      from: `${sender} <booking@simplebookme.com>`,
      to: row.customer_email,
      ...(replyTo ? { replyTo } : {}),
      subject: email.subject,
      html: email.html,
      text: email.text,
      tags: [{ name: "category", value: kind === "late" ? "running_late" : "on_my_way" }],
    },
    // A double tap within the same minute sends once.
    { idempotencyKey: `notify/${eventUID}/${kind}/${minutes}/${Math.floor(Date.now() / 60_000)}`.slice(0, 256) }
  );

  if (sendError) {
    console.error("Notify email failed:", sendError);
    return NextResponse.json({ error: "Couldn't send the email. Please try again." }, { status: 502, headers: noStore });
  }

  await trackEmailUsage(siteId);

  return NextResponse.json(
    { ok: true, etaTime: local(etaMs), to: row.customer_name || row.customer_email },
    { headers: noStore }
  );
}
