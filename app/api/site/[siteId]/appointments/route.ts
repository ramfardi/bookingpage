export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { withEntitlements } from "@/app/lib/plan";
import { cancelAppointment } from "@/app/lib/cancellation";

/*
 * POST /api/site/{siteId}/appointments
 *   { action: "cancel", eventUID, notify: boolean, message? }
 *
 * The groomer removes an appointment from Upcoming, Route or Clients.
 * Everything else follows (app/lib/cancellation.ts). Edit token + owner
 * session (emailed code), like the other client-data tools.
 */

const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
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
    return NextResponse.json(
      { error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" },
      { status: 401, headers: noStore }
    );
  }

  const body = await request.json().catch(() => null);
  const eventUID = String(body?.eventUID ?? "").trim();
  if (body?.action !== "cancel" || !eventUID) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: noStore });
  }

  try {
    const result = await cancelAppointment(siteId, eventUID, {
      by: body.byClient === true ? "client" : "owner",
      notifyClient: body.notify !== false,
      message: String(body.message ?? "").trim().slice(0, 1000) || null,
      customer: await withEntitlements(siteId, site.data),
    });
    if (result.status === "not_found") {
      return NextResponse.json({ ok: true, alreadyGone: true }, { headers: noStore });
    }
    return NextResponse.json(
      { ok: true, clientEmailed: result.clientEmailed, waitlistNotified: result.waitlistNotified },
      { headers: noStore }
    );
  } catch (error) {
    console.error("Cancel appointment failed:", error);
    return NextResponse.json({ error: "Couldn't cancel it. Please try again." }, { status: 500, headers: noStore });
  }
}
