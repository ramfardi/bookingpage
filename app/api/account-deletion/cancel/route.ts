export const runtime = "nodejs";

import { cancelDeletion, siteFromCancelToken } from "@/app/lib/accountDeletion";

/*
 * GET /api/account-deletion/cancel?t=...  (link in the "will be deleted" email)
 * Keeps the account. Safe to click twice.
 */
function page(title: string, text: string, status = 200) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title></head>` +
      `<body style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#f9fafb;margin:0;padding:48px 16px">` +
      `<main style="max-width:480px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:28px">` +
      `<h1 style="font-size:22px;margin:0 0 12px">${esc(title)}</h1><p style="color:#374151;line-height:1.5">${esc(text)}</p>` +
      `<p><a href="https://simplebookme.com" style="color:#4f46e5">SimpleBookMe</a></p></main></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}

export async function GET(request: Request) {
  const siteId = siteFromCancelToken(new URL(request.url).searchParams.get("t") ?? "");
  if (!siteId) return page("This link doesn't work", "Open your editor and use Account & data to keep your account.", 400);
  try {
    await cancelDeletion(siteId);
    return page("Your account is safe", "Deletion is cancelled. Your website, bookings and clients stay exactly as they were.");
  } catch (error) {
    console.error("Cancel deletion failed:", error);
    return page("Something went wrong", "Please try again, or open your editor and use Account & data.", 500);
  }
}
