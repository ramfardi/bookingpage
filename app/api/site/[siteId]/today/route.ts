export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getSupabase } from "@/app/lib/supabase";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import { deviceKey, getDayPlan, localDate } from "@/app/lib/dayPlan";

/*
 * GET /api/site/{siteId}/today[?device=ID]
 *
 * The Today screen (/today/{siteId}): today's and tomorrow's visits.
 * Pro, and only in a browser verified as the business owner (emailed code).
 * With ?device= and "Save my day offline" on in the editor, it also returns
 * that phone's encryption key. If the feature is off, the session has ended
 * or the plan lapsed, the phone deletes its saved copy.
 * Never cached anywhere: the encrypted copy on the phone is the only one.
 */
const noStore = { "Cache-Control": "no-store, private", Pragma: "no-cache" };

export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { data } = await getSupabase().from("sites").select("data").eq("site_id", siteId).maybeSingle();
  const customer = (data?.data as CustomerConfig | undefined) ?? null;
  if (!customer || customer.templateId !== "pet") {
    return NextResponse.json({ error: "Not found.", code: "NOT_FOUND" }, { status: 404, headers: noStore });
  }

  const notPro = await requirePro(siteId, customer, "upcoming");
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

  try {
    const plan = await getDayPlan(siteId, customer, [localDate(customer, 0), localDate(customer, 1)]);
    const offlineAllowed = customer.dayPlan?.offline === true;
    const device = new URL(request.url).searchParams.get("device") ?? "";
    const key = offlineAllowed && /^[a-f0-9]{32}$/.test(device) ? deviceKey(siteId, device) : null;
    return NextResponse.json({ plan, offlineAllowed, key }, { headers: noStore });
  } catch (error) {
    console.error("Today screen failed:", error);
    return NextResponse.json({ error: "Couldn't load your day. Please try again." }, { status: 500, headers: noStore });
  }
}
