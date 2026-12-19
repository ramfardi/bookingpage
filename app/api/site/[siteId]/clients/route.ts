import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { requirePro } from "@/app/lib/plan";
import {
  ClientError,
  addClient,
  deletePet,
  updatePetCare,
  getClient,
  importClients,
  listClients,
  removeClient,
  savePet,
  saveProfile,
  updateVisit,
} from "@/app/lib/clients";
import type { CustomerConfig } from "@/app/lib/customerConfig";

/*
 * Client profiles for the editor's Clients tab.
 *
 * GET                    -> all clients (summary)
 * GET ?email=...         -> one client: profile, pets, visit history
 * POST { action, ... }   -> saveProfile | savePet | deletePet | updateVisit
 *                           | addClient | removeClient | importClients
 *
 * Every request needs the site's edit token (x-edit-token). Client data
 * is personal information: it never goes to public pages.
 */

const noStore = { "Cache-Control": "no-store" };

/*
 * Two checks: the site's edit token (this is the owner's editor) AND an
 * owner session in this browser (verified with an emailed code).
 */
async function authorize(
  request: Request,
  siteId: string
): Promise<{ denied: NextResponse; site?: undefined } | { denied: null; site: CustomerConfig }> {
  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) {
    return { denied: NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore }) };
  }
  // Pet profiles are a Pro feature (the trial includes it).
  const notPro = await requirePro(siteId, site.data, "clients");
  if (notPro) return { denied: NextResponse.json(notPro, { status: 402, headers: noStore }) };
  let verified = false;
  try {
    verified = await ownerCanAccess(siteId);
  } catch (error) {
    return { denied: failure(error) };
  }
  if (!verified) {
    return {
      denied: NextResponse.json(
        { error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" },
        { status: 401, headers: noStore }
      ),
    };
  }
  return { denied: null, site: site.data };
}

function failure(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  console.error("Clients API error:", message);
  const missingTables = /does not exist|column .* not exist|schema cache/i.test(message);
  return NextResponse.json(
    {
      error: missingTables
        ? "Client profiles aren't set up yet (run supabase/client_profiles.sql)."
        : "Something went wrong. Please try again.",
    },
    { status: 500, headers: noStore }
  );
}

export async function GET(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
) {
  const { siteId } = await context.params;
  const { denied, site } = await authorize(request, siteId);
  if (denied) return denied;

  try {
    const email = new URL(request.url).searchParams.get("email");
    const body = email ? await getClient(siteId, email, site) : await listClients(siteId, site);
    return NextResponse.json(body, { headers: noStore });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
) {
  const { siteId } = await context.params;
  const { denied } = await authorize(request, siteId);
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const email = String(body?.email ?? "").trim();

  try {
    switch (body?.action) {
      case "saveProfile":
        if (!email) throw new Error("Missing email.");
        await saveProfile(siteId, email, body);
        break;
      case "savePet":
        if (!email) throw new Error("Missing email.");
        await savePet(siteId, email, (body.pet ?? {}) as Record<string, unknown>);
        break;
      case "updatePetCare":
        await updatePetCare(siteId, String(body.id ?? ""), body);
        break;
      case "deletePet":
        await deletePet(siteId, String(body.id ?? ""));
        break;
      case "updateVisit":
        await updateVisit(siteId, String(body.eventUID ?? ""), body);
        break;
      case "addClient":
        return NextResponse.json(
          { ok: true, ...(await addClient(siteId, body as Parameters<typeof addClient>[1])) },
          { headers: noStore }
        );
      case "removeClient":
        if (!email) throw new Error("Missing email.");
        await removeClient(siteId, email);
        break;
      case "importClients":
        return NextResponse.json({ ok: true, ...(await importClients(siteId, body.clients)) }, { headers: noStore });
      default:
        return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
    }
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) {
    if (error instanceof ClientError) {
      return NextResponse.json({ error: error.message, email: error.email }, { status: 400, headers: noStore });
    }
    if (error instanceof Error && /required|Invalid status|Missing email/.test(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 400, headers: noStore });
    }
    return failure(error);
  }
}
