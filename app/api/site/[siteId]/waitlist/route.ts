export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import { listWaitlist, removeFromWaitlist } from "@/app/lib/waitlist";
import { todayFor } from "@/app/lib/routeDay";

/*
 * GET    /api/site/{siteId}/waitlist          the groomer's waitlist
 * DELETE /api/site/{siteId}/waitlist?id=...   remove someone
 * Edit token + owner session + Pro.
 */

const noStore = { "Cache-Control": "no-store" };

async function authorize(request: Request, siteId: string) {
  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return { denied: NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore }) };
  const notPro = await requirePro(siteId, site.data, "upcoming");
  if (notPro) return { denied: NextResponse.json(notPro, { status: 402, headers: noStore }) };
  let verified = false;
  try {
    verified = await ownerCanAccess(siteId);
  } catch (error) {
    console.error("Owner session check failed:", error);
  }
  if (!verified) {
    return {
      denied: NextResponse.json(
        { error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" },
        { status: 401, headers: noStore }
      ),
    };
  }
  return { site };
}

export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const auth = await authorize(request, siteId);
  if (auth.denied) return auth.denied;
  try {
    return NextResponse.json(await listWaitlist(siteId, todayFor(auth.site.data.timeZone)), { headers: noStore });
  } catch (error) {
    console.error("Waitlist list failed:", error);
    const missing = error instanceof Error && /does not exist|schema cache/i.test(error.message);
    return NextResponse.json(
      { error: missing ? "The waitlist isn't set up yet (run supabase/phase4.sql)." : "Couldn't load the waitlist." },
      { status: 500, headers: noStore }
    );
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const auth = await authorize(request, siteId);
  if (auth.denied) return auth.denied;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (id) await removeFromWaitlist(siteId, id);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
