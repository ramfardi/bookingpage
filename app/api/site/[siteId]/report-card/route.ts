export const runtime = "nodejs";

import { trackEmailUsage } from "@/app/lib/emailUsage";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { SafeResend as Resend } from "@/app/lib/safeResend";
import { Temporal } from "@js-temporal/polyfill";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro, withEntitlements } from "@/app/lib/plan";
import { getSupabase } from "@/app/lib/supabase";
import { reportCardEmail, type ReportCardInput } from "@/app/lib/email/appointmentEmails";
import { bookingUrl } from "@/app/lib/rebookReminders";
import { validUrl } from "@/app/lib/appointmentEmailScheduler";

/*
 * POST /api/site/{siteId}/report-card
 *   { eventUID, photos: string[], coat, behaviour, notes, nextWeeks }
 *
 * After a visit: saves the grooming report card on the appointment
 * (supabase/phase3.sql) and emails it to the client with the photos,
 * a "Book the next groom" button and the review link.
 * Edit token + owner session + Pro. Photos must be in our storage
 * (report-cards/ in the gallery bucket), uploaded by the editor.
 */

const resend = new Resend(process.env.RESEND_API_KEY!);
const noStore = { "Cache-Control": "no-store" };

const text = (v: unknown, max: number) => {
  const s = String(v ?? "").trim().slice(0, max);
  return s || null;
};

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

  const notPro = await requirePro(siteId, site.data, "clients");
  if (notPro) return NextResponse.json(notPro, { status: 402, headers: noStore });

  const body = await request.json().catch(() => null);
  const eventUID = String(body?.eventUID ?? "").trim();

  // Only photos uploaded to our own storage.
  const storagePrefix = `${(process.env.NEXT_PUBLIC_SUPABASE_URL1 ?? "").replace(/\/$/, "")}/storage/v1/object/public/gallery/report-cards/`;
  const photos = (Array.isArray(body?.photos) ? body.photos : [])
    .map((p: unknown) => String(p ?? "").trim())
    .filter((p: string) => p.startsWith(storagePrefix) && p.length < 500)
    .slice(0, 3);

  const nextWeeks = Math.round(Number(body?.nextWeeks));
  const card: ReportCardInput = {
    photos,
    coat: text(body?.coat, 200),
    behaviour: text(body?.behaviour, 200),
    notes: text(body?.notes, 1500),
    nextWeeks: Number.isFinite(nextWeeks) && nextWeeks >= 1 && nextWeeks <= 26 ? nextWeeks : null,
  };
  if (!eventUID || (!card.photos.length && !card.coat && !card.behaviour && !card.notes)) {
    return NextResponse.json({ error: "Add a photo or a note first." }, { status: 400, headers: noStore });
  }

  const supabase = getSupabase();
  const { data: row, error } = await supabase
    .from("booking_appointments")
    .select("*")
    .eq("site_id", siteId)
    .eq("event_uid", eventUID)
    .maybeSingle();
  if (error || !row) return NextResponse.json({ error: "Visit not found." }, { status: 404, headers: noStore });

  if (new Date(row.appointment_at).getTime() > Date.now()) {
    return NextResponse.json({ error: "You can send a report card once the visit has started." }, { status: 400, headers: noStore });
  }

  const customer = await withEntitlements(siteId, site.data);
  const tz = customer.timeZone?.trim();
  const visitDate = tz
    ? Temporal.Instant.from(new Date(row.appointment_at).toISOString()).toZonedDateTimeISO(tz).toPlainDate().toString()
    : String(row.appointment_date ?? "").slice(0, 10);

  const service = String(row.service ?? "groom");
  const book = bookingUrl(customer);
  const email = reportCardEmail({
    customer,
    clientName: row.customer_name,
    petName: row.pet_name,
    service,
    date: visitDate,
    card,
    bookingUrl: book && !customer.booking?.is_external ? `${book}?service=${encodeURIComponent(service)}` : book,
    reviewUrl: validUrl(customer.testimonials?.googleReviewLink),
  });

  const sender = sanitizeName(customer.businessName || "Your groomer") || "Your groomer";
  const replyTo =
    customer.email?.replyTo?.trim() || customer.contact?.email?.trim() || customer.email?.bookingNotifications?.trim();
  const fingerprint = crypto.createHash("sha1").update(JSON.stringify(card)).digest("hex").slice(0, 12);

  const { error: sendError } = await resend.emails.send(
    {
      from: `${sender} <booking@simplebookme.com>`,
      to: row.customer_email,
      ...(replyTo ? { replyTo } : {}),
      subject: email.subject,
      html: email.html,
      text: email.text,
      tags: [{ name: "category", value: "report_card" }],
    },
    { idempotencyKey: `report-card/${eventUID}/${fingerprint}`.slice(0, 256) }
  );
  if (sendError) {
    console.error("Report card email failed:", sendError);
    return NextResponse.json({ error: "Couldn't send the report card. Please try again." }, { status: 502, headers: noStore });
  }

  await trackEmailUsage(siteId);

  const sentAt = new Date().toISOString();
  const { error: saveError } = await supabase
    .from("booking_appointments")
    .update({ report_card: card, report_sent_at: sentAt })
    .eq("site_id", siteId)
    .eq("event_uid", eventUID);
  if (saveError) console.error("Report card save failed (run supabase/phase3.sql?):", saveError.message);

  return NextResponse.json({ ok: true, sentAt, saved: !saveError }, { headers: noStore });
}
