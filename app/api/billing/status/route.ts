export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { getEntitlements } from "@/app/lib/plan";

/*
 * GET /api/billing/status?site={siteId}  (needs the edit token)
 * The editor's Billing panel: plan, trial days left, renewal date.
 */
export async function GET(request: Request) {
  const noStore = { "Cache-Control": "no-store" };
  const siteId = (new URL(request.url).searchParams.get("site") ?? "").trim();

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });

  return NextResponse.json(await getEntitlements(siteId, site.data), { headers: noStore });
}
