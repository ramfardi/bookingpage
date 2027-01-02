export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { yearPack, yearPackCsv } from "@/app/lib/yearEnd";

/*
 * GET /api/site/{siteId}/year-pack?year=2026[&format=csv]
 * Year-end pack for the accountant (app/lib/yearEnd.ts). Edit token + owner
 * session (emailed code) + Pro, like Earnings.
 */
export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const noStore = { "Cache-Control": "no-store" };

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

  const url = new URL(request.url);
  const year = Number(url.searchParams.get("year"));
  try {
    const pack = await yearPack(siteId, site.data as CustomerConfig, year);
    if (url.searchParams.get("format") === "csv") {
      return new NextResponse(yearPackCsv(pack), {
        headers: {
          ...noStore,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="year-end-${year}.csv"`,
        },
      });
    }
    return NextResponse.json(pack, { headers: noStore });
  } catch (error) {
    const invalid = error instanceof Error && error.message === "Invalid year.";
    if (!invalid) console.error("Year pack failed:", error);
    return NextResponse.json({ error: invalid ? "Choose a year." : "Couldn't build the year-end pack. Please try again." }, { status: invalid ? 400 : 500, headers: noStore });
  }
}
