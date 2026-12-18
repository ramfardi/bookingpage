export const runtime = "nodejs";

import { Resend } from "resend";

import { verifyToken } from "@/app/lib/bookingTokens";
import { getSupabase } from "@/app/lib/supabase";
import { loadBusiness } from "@/app/lib/appointmentEmailScheduler";
import { notifyWaitlist } from "@/app/lib/waitlist";
import { cancelSmsReminder } from "@/app/lib/sms";

/*
 * Owner cancels a confirmed appointment from the link in their
 * confirmation email.
 *
 * GET  shows the appointment and a "Cancel appointment" button. (Email
 *      scanners open links automatically, so a GET never cancels.)
 * POST cancels: removes the appointment so its time is bookable again,
 *      and cancels its scheduled reminder, review and rebook emails.
 *
 * The client isn't emailed automatically; the page offers a ready-made
 * email to send them.
 */

const supabase = getSupabase();
const resend = new Resend(process.env.RESEND_API_KEY!);

type CancelToken = {
  action: "cancel";
  siteId: string;
  eventUID: string;
  service?: string;
  date?: string;
  time?: string;
  customer_email?: string;
  customer_name?: string;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function page(title: string, body: string, status = 200) {
  return new Response(
    `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" /><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:40px 20px;background:#f5f5f5;font-family:Arial,sans-serif;color:#111827;">
<main style="max-width:560px;margin:0 auto;padding:30px;background:#fff;border-radius:16px;box-shadow:0 4px 16px rgba(0,0,0,.08);">
<h1 style="margin-top:0;font-size:24px;">${escapeHtml(title)}</h1>
${body}
</main></body></html>`,
    {
      status,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    }
  );
}

function readToken(token: string | null): CancelToken | null {
  if (!token) return null;
  try {
    const data = verifyToken(token) as CancelToken;
    return data?.action === "cancel" && data.siteId && data.eventUID ? data : null;
  } catch {
    return null;
  }
}

function summary(t: CancelToken) {
  const rows = [
    t.service ? `<strong>Service:</strong> ${escapeHtml(t.service)}` : "",
    t.date ? `<strong>Date:</strong> ${escapeHtml(t.date)}${t.time ? ` at ${escapeHtml(t.time)}` : ""}` : "",
    t.customer_name ? `<strong>Client:</strong> ${escapeHtml(t.customer_name)}` : "",
    t.customer_email ? `<strong>Email:</strong> ${escapeHtml(t.customer_email)}` : "",
  ].filter(Boolean);
  return `<div style="margin:18px 0;padding:14px;background:#f3f4f6;border-radius:8px;line-height:1.8;">${rows.join("<br/>")}</div>`;
}

const invalid = () =>
  page("Invalid link", `<p style="color:#4b5563;">This cancellation link is invalid.</p>`, 400);

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("token");
  const t = readToken(raw);
  if (!t || !raw) return invalid();

  return page(
    "Cancel this appointment?",
    `${summary(t)}
<p style="color:#4b5563;line-height:1.6;">The time becomes bookable again on your website and the client's reminder email is stopped.</p>
<form method="POST" action="/api/booking/cancel">
  <input type="hidden" name="token" value="${escapeHtml(raw)}" />
  <button type="submit" style="padding:12px 18px;background:#dc2626;color:#fff;border:0;border-radius:8px;font-weight:600;font-size:15px;cursor:pointer;">Cancel appointment</button>
</form>`
  );
}

async function cancelScheduledEmail(id: string | null | undefined) {
  if (!id) return;
  const { error } = await resend.emails.cancel(id);
  // Already sent emails can't be cancelled; that's fine.
  if (error) console.warn("Could not cancel scheduled email", id, error.message);
}

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const raw = String(form?.get("token") ?? "");
  const t = readToken(raw);
  if (!t) return invalid();

  const { data: appointment, error } = await supabase
    .from("booking_appointments")
    // "*": leave_resend_id only exists after supabase/mobile_services.sql.
    .select("*")
    .eq("event_uid", t.eventUID)
    .eq("site_id", t.siteId)
    .maybeSingle();

  if (error) {
    console.error("Cancel lookup failed:", error);
    return page("Something went wrong", `<p style="color:#4b5563;">Please try again in a minute.</p>`, 500);
  }

  if (!appointment) {
    return page(
      "Already cancelled",
      `${summary(t)}<p style="color:#4b5563;">This appointment isn't on your calendar any more, so its time is already open.</p>`
    );
  }

  await cancelScheduledEmail(appointment.reminder_resend_id);
  await cancelScheduledEmail(appointment.review_resend_id);
  await cancelScheduledEmail(appointment.leave_resend_id ?? null); // mobile "time to leave"
  await cancelSmsReminder(appointment).catch((e) => console.error("Cancelling text reminder failed:", e));

  // Pet grooming rebook reminder, if any (table may not exist on every setup).
  const { data: rebook } = await supabase
    .from("booking_rebook_reminders")
    .select("resend_id")
    .eq("event_uid", t.eventUID)
    .maybeSingle();
  if (rebook) {
    await cancelScheduledEmail(rebook.resend_id);
    await supabase.from("booking_rebook_reminders").delete().eq("event_uid", t.eventUID);
  }

  const { error: deleteError } = await supabase
    .from("booking_appointments")
    .delete()
    .eq("event_uid", t.eventUID)
    .eq("site_id", t.siteId);

  if (deleteError) {
    console.error("Cancel delete failed:", deleteError);
    return page("Something went wrong", `<p style="color:#4b5563;">Please try again in a minute.</p>`, 500);
  }

  // Fill the gap: email people on the waitlist for that day (best-effort).
  let waitlistNotified = 0;
  if (t.date && t.time) {
    try {
      const business = await loadBusiness(t.siteId);
      if (business) {
        waitlistNotified = await notifyWaitlist(t.siteId, business, {
          date: String(t.date).slice(0, 10),
          time: String(t.time).slice(0, 5),
          service: t.service ?? null,
        });
      }
    } catch (error) {
      console.error("Waitlist notify failed:", error);
    }
  }

  const when = [t.date, t.time && `at ${t.time}`].filter(Boolean).join(" ");
  const mailto = t.customer_email
    ? `mailto:${encodeURIComponent(t.customer_email)}?subject=${encodeURIComponent(
        `Appointment cancelled${when ? ` – ${when}` : ""}`
      )}&body=${encodeURIComponent(
        `Hi${t.customer_name ? ` ${t.customer_name}` : ""},\n\nI'm sorry, I need to cancel your ${t.service || "appointment"}${when ? ` on ${when}` : ""}. You're welcome to book a new time on my booking page.\n\nThank you,`
      )}`
    : "";

  return page(
    "Appointment cancelled",
    `${summary(t)}
<p style="color:#4b5563;line-height:1.6;">The time is open again on your booking page, and the client's scheduled reminder was stopped.</p>
${waitlistNotified ? `<p style="color:#047857;line-height:1.6;">We emailed ${waitlistNotified} ${waitlistNotified === 1 ? "person" : "people"} on your waitlist about this time.</p>` : ""}
${
  mailto
    ? `<p style="margin-top:20px;"><a href="${escapeHtml(mailto)}" style="display:inline-block;padding:11px 18px;background:#111827;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Email the client</a></p>
<p style="font-size:13px;color:#6b7280;">The client isn't notified automatically. This opens an email you can edit and send.</p>`
    : ""
}`
  );
}

