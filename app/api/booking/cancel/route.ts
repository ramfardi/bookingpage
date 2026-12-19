export const runtime = "nodejs";

import { verifyToken } from "@/app/lib/bookingTokens";
import { cancelAppointment, loadAppointment } from "@/app/lib/cancellation";

/*
 * Owner cancels a confirmed appointment from the link in their
 * confirmation email (or in a client's cancellation request).
 *
 * GET  shows the appointment, an "Email the client" option and a
 *      "Cancel appointment" button. (Email scanners open links
 *      automatically, so a GET never cancels.)
 * POST cancels everything (app/lib/cancellation.ts): the time is bookable
 *      again, scheduled emails and texts stop, the waitlist hears about
 *      the opening, and the client is emailed if the owner chose that.
 */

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

function summary(t: CancelToken, extra = "") {
  const rows = [
    t.service ? `<strong>Service:</strong> ${escapeHtml(t.service)}` : "",
    t.date ? `<strong>Date:</strong> ${escapeHtml(t.date)}${t.time ? ` at ${escapeHtml(t.time)}` : ""}` : "",
    t.customer_name ? `<strong>Client:</strong> ${escapeHtml(t.customer_name)}` : "",
    t.customer_email ? `<strong>Email:</strong> ${escapeHtml(t.customer_email)}` : "",
    extra,
  ].filter(Boolean);
  return `<div style="margin:18px 0;padding:14px;background:#f3f4f6;border-radius:8px;line-height:1.8;">${rows.join("<br/>")}</div>`;
}

const invalid = () =>
  page("Invalid link", `<p style="color:#4b5563;">This cancellation link is invalid.</p>`, 400);

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("token");
  const t = readToken(raw);
  if (!t || !raw) return invalid();

  const row = await loadAppointment(t.siteId, t.eventUID).catch(() => null);
  if (!row) {
    return page(
      "Already cancelled",
      `${summary(t)}<p style="color:#4b5563;">This appointment isn't on your calendar any more, so its time is already open.</p>`
    );
  }
  const requested = row.cancel_requested_at
    ? `<strong style="color:#b45309;">The client asked to cancel</strong>${
        row.cancel_request_note ? `: “${escapeHtml(String(row.cancel_request_note))}”` : ""
      }`
    : "";

  return page(
    "Cancel this appointment?",
    `${summary(t, requested)}
<p style="color:#4b5563;line-height:1.6;">The time becomes bookable again on your website, and the client's reminders stop.</p>
<form method="POST" action="/api/booking/cancel">
  <input type="hidden" name="token" value="${escapeHtml(raw)}" />
  <label style="display:flex;gap:10px;align-items:flex-start;margin:14px 0;font-size:15px;line-height:1.5;">
    <input type="checkbox" name="notify" value="1" checked style="margin-top:4px;width:18px;height:18px;" />
    <span>Email the client that it's cancelled</span>
  </label>
  <textarea name="message" rows="3" maxlength="1000" placeholder="Optional message to the client, e.g. Sorry, the van is in the shop that day."
    style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #d1d5db;border-radius:8px;font:inherit;font-size:14px;margin-bottom:14px;"></textarea>
  <button type="submit" style="padding:12px 18px;background:#dc2626;color:#fff;border:0;border-radius:8px;font-weight:600;font-size:15px;cursor:pointer;">Cancel appointment</button>
</form>`
  );
}

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const raw = String(form?.get("token") ?? "");
  const t = readToken(raw);
  if (!t) return invalid();

  let result;
  try {
    const row = await loadAppointment(t.siteId, t.eventUID);
    result = await cancelAppointment(t.siteId, t.eventUID, {
      by: row?.cancel_requested_at ? "client" : "owner",
      notifyClient: form?.get("notify") === "1",
      message: String(form?.get("message") ?? "").trim().slice(0, 1000) || null,
    });
  } catch (error) {
    console.error("Cancel failed:", error);
    return page("Something went wrong", `<p style="color:#4b5563;">Please try again in a minute.</p>`, 500);
  }

  if (result.status === "not_found") {
    return page(
      "Already cancelled",
      `${summary(t)}<p style="color:#4b5563;">This appointment isn't on your calendar any more, so its time is already open.</p>`
    );
  }

  return page(
    "Appointment cancelled",
    `${summary(t)}
<p style="color:#4b5563;line-height:1.6;">The time is open again on your booking page, and the client's reminders were stopped.</p>
${result.clientEmailed ? `<p style="color:#047857;line-height:1.6;">✓ We emailed the client that it's cancelled.</p>` : ""}
${
  result.waitlistNotified
    ? `<p style="color:#047857;line-height:1.6;">We emailed ${result.waitlistNotified} ${result.waitlistNotified === 1 ? "person" : "people"} on your waitlist about this time.</p>`
    : ""
}`
  );
}
