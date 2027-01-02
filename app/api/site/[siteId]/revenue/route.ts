export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { addAdjustment, removeAdjustment, revenueReport, type Period } from "@/app/lib/revenue";
import { addExpense, removeExpense, stopExpense } from "@/app/lib/expenses";
import { provinceOf } from "@/app/lib/canadaTax";
import { cleanRates, placeOf } from "@/app/lib/salesTaxSimple";
import { getSupabase } from "@/app/lib/supabase";

/*
 * Editor → 💰 Earnings (app/lib/revenue.ts). Edit token + owner session
 * (emailed code), Pro, like Clients and Upcoming.
 *
 * GET  ?period=week|month|year
 * POST { action: "add", date, amount, note? }   amount < 0 subtracts
 * POST { action: "remove", id }
 * POST { action: "expense-add", date, amount, category, note?, repeat?, gstPaid?, qstPaid? }
 * POST { action: "expense-stop", id, lastDay }   monthly: stop after lastDay
 * POST { action: "expense-remove", id }
 * POST { action: "settings", setAsidePercent?, province?, taxPlace?, taxRates? (null: the place's), pricesIncludeTax? (null: usual), taxMode? }
 *      saved in sites.data.accounting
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
    if (body?.action === "expense-add") {
      await addExpense(siteId, body);
      return NextResponse.json({ ok: true }, { headers: noStore });
    }
    if (body?.action === "expense-stop") {
      await stopExpense(siteId, String(body.id ?? ""), String(body.lastDay ?? ""));
      return NextResponse.json({ ok: true }, { headers: noStore });
    }
    if (body?.action === "expense-remove") {
      await removeExpense(siteId, String(body.id ?? ""));
      return NextResponse.json({ ok: true }, { headers: noStore });
    }
    if (body?.action === "settings") {
      await saveSettings(siteId, body);
      return NextResponse.json({ ok: true }, { headers: noStore });
    }
    return NextResponse.json({ error: "Bad request." }, { status: 400, headers: noStore });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Couldn't save." }, { status: 400, headers: noStore });
  }
}

/* Earnings settings: written straight into the stored site (the editor never overwrites them). */
async function saveSettings(siteId: string, body: Record<string, unknown>) {
  const db = getSupabase();
  const { data: site, error } = await db.from("sites").select("data").eq("site_id", siteId).single();
  if (error || !site) throw new Error("Site not found.");
  const data = site.data as CustomerConfig;
  const accounting = { ...(data.accounting ?? {}) };
  if ("setAsidePercent" in body) {
    const p = Math.round(Number(body.setAsidePercent));
    if (!Number.isFinite(p) || p < 0 || p > 60) throw new Error("Choose a percentage from 0 to 60.");
    accounting.setAsidePercent = p;
  }
  if ("province" in body) {
    if (body.province === null || body.province === "") delete accounting.province;
    else if (provinceOf(body.province)) accounting.province = String(body.province);
    else throw new Error("Choose your province.");
  }
  if ("taxPlace" in body) {
    if (!placeOf(body.taxPlace)) throw new Error("Choose where you're based.");
    if (accounting.taxPlace !== body.taxPlace) delete accounting.taxRates; // a new place starts from its own rates
    accounting.taxPlace = String(body.taxPlace);
    accounting.taxManual = true; // choosing a place is manual mode
  }
  if ("taxRates" in body) {
    if (body.taxRates === null) delete accounting.taxRates;
    else {
      const rates = cleanRates(body.taxRates);
      if (!rates) throw new Error("Enter each rate as a percentage from 0 to 30.");
      accounting.taxRates = rates;
      accounting.taxManual = true; // own rates are manual mode
    }
  }
  if ("pricesIncludeTax" in body) {
    if (body.pricesIncludeTax === null) delete accounting.pricesIncludeTax;
    else accounting.pricesIncludeTax = body.pricesIncludeTax === true;
  }
  if ("taxMode" in body) accounting.taxMode = body.taxMode === "invoices" ? "invoices" : "simple";
  // Automatic (from Contact info) or manual; a manual place and rates are kept for switching back.
  if ("taxManual" in body) {
    accounting.taxManual = body.taxManual === true;
    if (accounting.taxManual && !placeOf(accounting.taxPlace) && placeOf(body.taxPlace ?? body.startPlace)) accounting.taxPlace = String(body.taxPlace ?? body.startPlace);
  }
  const { error: saveError } = await db.from("sites").update({ data: { ...data, accounting } }).eq("site_id", siteId);
  if (saveError) throw new Error("Couldn't save.");
}
