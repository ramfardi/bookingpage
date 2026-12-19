export const runtime = "nodejs";

import { escapeHtml, formatDate, formatTime, themeFor } from "@/app/lib/email/template";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { activeDeposit } from "@/app/lib/deposit";
import {
  loadAppointment,
  loadSite,
  localWhen,
  readCancelRequestToken,
  requestCancellation,
} from "@/app/lib/cancellation";

/*
 * Client: "Need to cancel?" link in their confirmation and reminder emails.
 * GET shows the appointment and a form (a click never cancels by itself);
 * POST sends the request to the groomer, who approves it with one tap.
 */

function page(opts: {
  customer?: CustomerConfig | null;
  title: string;
  body: string;
  status?: number;
}) {
  const accent = opts.customer ? themeFor(opts.customer).accent : "#4f46e5";
  const business = opts.customer?.businessName || "SimpleBookMe";
  const contact = [opts.customer?.contact?.phone, opts.customer?.contact?.email]
    .filter(Boolean)
    .map((v) => escapeHtml(String(v)))
    .join(" · ");
  return new Response(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" /><title>${escapeHtml(opts.title)} – ${escapeHtml(business)}</title></head>
<body style="margin:0;padding:32px 16px;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111827">
<main style="max-width:560px;margin:0 auto">
<p style="margin:0 0 12px 6px;font-weight:700">${escapeHtml(business)}</p>
<div style="background:#fff;border:1px solid #e5e7eb;border-top:4px solid ${accent};border-radius:16px;padding:28px">
<h1 style="margin:0 0 12px;font-size:22px">${escapeHtml(opts.title)}</h1>
${opts.body}
${contact ? `<p style="margin-top:22px;font-size:13px;color:#6b7280">Questions? ${contact}</p>` : ""}
</div></main></body></html>`,
    { status: opts.status ?? 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}

const note = (text: string, tone: "info" | "success" | "warning" = "info") => {
  const [bg, fg] = { info: ["#f3f4f6", "#374151"], success: ["#ecfdf5", "#065f46"], warning: ["#fffbeb", "#92400e"] }[tone];
  return `<div style="padding:14px 16px;border-radius:10px;background:${bg};color:${fg};line-height:1.6;margin:14px 0">${escapeHtml(text)}</div>`;
};

function details(rows: [string, string | null | undefined][]) {
  const trs = rows
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:10px 14px;color:#6b7280;width:36%;border-top:1px solid #eef0f3">${escapeHtml(k)}</td><td style="padding:10px 14px;font-weight:600;border-top:1px solid #eef0f3">${escapeHtml(String(v))}</td></tr>`
    )
    .join("");
  return `<table style="width:100%;margin-top:6px;border:1px solid #e5e7eb;border-radius:10px;border-collapse:separate;border-spacing:0;background:#fafafb;font-size:15px">${trs}</table>`;
}

const invalid = () =>
  page({ title: "This link isn't valid", body: note("The link may be incomplete. Please contact the business directly.", "warning"), status: 400 });

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("t");
  const ids = readCancelRequestToken(token);
  if (!ids || !token) return invalid();

  const [row, customer] = await Promise.all([
    loadAppointment(ids.siteId, ids.eventUID).catch(() => null),
    loadSite(ids.siteId).catch(() => null),
  ]);
  if (!customer) return invalid();
  if (!row) {
    return page({ customer, title: "This appointment is cancelled", body: note("It's no longer on the calendar. Nothing else to do.", "info") });
  }

  const when = localWhen(row, customer);
  const table = details([
    ["Pet", row.pet_name as string | null],
    ["Service", String(row.service ?? "")],
    ["Date", formatDate(when.date)],
    ["Time", formatTime(when.time)],
  ]);

  if (new Date(row.appointment_at).getTime() <= Date.now()) {
    return page({ customer, title: "This appointment has already started", body: `${table}${note("Please contact the business directly.", "info")}` });
  }
  if (row.cancel_requested_at) {
    return page({
      customer,
      title: "Cancellation already requested",
      body: `${table}${note(`${customer.businessName || "The business"} has your request and will confirm by email.`, "info")}`,
    });
  }

  const deposit = activeDeposit(customer);
  const accent = themeFor(customer).accent;
  return page({
    customer,
    title: "Cancel your appointment?",
    body: `${table}
${deposit && row.deposit_paid ? note(`About your deposit: ${deposit.policy || "refunds follow the business's policy."}`, "warning") : ""}
<form method="post" style="margin-top:18px">
  <input type="hidden" name="t" value="${escapeHtml(token)}" />
  <label style="display:block;font-size:14px;color:#374151;margin-bottom:6px">Reason (optional)</label>
  <textarea name="reason" rows="3" maxlength="1000" placeholder="e.g. We'll be away that week."
    style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #d1d5db;border-radius:10px;font:inherit;font-size:15px"></textarea>
  <button type="submit" style="margin-top:14px;width:100%;padding:14px 18px;border:0;border-radius:12px;background:${accent};color:#fff;font-size:16px;font-weight:700;cursor:pointer">Send cancellation request</button>
</form>
<p style="margin-top:12px;font-size:13px;color:#6b7280">${escapeHtml(customer.businessName || "The business")} confirms cancellations. You'll get an email once it's done.</p>`,
  });
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const token = String(form?.get("t") ?? "");
  const ids = readCancelRequestToken(token);
  if (!ids) return invalid();

  let result;
  try {
    result = await requestCancellation(ids.siteId, ids.eventUID, String(form?.get("reason") ?? ""));
  } catch (e) {
    console.error("Cancel request failed:", e);
    return page({ title: "Something went wrong", body: note("Your request couldn't be sent. Please try again, or contact the business.", "warning"), status: 500 });
  }
  if (result.status === "not_found") {
    const customer = await loadSite(ids.siteId).catch(() => null);
    return page({ customer, title: "This appointment is cancelled", body: note("It's no longer on the calendar. Nothing else to do.", "info") });
  }
  const business = result.customer.businessName || "The business";
  if (result.status === "past") {
    return page({ customer: result.customer, title: "This appointment has already started", body: note("Please contact the business directly.", "info") });
  }
  return page({
    customer: result.customer,
    title: result.status === "already" ? "Cancellation already requested" : "Request sent",
    body: note(
      `${business} has your request to cancel ${formatDate(result.when.date)} at ${formatTime(result.when.time)}. You'll get an email once it's cancelled.`,
      "success"
    ),
  });
}
