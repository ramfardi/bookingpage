export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { completeDrafts, loadDraft, saveDraft } from "@/app/lib/setupDrafts";

/*
 * /setup "Save and finish later" (app/lib/setupDrafts.ts)
 *   POST { token?, email, step, industry, data }  -> { token, emailed }
 *   POST { action: "complete", token }            -> closes the draft
 *   GET  ?token=...                               -> { data, step, industry }
 */

const hits = new Map<string, { count: number; ts: number }>();
function limited(ip: string, limit = 10, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now - rec.ts > windowMs) {
    hits.set(ip, { count: 1, ts: now });
    if (hits.size > 5000) hits.delete(hits.keys().next().value as string);
    return false;
  }
  rec.count += 1;
  return rec.count > limit;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (limited(ip)) return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  try {
    if (body.action === "complete") {
      await completeDrafts({ token: String(body.token ?? "") });
      return NextResponse.json({ ok: true });
    }
    const result = await saveDraft(body);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ token: result.token, emailed: result.emailed });
  } catch (e) {
    console.error("Setup draft error:", e);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  try {
    const draft = await loadDraft(token);
    if (!draft) return NextResponse.json({ error: "This link has expired or doesn't exist." }, { status: 404 });
    if (draft.done) return NextResponse.json({ done: true });
    return NextResponse.json(draft, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("Setup draft load error:", e);
    return NextResponse.json({ error: "Couldn't load your setup." }, { status: 500 });
  }
}
