export const runtime = "nodejs";

import { escapeHtml, formatDate, formatTime, themeFor } from "@/app/lib/email/template";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { clientLanguage, langDir, pick } from "@/app/lib/i18n";
import { linkPages } from "@/app/lib/i18n/text/linkPages";

import { currencySymbol } from "@/app/lib/servicePrice";
import { linesTotal, type ShopLine } from "@/app/lib/shop";
import { confirmAddToVisit, loadShopConfirm } from "@/app/lib/shopOrders";

/*
 * The link in "Add these items to your next groom?". GET shows the items
 * and a button (email scanners open links, so a GET never adds anything);
 * POST adds them to the appointment and tells the groomer.
 */

function page(customer: CustomerConfig | null | undefined, title: string, body: string, status = 200) {
  const accent = customer ? themeFor(customer).accent : "#4f46e5";
  const business = customer?.businessName || "SimpleBookMe";
  return new Response(
    `<!DOCTYPE html><html lang="${clientLanguage(customer)}" dir="${langDir(clientLanguage(customer))}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" /><title>${escapeHtml(title)} – ${escapeHtml(business)}</title></head>
<body style="margin:0;padding:32px 16px;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111827">
<main style="max-width:560px;margin:0 auto">
<p style="margin:0 0 12px 6px;font-weight:700">${escapeHtml(business)}</p>
<div style="background:#fff;border:1px solid #e5e7eb;border-top:4px solid ${accent};border-radius:16px;padding:28px">
<h1 style="margin:0 0 12px;font-size:22px">${escapeHtml(title)}</h1>${body}</div></main></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}

function itemsTable(customer: CustomerConfig, items: ShopLine[]) {
  const sym = currencySymbol(customer);
  const fmt = (n: number) => `${sym}${Number.isInteger(n) ? n : n.toFixed(2)}`;
  const rows = [...items.map((l) => [`🛍 ${l.qty > 1 ? `${l.qty} × ` : ""}${l.name}`, fmt(l.total)]), [pick(linkPages, customer).rowTotal, fmt(linesTotal(items))]]
    .map(
      ([k, v], i, all) =>
        `<tr><td style="padding:10px 14px;border-top:1px solid #eef0f3;${i === all.length - 1 ? "font-weight:700" : ""}">${escapeHtml(k)}</td><td style="padding:10px 14px;border-top:1px solid #eef0f3;text-align:end;font-weight:600">${escapeHtml(v)}</td></tr>`
    )
    .join("");
  return `<table style="width:100%;margin-top:12px;border:1px solid #e5e7eb;border-radius:10px;border-collapse:separate;border-spacing:0;background:#fafafb;font-size:15px">${rows}</table>`;
}

const note = (text: string, ok = false) =>
  `<p style="padding:14px 16px;border-radius:10px;background:${ok ? "#ecfdf5" : "#f3f4f6"};color:${ok ? "#065f46" : "#374151"};line-height:1.6">${escapeHtml(text)}</p>`;

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("t");
  const loaded = await loadShopConfirm(token).catch(() => null);
  if (!loaded || !token) return page(null, "This link isn't valid", note("Please contact the business directly."), 400);
  const { customer, row, items, when } = loaded;
  const lang = clientLanguage(customer);
  const t = pick(linkPages, lang);
  if (!row || !when || new Date(String(row.appointment_at)).getTime() <= Date.now()) {
    return page(customer, t.passedTitle, note(t.passedText));
  }
  const accent = themeFor(customer).accent;
  return page(
    customer,
    t.shopTitle,
    `<p style="line-height:1.6;color:#374151">${escapeHtml(t.shopFor(String(row.service ?? t.appointment), t.at(formatDate(when.date, lang), formatTime(when.time, lang)), customer.businessName || t.yourGroomer))}</p>
${itemsTable(customer, items)}
<form method="post" style="margin-top:18px"><input type="hidden" name="t" value="${escapeHtml(token)}" />
<button type="submit" style="width:100%;padding:14px 18px;border:0;border-radius:12px;background:${accent};color:#fff;font-size:16px;font-weight:700;cursor:pointer">${escapeHtml(t.shopYes)}</button></form>`
  );
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  try {
    const result = await confirmAddToVisit(String(form?.get("t") ?? ""));
    if (result.status === "invalid") return page(null, "This link isn't valid", note("Please contact the business directly."), 400);
    if (result.status === "gone") {
      const t0 = pick(linkPages, result.customer);
      return page(result.customer, t0.passedTitle, note(t0.passedText));
    }
    const { customer, when, items } = result;
    const lang = clientLanguage(customer);
    const t = pick(linkPages, lang);
    return page(
      customer,
      result.status === "already" ? t.alreadyAdded : t.added,
      `${note(t.willBring(customer.businessName || t.yourGroomer, t.at(formatDate(when.date, lang), formatTime(when.time, lang))), true)}${itemsTable(customer, items)}`
    );
  } catch (error) {
    console.error("Shop confirm failed:", error);
    return page(null, "Something went wrong", note("Please try again in a minute, or contact the business."), 500);
  }
}
