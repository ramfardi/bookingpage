export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import { earningsCsv, teamEarnings } from "@/app/lib/staffEarnings";

/*
 * GET /api/site/{siteId}/earnings?from=YYYY-MM-DD&to=YYYY-MM-DD[&format=csv]
 *
 * Team tab → Earnings & payroll: each groomer's visits, commission (at the
 * rate on each visit's date) and tips (app/lib/staffEarnings.ts).
 * format=csv: the payroll file. Edit token + owner session, like Clients.
 */
const noStore = { "Cache-Control": "no-store" };
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const url = new URL(request.url);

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

  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  if (!DATE.test(from) || !DATE.test(to) || from > to) {
    return NextResponse.json({ error: "Choose a start and end date." }, { status: 400, headers: noStore });
  }
  if (Date.parse(to) - Date.parse(from) > 370 * 86_400_000) {
    return NextResponse.json({ error: "Choose up to one year at a time." }, { status: 400, headers: noStore });
  }

  try {
    const earnings = await teamEarnings(siteId, site.data, from, to);
    if (url.searchParams.get("format") === "csv") {
      return new NextResponse(earningsCsv(earnings), {
        headers: {
          ...noStore,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="payroll-${from}-to-${to}.csv"`,
        },
      });
    }
    return NextResponse.json(earnings, { headers: noStore });
  } catch (error) {
    console.error("Earnings failed:", error);
    return NextResponse.json({ error: "Couldn't load earnings. Please try again." }, { status: 500, headers: noStore });
  }
}
