import { NextResponse } from "next/server";
import { supabaseServer } from "@/app/lib/supabase.server";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { generateEditToken } from "@/app/lib/siteAccess";
import { resolveBase } from "@/app/lib/mobileTravel";
import { cleanStaff } from "@/app/lib/staff";
import { completeDrafts } from "@/app/lib/setupDrafts";

function sanitizeSubdomain(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/\./g, "")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/--+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "")
    .slice(0, 25);
}

export async function POST(req: Request) {
  try {
const site = (await req.json()) as CustomerConfig;

	if (!site.siteId || !site.subdomain) {
	  return NextResponse.json(
		{ error: "Missing siteId or subdomain" },
		{ status: 400 }
	  );
	}

	// sanitize
	site.subdomain = sanitizeSubdomain(site.subdomain);
	// Set only by SimpleBookMe (/admin/plans), never by the browser.
	delete site.canadaOverride;
	// Country of the signup IP (Vercel adds this header), used by
	// businessInCanada when no country was typed in (app/lib/canada.ts).
	const ipCountry = req.headers.get("x-vercel-ip-country")?.trim().toUpperCase() ?? "";
	if (/^[A-Z]{2}$/.test(ipCountry)) site.signupCountry = ipCountry;
	else delete site.signupCountry;
	// Province / state of the signup IP (e.g. "QC"): the automatic sales tax place (app/lib/salesTaxSimple.ts).
	const ipRegion = req.headers.get("x-vercel-ip-country-region")?.trim().toUpperCase() ?? "";
	if (site.signupCountry && /^[A-Z0-9]{1,3}$/.test(ipRegion)) site.signupRegion = ipRegion;
	else delete site.signupRegion;
	// Team from setup (app/lib/staff.ts): clean values only.
	if (site.staff !== undefined) {
	  const staff = cleanStaff(site.staff);
	  if (staff?.members.length) site.staff = staff;
	  else delete site.staff;
	}

	// validate
	if (
	  site.subdomain.length < 3 ||
	  !/^[a-z0-9-]+$/.test(site.subdomain)
	) {
	  return NextResponse.json(
		{
		  error:
			"Subdomain must contain only letters, numbers and hyphens (3-25 characters).",
		},
		{ status: 400 }
	  );
	}

    // Secret for the owner's edit link. Never stored inside `data`,
    // which is what public pages receive.
    const editToken = generateEditToken();

    const { error } = await supabaseServer.from("sites").insert({
      site_id: site.siteId,
      subdomain: site.subdomain,
      data: site,
      edit_token: editToken,
      // Who may open private data (Clients). Never changed by the editor.
      owner_email:
        site.email?.bookingNotifications?.trim().toLowerCase() || null,
    });

    if (error) {
      /**
       * Supabase / Postgres unique constraint error
       * code: 23505 = unique_violation
       */
      if (
        error.code === "23505" ||
        error.message.toLowerCase().includes("duplicate")
      ) {
        return NextResponse.json(
          {
            error: "Subdomain already exists",
          },
          { status: 409 }
        );
      }

      console.error("Create site error:", error);

      return NextResponse.json(
        { error: "Failed to create site" },
        { status: 500 }
      );
    }

    // Mobile groomers: look up "where you drive from" now, so distances and
    // the booking-page area map work from the first visit (best-effort).
    if (site.mobile?.enabled && site.mobile.baseAddress?.trim()) {
      await resolveBase(site.siteId, site).catch((e) => console.error("Base lookup failed:", e));
    }

    // "Save and finish later": close their saved setups and cancel the
    // next-day reminder (best-effort; the page also closes it by link).
    await completeDrafts({ email: site.email?.bookingNotifications }).catch((e) =>
      console.error("Closing setup drafts failed:", e)
    );

    return NextResponse.json({ siteId: site.siteId, editToken });
  } catch (err) {
    console.error("Create site exception:", err);

    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }
}
