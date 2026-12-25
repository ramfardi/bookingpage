export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import { todayFor } from "@/app/lib/routeDay";
import { firstOptimizableDate } from "@/app/lib/routeOptimize";
import { RouteError, cancelRoutePlan, previewRoute, sendRoutePlan } from "@/app/lib/routeProposals";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { OWNER_STAFF_ID, hasTeam } from "@/app/lib/staff";
import { loadGroomers } from "@/app/lib/staffServer";

/*
 * "Optimize my route" for the editor's Route map (Pro).
 *
 * GET  ?date=YYYY-MM-DD[&keep=uid,uid][&staff=id]  -> the suggestion + any plan already sent
 * POST { action: "send", date, keep, staff? }     -> email the new times to clients
 * (staff: teams optimize one groomer's route; default the owner's)
 * POST { action: "cancel", planId }     -> cancel requests still open
 *
 * Same protection as Route: edit token + owner session (emailed code).
 */

const noStore = { "Cache-Control": "no-store" };
const DATE = /^\d{4}-\d{2}-\d{2}$/;

async function guard(request: Request, siteId: string) {
  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return { error: NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore }) };

  const notPro = await requirePro(siteId, site.data, "route");
  if (notPro) return { error: NextResponse.json(notPro, { status: 402, headers: noStore }) };

  let verified = false;
  try {
    verified = await ownerCanAccess(siteId);
  } catch (error) {
    console.error("Owner session check failed:", error);
  }
  if (!verified) {
    return {
      error: NextResponse.json(
        { error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" },
        { status: 401, headers: noStore }
      ),
    };
  }
  return { site };
}

const keepList = (value: unknown) =>
  (Array.isArray(value) ? value : String(value ?? "").split(","))
    .map((v) => String(v).trim())
    .filter(Boolean)
    .slice(0, 100);

/* Teams optimize one groomer at a time (the owner when none is chosen); no team: null. */
async function routeStaff(siteId: string, customer: CustomerConfig, wanted: unknown): Promise<string | null> {
  const groomers = await loadGroomers(siteId, customer);
  if (!hasTeam(groomers)) return null;
  const id = String(wanted ?? "");
  return groomers.some((g) => g.id === id) ? id : OWNER_STAFF_ID;
}

function fail(error: unknown, fallback: string) {
  if (error instanceof RouteError) return NextResponse.json({ error: error.message }, { status: error.status, headers: noStore });
  console.error(fallback, error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500, headers: noStore });
}

export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { site, error } = await guard(request, siteId);
  if (error) return error;

  const url = new URL(request.url);
  const requested = url.searchParams.get("date") ?? "";
  const date = DATE.test(requested) ? requested : firstOptimizableDate(todayFor(site.data.timeZone));

  try {
    return NextResponse.json(await previewRoute(siteId, site.data, date, keepList(url.searchParams.get("keep")), await routeStaff(siteId, site.data, url.searchParams.get("staff"))), {
      headers: noStore,
    });
  } catch (e) {
    return fail(e, "Route optimize preview failed:");
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { site, error } = await guard(request, siteId);
  if (error) return error;

  const body = await request.json().catch(() => null);
  try {
    if (body?.action === "send") {
      const date = String(body.date ?? "");
      if (!DATE.test(date)) return NextResponse.json({ error: "Invalid date." }, { status: 400, headers: noStore });
      return NextResponse.json(await sendRoutePlan(siteId, site.data, date, keepList(body.keep), await routeStaff(siteId, site.data, body.staff)), { headers: noStore });
    }
    if (body?.action === "cancel") {
      const planId = String(body.planId ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(planId)) return NextResponse.json({ error: "Invalid plan." }, { status: 400, headers: noStore });
      return NextResponse.json({ plan: await cancelRoutePlan(siteId, planId) }, { headers: noStore });
    }
    return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  } catch (e) {
    return fail(e, "Route optimize action failed:");
  }
}
