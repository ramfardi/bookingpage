import { getSupabase } from "@/app/lib/supabase";
import { toPublicConfig } from "@/app/lib/siteAccess";
import type { CustomerConfig } from "@/app/lib/customerConfig";

export async function GET(req: Request) {
  const subdomain = new URL(req.url).searchParams.get("subdomain");

  if (!subdomain) {
    return new Response("Missing subdomain", { status: 400 });
  }

  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("sites")
    .select("data")
    .eq("subdomain", subdomain)
    .single();

  if (error || !data) {
    return new Response("Site not found", { status: 404 });
  }

  return Response.json(toPublicConfig(data.data as CustomerConfig));
}
