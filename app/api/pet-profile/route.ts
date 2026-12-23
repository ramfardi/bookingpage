export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { ProfileError, getPetProfile, savePetProfile } from "@/app/lib/petProfileServer";

/*
 * Shared pet profile (/pet-profile?t=...). GET reads it, POST saves it.
 * The signed link decides who's asking: the pet's owner, or the groomer
 * (groomer links also need a browser verified as the business owner).
 */

function fail(e: unknown) {
  if (e instanceof ProfileError) return Response.json({ error: e.message }, { status: e.status });
  console.error("Pet profile error:", e);
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export async function GET(req: Request) {
  try {
    const t = new URL(req.url).searchParams.get("t");
    return Response.json(await getPetProfile(t), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as { t?: string; pet?: unknown; groomer?: unknown } | null;
    return Response.json(await savePetProfile(body?.t, { pet: body?.pet, groomer: body?.groomer }));
  } catch (e) {
    return fail(e);
  }
}
