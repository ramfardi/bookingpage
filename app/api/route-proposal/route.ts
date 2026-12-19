export const runtime = "nodejs";

import { escapeHtml, formatDate, formatTime, themeFor } from "@/app/lib/email/template";
import {
  RouteError,
  answerProposal,
  loadProposal,
  proposalIdFromToken,
  type AnswerOutcome,
  type ProposalView,
} from "@/app/lib/routeProposals";

/*
 * The page a client opens from a "could we move your appointment?" email.
 * GET only shows the question (email scanners open links, so a click never
 * answers by itself); the buttons POST the answer.
 */

type Tone = "success" | "info" | "warning";

function page(opts: {
  view?: ProposalView | null;
  title: string;
  message: string;
  tone?: Tone;
  form?: { token: string; preferred: "accept" | "keep" | null };
  status?: number;
}) {
  const customer = opts.view?.customer;
  const accent = customer ? themeFor(customer).accent : "#4f46e5";
  const business = customer?.businessName || "SimpleBookMe";
  const p = opts.view?.proposal;
  const date = opts.view?.plan.plan_date;
  const toneColors = { success: ["#ecfdf5", "#065f46"], info: ["#f3f4f6", "#374151"], warning: ["#fffbeb", "#92400e"] }[
    opts.tone ?? "info"
  ];

  const rows =
    p && date
      ? [
          ["Pet", p.pet_name],
          ["Service", p.service],
          ["Date", formatDate(date)],
          ["Current time", formatTime(p.old_time)],
          ["Suggested time", formatTime(p.new_time)],
        ]
          .filter(([, v]) => v)
          .map(
            ([k, v]) =>
              `<tr><td style="padding:10px 14px;color:#6b7280;width:40%;border-top:1px solid #eef0f3">${escapeHtml(String(k))}</td><td style="padding:10px 14px;font-weight:600;border-top:1px solid #eef0f3">${escapeHtml(String(v))}</td></tr>`
          )
          .join("")
      : "";

  const button = (choice: "accept" | "keep", label: string, filled: boolean) =>
    `<button name="c" value="${choice}" style="flex:1;min-width:200px;padding:14px 18px;border-radius:12px;font-size:16px;font-weight:700;cursor:pointer;${
      filled ? `background:${accent};color:#fff;border:0;` : "background:#fff;color:#111827;border:1px solid #d1d5db;"
    }">${escapeHtml(label)}</button>`;

  const form =
    opts.form && p
      ? `<form method="post" style="margin-top:22px;display:flex;flex-wrap:wrap;gap:12px">
          <input type="hidden" name="t" value="${escapeHtml(opts.form.token)}" />
          ${button("accept", `Yes, move it to ${formatTime(p.new_time)}`, opts.form.preferred !== "keep")}
          ${button("keep", `Keep ${formatTime(p.old_time)}`, opts.form.preferred === "keep")}
        </form>
        <p style="margin-top:14px;font-size:13px;color:#6b7280">Nothing changes unless you choose "Yes".</p>`
      : "";

  const contact = [customer?.contact?.phone, customer?.contact?.email].filter(Boolean).map((v) => escapeHtml(String(v))).join(" · ");

  return new Response(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" /><title>${escapeHtml(opts.title)} – ${escapeHtml(business)}</title></head>
<body style="margin:0;padding:32px 16px;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111827">
<main style="max-width:560px;margin:0 auto">
<p style="margin:0 0 12px 6px;font-weight:700">${escapeHtml(business)}</p>
<div style="background:#fff;border:1px solid #e5e7eb;border-top:4px solid ${accent};border-radius:16px;padding:28px">
<h1 style="margin:0 0 12px;font-size:22px">${escapeHtml(opts.title)}</h1>
<div style="padding:14px 16px;border-radius:10px;background:${toneColors[0]};color:${toneColors[1]};line-height:1.6">${escapeHtml(opts.message)}</div>
${rows ? `<table style="width:100%;margin-top:18px;border:1px solid #e5e7eb;border-radius:10px;border-collapse:separate;border-spacing:0;background:#fafafb;font-size:15px">${rows}</table>` : ""}
${form}
${contact ? `<p style="margin-top:22px;font-size:13px;color:#6b7280">Questions? ${contact}</p>` : ""}
</div></main></body></html>`,
    { status: opts.status ?? 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}

const invalid = () =>
  page({
    title: "This link isn't valid",
    message: "The link may be incomplete. Please contact the business directly.",
    tone: "warning",
    status: 400,
  });

/* Where a request stands, for a link opened again later. */
function stateMessage(view: ProposalView): { title: string; message: string; tone: Tone } {
  const p = view.proposal;
  const oldT = formatTime(p.old_time);
  const newT = formatTime(p.new_time);
  switch (p.status) {
    case "applied":
      return { title: "Your new time is confirmed", message: `Your appointment is now at ${newT}. Thank you for being flexible!`, tone: "success" };
    case "accepted":
      return {
        title: "Thanks, we got your answer",
        message: `We're confirming the new schedule with other clients and will email you shortly. Until then your appointment stays at ${oldT}.`,
        tone: "info",
      };
    case "declined":
      return { title: "You're keeping your time", message: `Your appointment stays at ${oldT}. Nothing else to do.`, tone: "info" };
    case "expired":
      return { title: "This request has closed", message: `We didn't hear back in time, so your appointment stays at ${oldT}.`, tone: "info" };
    case "failed":
      return { title: "Your appointment stays as it was", message: `${newT} didn't become free in time, so your appointment stays at ${oldT}.`, tone: "info" };
    default:
      return {
        title: "This request is no longer needed",
        message: `The business kept its original plan. Your appointment stays at ${oldT}, unless they told you otherwise.`,
        tone: "info",
      };
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("t");
  const id = proposalIdFromToken(token);
  if (!id || !token) return invalid();

  const view = await loadProposal(id).catch(() => null);
  if (!view) return invalid();

  if (view.proposal.status !== "pending" || view.plan.status !== "active") {
    return page({ view, ...stateMessage(view) });
  }
  const c = url.searchParams.get("c");
  return page({
    view,
    title: "Could we adjust your appointment time?",
    message: `We're planning our route for that day. Would ${formatTime(view.proposal.new_time)} work instead of ${formatTime(
      view.proposal.old_time
    )}?`,
    form: { token, preferred: c === "keep" ? "keep" : c === "accept" ? "accept" : null },
  });
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const token = String(form?.get("t") ?? "");
  const choice = form?.get("c") === "keep" ? "keep" : form?.get("c") === "accept" ? "accept" : null;
  const id = proposalIdFromToken(token);
  if (!id || !choice) return invalid();

  let outcome: AnswerOutcome;
  let view: ProposalView;
  try {
    ({ outcome, view } = await answerProposal(id, choice));
  } catch (e) {
    if (e instanceof RouteError) return invalid();
    console.error("Route proposal answer failed:", e);
    return page({
      title: "Something went wrong",
      message: "Your answer couldn't be saved. Please try again in a minute, or contact the business.",
      tone: "warning",
      status: 500,
    });
  }

  const oldT = formatTime(view.proposal.old_time);
  const newT = formatTime(view.proposal.new_time);
  if (outcome === "moved") {
    return page({ view, title: "Done! Your new time is confirmed", message: `Your appointment is now at ${newT}. We've emailed you the details and updated your reminder.`, tone: "success" });
  }
  if (outcome === "waiting") {
    return page({
      view,
      title: "Thanks! Almost there",
      message: `We're confirming the new schedule with another client. We'll email you as soon as ${newT} is confirmed. Until then your appointment stays at ${oldT}.`,
      tone: "info",
    });
  }
  if (outcome === "changed") {
    return page({ view, title: "This appointment has changed", message: "This appointment was changed or cancelled since we asked. Please contact the business if you have questions.", tone: "warning" });
  }
  if (outcome === "kept") {
    return page({ view, title: "No problem, you're keeping your time", message: `Your appointment stays at ${oldT}. Thank you for letting us know!`, tone: "success" });
  }
  return page({ view, ...stateMessage(view) });
}
