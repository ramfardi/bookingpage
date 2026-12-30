export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";

import { adminKeyOk } from "@/app/lib/adminKey";
import { getSupabase } from "@/app/lib/supabase";
import { businessInCanada } from "@/app/lib/canada";
import type { CustomerConfig } from "@/app/lib/customerConfig";

/*
 * POST /api/admin/plans (form from /admin/plans, ADMIN_REPORT_KEY):
 *   action=grant   siteId, until (YYYY-MM-DD), team=forward|reply
 *   action=revoke  siteId
 *   action=team    siteId, team=forward|reply   (only the seat type)
 *   action=dismiss siteId                       (drop a Pro Plus request)
 *   action=until   siteId, until (YYYY-MM-DD)   (only the Pro Plus end date)
 *
 * Pro Plus by hand for one site (site_subscriptions.proplus_until, see
 * supabase/proplus_grants.sql) and how its groomers handle clients' text
 * replies: "forward" ($5 seats: forwarded to the groomer, who can't reply)
 * or "reply" ($8 seats: groomers can reply). Nothing is charged here.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const key = String(form?.get("key") ?? "");
  if (!adminKeyOk(key)) return new NextResponse("Not found", { status: 404 });

  const action = String(form?.get("action") ?? "");
  const siteId = String(form?.get("siteId") ?? "").trim();
  const sub = String(form?.get("sub") ?? "").trim();
  const back = (msg: string) =>
    NextResponse.redirect(new URL(`/admin/plans?key=${encodeURIComponent(key)}&sub=${encodeURIComponent(sub)}&msg=${encodeURIComponent(msg)}`, request.url), 303);
  if (!siteId) return back("No site.");

  const db = getSupabase();
  const { data: site } = await db.from("sites").select("data").eq("site_id", siteId).maybeSingle();
  if (!site?.data) return back("Site not found.");

  // The site's reply mode ("Groomers can reply"), saved with the site.
  const setReplies = async (on: boolean) => {
    const data = site.data as { staff?: { members?: unknown[]; groomerReplies?: boolean } };
    const staff = { members: [], ...(data.staff ?? {}) } as { members: unknown[]; groomerReplies?: boolean };
    if (on) staff.groomerReplies = true;
    else delete staff.groomerReplies;
    const { error } = await db.from("sites").update({ data: { ...data, staff } }).eq("site_id", siteId);
    if (error) throw new Error(error.message);
  };

  try {
    if (action === "grant") {
      // Pro Plus is Canada only (app/lib/canada.ts): turning it on by hand also marks the site "treat as Canada".
      const markCanada = !businessInCanada(site.data as CustomerConfig);
      if (markCanada) {
        const { error: markError } = await db
          .from("sites")
          .update({ data: { ...(site.data as CustomerConfig), canadaOverride: true } })
          .eq("site_id", siteId);
        if (markError) return back(markError.message);
        (site.data as CustomerConfig).canadaOverride = true;
      }
      const until = String(form?.get("until") ?? "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(until)) return back("Choose an end date.");
      const untilIso = new Date(`${until}T23:59:59Z`).toISOString();
      const { data: row } = await db.from("site_subscriptions").select("site_id").eq("site_id", siteId).maybeSingle();
      const { error } = row
        ? await db.from("site_subscriptions").update({ proplus_until: untilIso }).eq("site_id", siteId)
        : await db.from("site_subscriptions").insert({ site_id: siteId, proplus_until: untilIso });
      if (error) return back(/proplus_until/.test(error.message) ? "Run supabase/proplus_grants.sql first." : error.message);
      // Request handled (columns from supabase/proplus_requests.sql; ignored if not there).
      await db.from("site_subscriptions").update({ proplus_requested_at: null, proplus_requested_team: null }).eq("site_id", siteId);
      await setReplies(String(form?.get("team") ?? "forward") === "reply");
      return back(`Pro Plus on until ${until}.${markCanada ? " Site marked as in Canada (its country/province didn't say so)." : ""}`);
    }
    // Switch only the team's reply mode: $5 seats (forwarded) <-> $8 seats (groomers can reply).
    if (action === "team") {
      const reply = String(form?.get("team") ?? "forward") === "reply";
      await setReplies(reply);
      return back(reply ? "Team: groomers can reply ($8 seats)." : "Team: replies forwarded only ($5 seats).");
    }
    if (action === "revoke") {
      const { error } = await db.from("site_subscriptions").update({ proplus_until: null }).eq("site_id", siteId);
      if (error) return back(error.message);
      // Without Pro Plus nobody replies through the number; a paid $8 seat keeps it (billing sets it).
      const { data: subRow } = await db.from("site_subscriptions").select("plan, status").eq("site_id", siteId).maybeSingle();
      const paysPlus = subRow?.plan === "proplus" && ["active", "trialing", "past_due"].includes(String(subRow?.status));
      if (!paysPlus) await setReplies(false);
      return back("Pro Plus removed.");
    }
    // Change only the end date of Pro Plus given by hand (from the list).
    if (action === "until") {
      const until = String(form?.get("until") ?? "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(until)) return back("Choose an end date.");
      const untilIso = new Date(`${until}T23:59:59Z`).toISOString();
      if (new Date(untilIso).getTime() < Date.now()) return back("That date has passed. Use Turn off Pro Plus to end it now.");
      const { error } = await db.from("site_subscriptions").update({ proplus_until: untilIso }).eq("site_id", siteId);
      if (error) return back(error.message);
      return back(`Pro Plus now ends ${until}.`);
    }
    // Remove a request without switching anything on.
    if (action === "dismiss") {
      await db.from("site_subscriptions").update({ proplus_requested_at: null, proplus_requested_team: null }).eq("site_id", siteId);
      return back("Request dismissed.");
    }
    return back("Unknown action.");
  } catch (error) {
    console.error("Admin plan change failed:", error);
    return back("Something went wrong.");
  }
}
