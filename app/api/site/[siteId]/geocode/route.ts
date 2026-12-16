export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { geocode } from "@/app/lib/geocode";

/*
 * POST /api/site/{siteId}/geocode { query }  (needs the edit token)
 *
 * Editor, mobile services: finds the owner's base address so they can
 * check it's the right place before saving.
 */
export async function POST(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const noStore = { "Cache-Control": "no-store" };

  if (!(await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER)))) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });
  }

  const body = await request.json().catch(() => null);
  const result = await geocode(String(body?.query ?? ""));

  if (!result.ok) {
    return NextResponse.json(
      {
        error:
          result.reason === "not_found"
            ? "We couldn't find that address. Try adding the city, or use your postal code."
            : "Map lookup is unavailable right now. Your address is saved and will be looked up later.",
      },
      { status: result.reason === "not_found" ? 404 : 503, headers: noStore }
    );
  }

  return NextResponse.json(result.point, { headers: noStore });
}
