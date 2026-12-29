export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";

import { resolveShortLink } from "@/app/lib/shortLinks";

/*
 * GET /l/{code}: a short link from a text (app/lib/shortLinks.ts) ->
 * the long simplebookme.com link it stands for. Unknown or expired: a
 * short page saying so.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const url = await resolveShortLink(code).catch(() => null);
  if (url) return NextResponse.redirect(url, 302);
  return new NextResponse(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Link expired</title></head><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem;color:#111827"><h1 style="font-size:1.25rem">This link has expired</h1><p>Please reply to the text or contact your groomer directly.</p></body></html>`,
    { status: 404, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}
