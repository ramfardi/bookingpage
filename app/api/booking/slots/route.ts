export const runtime = "nodejs";

import { NextResponse } from "next/server";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { getDaySlots } from "@/app/lib/bookingConflicts";
import { isMobileService } from "@/app/lib/mobileService";
import { hasTeam } from "@/app/lib/staff";
import { loadGroomers } from "@/app/lib/staffServer";

const supabase = getSupabase();

/*
 * GET /api/booking/slots?siteId=...&date=YYYY-MM-DD&service=...[&travel=25]
 *
 * staff: a groomer's id, or "any" / missing for anyone available (teams,
 * app/lib/staff.ts).
 *
 * travel: the client's estimated drive time in minutes (mobile services,
 * from /api/booking/travel). Only changes which times are shown; the
 * booking API recalculates it on submit.
 *
 * Open start times for the booking form. Returns times only, never who
 * booked or what for.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const siteId = (url.searchParams.get("siteId") ?? "").trim().slice(0, 100);
  const date = (url.searchParams.get("date") ?? "").trim();
  const service = (url.searchParams.get("service") ?? "").trim().slice(0, 600);
  const travel = Math.max(0, Math.min(240, Math.round(Number(url.searchParams.get("travel")) || 0)));
  // Client's approximate location (mobile): marks "we're nearby" times.
  const lat = Number(url.searchParams.get("lat"));
  const lon = Number(url.searchParams.get("lon"));
  const near =
    url.searchParams.has("lat") && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && Number.isFinite(lat) && Number.isFinite(lon)
      ? { lat, lon }
      : null;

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

  const customer = site.data as CustomerConfig;
  // Team: each groomer's own hours and appointments.
  const groomers = await loadGroomers(siteId, customer);
  const wanted = (url.searchParams.get("staff") ?? "").trim();
  const team = hasTeam(groomers)
    ? { groomers, staffId: groomers.some((g) => g.id === wanted) ? wanted : null }
    : null;
  const result = await getDaySlots(
    siteId,
    customer,
    date,
    service,
    isMobileService(customer, service) ? travel : 0,
    isMobileService(customer, service) ? near : null,
    team
  );

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
