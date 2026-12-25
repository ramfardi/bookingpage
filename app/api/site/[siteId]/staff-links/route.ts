export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { staffDayUrl } from "@/app/lib/staffDay";

/*
 * GET /api/site/{siteId}/staff-links
 *
 * Team tab: each groomer's private "My day" link (app/lib/staffDay.ts),
 * for the SAVED team (a reset counts once the editor is saved). The links
 * show client details, so: edit token + owner session.
 */
const noStore = { "Cache-Control": "no-store" };

export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });

  let verified = false;
  try {
    verified = await ownerCanAccess(siteId);
  } catch (error) {
    console.error("Owner session check failed:", error);
  }
  if (!verified) {
    return NextResponse.json({ error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" }, { status: 401, headers: noStore });
  }

  const links: Record<string, string> = {};
  for (const m of site.data.staff?.members ?? []) if (!m.hidden) links[m.id] = staffDayUrl(siteId, m);
  return NextResponse.json({ links }, { headers: noStore });
}
