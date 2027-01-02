import { NextResponse } from "next/server";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { withEntitlements } from "@/app/lib/plan";
import { cleanStaff } from "@/app/lib/staff";
import { changedSensitiveFields } from "@/app/lib/sensitiveFields";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import {
  EDIT_TOKEN_HEADER,
  getSiteForEditing,
  toPublicConfig,
} from "@/app/lib/siteAccess";

/* ======================================================
   GET — Load site config (by siteId OR subdomain)

   Public (booking pages, previews): private fields removed.
   With a valid x-edit-token header (the editor): the full config.
====================================================== */
export async function GET(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
) {
  const { siteId } = await context.params;

  const editToken = request.headers.get(EDIT_TOKEN_HEADER);

  if (editToken) {
    const site = await getSiteForEditing(siteId, editToken);

    if (!site) {
      return NextResponse.json(
        { error: "This edit link is invalid or out of date." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(await withEntitlements(siteId, site.data), {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const supabase = getSupabase();

  // 1️⃣ Try lookup by site_id
  let { data, error } = await supabase
    .from("sites")
    .select("site_id, data")
    .eq("site_id", siteId)
    .maybeSingle();

  // 2️⃣ Fallback: lookup by subdomain
  if (!data) {
    const res = await supabase
      .from("sites")
      .select("site_id, data")
      .eq("subdomain", siteId)
      .maybeSingle();

    data = res.data;
    error = res.error;
  }

  // 3️⃣ Not found
  if (error || !data) {
    return NextResponse.json(
      { error: "Site not found" },
      { status: 404 }
    );
  }

  // 4️⃣ Public config only (no owner email, no secrets)
  return NextResponse.json(
    toPublicConfig(await withEntitlements(data.site_id, data.data as CustomerConfig))
  );
}

/* ======================================================
   PUT — Save site config (editor)

   Requires the site's edit token (x-edit-token header). The site ID
   alone is public and is not enough.
====================================================== */
export async function PUT(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
) {
  const { siteId } = await context.params;

  const site = await getSiteForEditing(
    siteId,
    request.headers.get(EDIT_TOKEN_HEADER)
  );

  if (!site) {
    return NextResponse.json(
      { error: "This edit link is invalid or out of date." },
      { status: 401 }
    );
  }

  let body: { data?: CustomerConfig } | null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  // ✅ Expect { data: CustomerConfig }
  if (!body || typeof body !== "object" || !body.data || typeof body.data !== "object") {
    return NextResponse.json(
      { error: "Missing data payload. Expected { data }" },
      { status: 400 }
    );
  }

  // The site's identity can't be changed from the editor.
  const data: CustomerConfig = {
    ...body.data,
    siteId: site.data.siteId ?? siteId,
    subdomain: site.data.subdomain,
  };
  // Plan details are computed from Stripe, never stored with the site.
  delete data.entitlements;
  // "Treat as Canada" is set only on /admin/plans: keep what's stored.
  if ((site.data as CustomerConfig).canadaOverride === true) data.canadaOverride = true;
  else delete data.canadaOverride;
  // Earnings settings are saved only by /api/site/{id}/revenue.
  const accounting = (site.data as CustomerConfig).accounting;
  if (accounting) data.accounting = accounting;
  else delete data.accounting;
  // Signup country (from the IP at creation) is set only by /api/create-site.
  const signupCountry = (site.data as CustomerConfig).signupCountry;
  if (signupCountry) data.signupCountry = signupCountry;
  else delete data.signupCountry;
  const signupRegion = (site.data as CustomerConfig).signupRegion;
  if (signupRegion) data.signupRegion = signupRegion;
  else delete data.signupRegion;
  // Team (app/lib/staff.ts): only clean values. Who can be booked is
  // limited by the plan's seats when booking, not here.
  if (data.staff !== undefined) {
    const staff = cleanStaff(data.staff);
    if (staff) data.staff = staff;
    else delete data.staff;
  }
  // "Groomers can reply" changes the seat price: only the billing endpoint sets it.
  {
    const paid = (site.data as CustomerConfig).staff?.groomerReplies === true;
    if (data.staff) {
      if (paid) data.staff.groomerReplies = true;
      else delete data.staff.groomerReplies;
    }
  }

  // Where bookings, client texts, calls and payments go: also needs the emailed code (app/lib/sensitiveFields.ts).
  const sensitive = changedSensitiveFields(site.data as CustomerConfig, data);
  if (sensitive.length) {
    let verified = false;
    try {
      verified = await ownerCanAccess(siteId);
    } catch (error) {
      console.error("Owner session check failed:", error);
    }
    if (!verified) {
      return NextResponse.json(
        {
          error: `Changing your ${sensitive.join(", ")} needs a quick check that it's you.`,
          code: "OWNER_VERIFICATION_REQUIRED",
          fields: sensitive,
        },
        { status: 401 }
      );
    }
  }

  const { error } = await getSupabase()
    .from("sites")
    .update({ data })
    .eq("site_id", siteId);

  if (error) {
    console.error("Save failed:", error);
    return NextResponse.json(
      { error: "Failed to save site" },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
