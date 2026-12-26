export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { getOwnerEmail, ownerCanAccess } from "@/app/lib/ownerSession";
import { cancelDeletion, deletionStatus, requestDeletion } from "@/app/lib/accountDeletion";

/*
 * Editor → Account & data (app/lib/accountDeletion.ts).
 *
 * GET                                   -> { pending, deleteAfter }
 * POST { action: "delete", confirm }    -> ask to delete (7 days to cancel);
 *                                          confirm = the business name typed
 * POST { action: "cancel" }             -> keep the account
 *
 * Deleting needs the edit link AND the owner session (emailed code), so a
 * leaked edit link alone can't delete anything. Cancelling only needs the
 * edit link.
 */
const noStore = { "Cache-Control": "no-store" };

const norm = (s: unknown) => String(s ?? "").trim().replace(/\s+/g, " ").toLowerCase();

export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });
  return NextResponse.json(await deletionStatus(siteId), { headers: noStore });
}

export async function POST(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });
  const body = await request.json().catch(() => null);

  try {
    if (body?.action === "cancel") {
      await cancelDeletion(siteId);
      return NextResponse.json({ pending: false, deleteAfter: null }, { headers: noStore });
    }
    if (body?.action !== "delete") return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });

    let verified = false;
    try {
      verified = await ownerCanAccess(siteId);
    } catch (error) {
      console.error("Owner session check failed:", error);
    }
    if (!verified) {
      return NextResponse.json({ error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" }, { status: 401, headers: noStore });
    }
    const name = site.data.businessName || site.data.subdomain || "";
    if (!name || norm(body.confirm) !== norm(name)) {
      return NextResponse.json({ error: `Type "${name}" exactly to confirm.` }, { status: 400, headers: noStore });
    }
    return NextResponse.json(await requestDeletion(siteId, site.data, await getOwnerEmail(siteId)), { headers: noStore });
  } catch (error) {
    console.error("Account deletion request failed:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500, headers: noStore });
  }
}
