export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import { getUpcoming } from "@/app/lib/upcoming";

/*
 * GET /api/site/{siteId}/upcoming
 *
 * The editor's Upcoming tab: confirmed appointments that haven't
 * finished, soonest first, with service + travel totals. Same protection
 * as Clients: the edit token AND an owner session (emailed code).
 */
export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const noStore = { "Cache-Control": "no-store" };

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });

  // Pro feature (the trial includes it).
  const notPro = await requirePro(siteId, site.data, "upcoming");
  if (notPro) return NextResponse.json(notPro, { status: 402, headers: noStore });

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

  try {
    return NextResponse.json(await getUpcoming(siteId, site.data), { headers: noStore });
  } catch (error) {
    console.error("Upcoming appointments failed:", error);
    return NextResponse.json(
      { error: "Couldn't load your appointments. Please try again." },
      { status: 500, headers: noStore }
    );
  }
}
