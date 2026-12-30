import "server-only";

import { NextResponse } from "next/server";

import { ownerCanAccess } from "@/app/lib/ownerSession";

/*
 * The emailed 6-digit code (owner session) on top of the edit link, for
 * actions a leaked edit link must not do: subscription changes (plan,
 * seats, cancel / Stripe page). Returns a 401 response to send back, or
 * null when this browser is verified. The editor shows "Verify it's you"
 * on code OWNER_VERIFICATION_REQUIRED and retries.
 */
export async function requireOwnerCode(siteId: string, what: string): Promise<NextResponse | null> {
  let verified = false;
  try {
    verified = await ownerCanAccess(siteId);
  } catch (error) {
    console.error("Owner session check failed:", error);
  }
  if (verified) return null;
  return NextResponse.json(
    { error: `${what} needs a quick check that it's you.`, code: "OWNER_VERIFICATION_REQUIRED" },
    { status: 401, headers: { "Cache-Control": "no-store" } }
  );
}
