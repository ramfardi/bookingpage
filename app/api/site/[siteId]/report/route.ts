export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import { getMonthReport } from "@/app/lib/mileageReport";

/*
 * GET /api/site/{siteId}/report?month=YYYY-MM
 * Mobile groomers: distance driven, travel fees and earnings per day.
 * Edit token + owner session + Pro (mobile).
 */
export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const noStore = { "Cache-Control": "no-store" };

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });

  const notPro = await requirePro(siteId, site.data, "mobile");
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

  const month = new URL(request.url).searchParams.get("month") ?? "";
  try {
    return NextResponse.json(await getMonthReport(siteId, site.data, month), { headers: noStore });
  } catch (error) {
    console.error("Report failed:", error);
    const invalid = error instanceof Error && error.message === "Invalid month.";
    return NextResponse.json(
      { error: invalid ? "Please choose a month." : "Couldn't build the report. Please try again." },
      { status: invalid ? 400 : 500, headers: noStore }
    );
  }
}
