export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { addAdjustment, removeAdjustment, revenueReport, type Period } from "@/app/lib/revenue";

/*
 * Editor → 💰 Earnings (app/lib/revenue.ts). Edit token + owner session
 * (emailed code), Pro, like Clients and Upcoming.
 *
 * GET  ?period=week|month|year
 * POST { action: "add", date, amount, note? }   amount < 0 subtracts
 * POST { action: "remove", id }
 */
const noStore = { "Cache-Control": "no-store" };

async function access(request: Request, siteId: string): Promise<{ customer: CustomerConfig } | NextResponse> {
  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });
  const notPro = await requirePro(siteId, site.data, "clients");
  if (notPro) return NextResponse.json(notPro, { status: 402, headers: noStore });
  let verified = false;
  try {
    verified = await ownerCanAccess(siteId);
  } catch (error) {
    console.error("Owner session check failed:", error);
  }
  if (!verified) return NextResponse.json({ error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" }, { status: 401, headers: noStore });
  return { customer: site.data as CustomerConfig };
}

export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const a = await access(request, siteId);
  if (a instanceof NextResponse) return a;
  const p = new URL(request.url).searchParams.get("period");
  const period: Period = p === "week" || p === "year" ? p : "month";
  try {
    return NextResponse.json(await revenueReport(siteId, a.customer, period), { headers: noStore });
  } catch (error) {
    console.error("Earnings failed:", error);
    return NextResponse.json({ error: "Couldn't load your earnings. Please try again." }, { status: 500, headers: noStore });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const a = await access(request, siteId);
  if (a instanceof NextResponse) return a;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  try {
    if (body?.action === "add") {
      await addAdjustment(siteId, { date: String(body.date ?? ""), amount: Number(body.amount), note: typeof body.note === "string" ? body.note : undefined });
      return NextResponse.json({ ok: true }, { headers: noStore });
    }
    if (body?.action === "remove") {
      await removeAdjustment(siteId, String(body.id ?? ""));
      return NextResponse.json({ ok: true }, { headers: noStore });
    }
    return NextResponse.json({ error: "Bad request." }, { status: 400, headers: noStore });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Couldn't save." }, { status: 400, headers: noStore });
  }
}
