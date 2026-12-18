export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro, withEntitlements } from "@/app/lib/plan";
import { startSeries, stopSeries } from "@/app/lib/recurring";

/*
 * POST /api/site/{siteId}/recurring
 *   { action: "start", eventUID, weeks }               repeat this appointment
 *   { action: "stop", seriesId, cancelFuture: boolean } stop repeating
 * Edit token + owner session + Pro.
 */
export async function POST(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const noStore = { "Cache-Control": "no-store" };

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });

  let verified = false;
  try {
    verified = await ownerCanAccess(siteId);
  } catch (error) {
    console.error("Owner session check failed:", error);
  }
  if (!verified) {
    return NextResponse.json(
      { error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" },
      { status: 401, headers: noStore }
    );
  }

  const notPro = await requirePro(siteId, site.data, "upcoming");
  if (notPro) return NextResponse.json(notPro, { status: 402, headers: noStore });

  const body = await request.json().catch(() => null);
  try {
    if (body?.action === "start") {
      const customer = await withEntitlements(siteId, site.data);
      const r = await startSeries(siteId, customer, String(body.eventUID ?? ""), Math.round(Number(body.weeks)));
      return NextResponse.json({ ok: true, seriesId: r.series.id, created: r.created, skipped: r.skipped }, { headers: noStore });
    }
    if (body?.action === "stop") {
      const r = await stopSeries(siteId, String(body.seriesId ?? ""), body.cancelFuture === true);
      return NextResponse.json({ ok: true, ...r }, { headers: noStore });
    }
    return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Recurring failed:", message);
    const friendly = /not found|already repeats|Choose how often/.test(message);
    const missing = /appointment_series|series_id|does not exist/i.test(message);
    return NextResponse.json(
      {
        error: friendly
          ? message
          : missing
            ? "Repeat appointments aren't set up yet (run supabase/phase3.sql)."
            : "Something went wrong. Please try again.",
      },
      { status: friendly ? 400 : 500, headers: noStore }
    );
  }
}
