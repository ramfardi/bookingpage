export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { ClockError, listShifts, removeShift, saveShift } from "@/app/lib/timeClock";

/*
 * Team tab → Hours (app/lib/timeClock.ts). Edit token + owner session,
 * like Earnings. Works with clock in/out off too (TIME_CLOCK): the owner
 * then enters hourly groomers' hours by hand. Needs supabase/time_clock.sql.
 *
 * GET  ?from=YYYY-MM-DD&to=YYYY-MM-DD   shifts in that range + any still open
 * POST { action: "save", shift: { id?, staffId, date, inTime, outDate?, outTime?, note? } }
 * POST { action: "remove", id, note? }
 */
const noStore = { "Cache-Control": "no-store" };

async function ownerSite(request: Request, siteId: string): Promise<{ customer: CustomerConfig } | NextResponse> {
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
  if (!verified) {
    return NextResponse.json({ error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" }, { status: 401, headers: noStore });
  }
  return { customer: site.data as CustomerConfig };
}

function failed(error: unknown) {
  if (error instanceof ClockError) return NextResponse.json({ error: error.message }, { status: 400, headers: noStore });
  if (error instanceof Error && /staff_time_entries/.test(error.message) && /exist|relation|schema/i.test(error.message)) {
    return NextResponse.json({ error: "Run supabase/time_clock.sql in Supabase to add hours." }, { status: 500, headers: noStore });
  }
  console.error("Time clock failed:", error);
  return NextResponse.json({ error: "Couldn't load hours. Please try again." }, { status: 500, headers: noStore });
}

export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const access = await ownerSite(request, siteId);
  if (access instanceof NextResponse) return access;

  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  if (Date.parse(to) - Date.parse(from) > 370 * 86_400_000) {
    return NextResponse.json({ error: "Choose up to one year at a time." }, { status: 400, headers: noStore });
  }
  try {
    return NextResponse.json({ shifts: await listShifts(siteId, access.customer, from, to) }, { headers: noStore });
  } catch (error) {
    return failed(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const access = await ownerSite(request, siteId);
  if (access instanceof NextResponse) return access;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const str = (v: unknown, max = 40) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  try {
    if (body?.action === "save" && body.shift && typeof body.shift === "object") {
      const s = body.shift as Record<string, unknown>;
      await saveShift(siteId, access.customer, {
        id: str(s.id, 60) || undefined,
        staffId: str(s.staffId),
        date: str(s.date, 10),
        inTime: str(s.inTime, 5),
        outDate: str(s.outDate, 10) || null,
        outTime: str(s.outTime, 5) || null,
        note: str(s.note, 300),
      });
      return NextResponse.json({ ok: true }, { headers: noStore });
    }
    if (body?.action === "remove" && str(body.id, 60)) {
      await removeShift(siteId, str(body.id, 60), str(body.note, 300));
      return NextResponse.json({ ok: true }, { headers: noStore });
    }
    return NextResponse.json({ error: "Bad request." }, { status: 400, headers: noStore });
  } catch (error) {
    return failed(error);
  }
}
