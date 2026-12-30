export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ProPlusRequestError, readProplusLink, requestProPlus, type ProPlusTeam } from "@/app/lib/proplusRequest";

/*
 * "Ask for Pro Plus" (app/lib/proplusRequest.ts):
 *   POST { siteId, team? }  (header: edit token)   from setup / Billing
 *   GET  ?t=<signed link>                         one tap from the welcome email
 * team: "forward" ($5 seats) | "reply" ($8 seats) | missing (solo).
 */
const noStore = { "Cache-Control": "no-store" };
const cleanTeam = (v: unknown): ProPlusTeam => (v === "forward" || v === "reply" ? v : null);

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { siteId?: string; team?: string } | null;
  const siteId = String(body?.siteId ?? "").trim().slice(0, 100);
  const site = siteId ? await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER)) : null;
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });
  try {
    await requestProPlus(siteId, cleanTeam(body?.team), "editor");
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) {
    if (error instanceof ProPlusRequestError) return NextResponse.json({ error: error.message, code: error.code }, { status: error.status, headers: noStore });
    console.error("Pro Plus request failed:", error);
    return NextResponse.json({ error: "Couldn't send your request. Please try again." }, { status: 500, headers: noStore });
  }
}

const page = (title: string, text: string, status = 200) =>
  new NextResponse(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;max-width:34rem;margin:4rem auto;padding:0 1rem;color:#111827"><h1 style="font-size:1.4rem">${title}</h1><p style="line-height:1.6">${text}</p><p><a href="https://simplebookme.com" style="color:#4f46e5">simplebookme.com</a></p></body></html>`,
    { status, headers: { ...noStore, "Content-Type": "text/html; charset=utf-8" } }
  );

export async function GET(request: Request) {
  const link = readProplusLink(new URL(request.url).searchParams.get("t") ?? "");
  if (!link) return page("This link doesn't work", "Please open Subscription in your editor and tap “Activate Pro Plus”, or email support@simplebookme.com.", 400);
  try {
    await requestProPlus(link.siteId, link.team, "welcome email");
    return page("✓ Request sent", "Thanks! We'll switch on Pro Plus for you, usually within one business day, and email you when it's ready.");
  } catch (error) {
    const msg = error instanceof ProPlusRequestError ? error.message : "Couldn't send your request. Please try again, or email support@simplebookme.com.";
    return page("We couldn't send it", msg.replace(/</g, "&lt;"), 400);
  }
}
