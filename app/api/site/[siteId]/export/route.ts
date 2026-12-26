export const runtime = "nodejs";
export const maxDuration = 60;

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { buildExport } from "@/app/lib/dataExport";

/*
 * GET /api/site/{siteId}/export  -> simplebookme-data-{date}.zip
 *
 * Pet grooming: all the site's data as CSV files (app/lib/dataExport.ts).
 * Personal data of clients, so: edit token + owner session (emailed code).
 */
const noStore = { "Cache-Control": "no-store" };

export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });
  if (site.data.templateId !== "pet") {
    return NextResponse.json({ error: "Data export is available for pet grooming sites." }, { status: 400, headers: noStore });
  }

  let verified = false;
  try {
    verified = await ownerCanAccess(siteId);
  } catch (error) {
    console.error("Owner session check failed:", error);
  }
  if (!verified) {
    return NextResponse.json({ error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" }, { status: 401, headers: noStore });
  }

  try {
    const zip = await buildExport(siteId, site.data);
    const date = new Date().toISOString().slice(0, 10);
    return new NextResponse(Buffer.from(zip), {
      headers: {
        ...noStore,
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="simplebookme-data-${date}.zip"`,
      },
    });
  } catch (error) {
    console.error("Data export failed:", error);
    return NextResponse.json({ error: "Couldn't prepare your data. Please try again." }, { status: 500, headers: noStore });
  }
}
