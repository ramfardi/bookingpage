export const runtime = "nodejs";

import { NextResponse } from "next/server";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { getDaySlots } from "@/app/lib/bookingConflicts";

const supabase = getSupabase();

/*
 * GET /api/booking/slots?siteId=...&date=YYYY-MM-DD&service=...
 *
 * Open start times for the booking form. Returns times only, never who
 * booked or what for.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const siteId = (url.searchParams.get("siteId") ?? "").trim().slice(0, 100);
  const date = (url.searchParams.get("date") ?? "").trim();
  const service = (url.searchParams.get("service") ?? "").trim().slice(0, 200);

  if (!siteId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Missing site or date" }, { status: 400 });
  }

  const { data: site, error } = await supabase
    .from("sites")
    .select("data")
    .eq("site_id", siteId)
    .single();

  if (error || !site) {
    return NextResponse.json({ error: "Site not found" }, { status: 404 });
  }

  const result = await getDaySlots(siteId, site.data as CustomerConfig, date, service);

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
