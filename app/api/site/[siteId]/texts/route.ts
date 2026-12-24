import { NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { withEntitlements } from "@/app/lib/plan";
import { cleanPhone } from "@/app/lib/phone";
import { TextError, getThread, listConversations, markRead, sendReply, textUsage } from "@/app/lib/smsInbox";
import type { CustomerConfig } from "@/app/lib/customerConfig";

/*
 * The editor's Texts inbox (two-way texting, Pro Plus).
 *
 * GET                  -> { conversations, usage, canSend }
 * GET ?phone=+1604...  -> { name, messages, usage, canSend } (marks them read)
 * POST { phone, body } -> sends a reply
 *
 * Needs the edit token AND an owner session (emailed code), like Clients:
 * texts are client data. Reading works on any plan (old messages stay
 * visible); sending needs Pro Plus (checked in sendReply).
 */

const noStore = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

async function authorize(request: Request, siteId: string): Promise<{ denied: NextResponse } | { denied: null; site: CustomerConfig }> {
  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return { denied: json({ error: "Not allowed." }, 401) };
  if (site.data.templateId !== "pet") return { denied: json({ error: "Texts are for pet grooming sites." }, 400) };
  let verified = false;
  try {
    verified = await ownerCanAccess(siteId);
  } catch {
    return { denied: json({ error: "Something went wrong. Please try again." }, 500) };
  }
  if (!verified) return { denied: json({ error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" }, 401) };
  return { denied: null, site: await withEntitlements(siteId, site.data) };
}

function failure(error: unknown) {
  if (error instanceof TextError) return json({ error: error.message, code: error.code }, error.status);
  const message = error instanceof Error ? error.message : String(error);
  console.error("Texts API error:", message);
  const missing = /does not exist|column .* not exist|schema cache/i.test(message);
  return json({ error: missing ? "Texts aren't set up yet (run supabase/sms_two_way.sql)." : "Something went wrong. Please try again." }, 500);
}

export async function GET(request: Request, context: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await context.params;
  const auth = await authorize(request, siteId);
  if (auth.denied) return auth.denied;
  const canSend = auth.site.entitlements?.autoTexts === true;
  try {
    const raw = new URL(request.url).searchParams.get("phone");
    const usage = await textUsage(siteId);
    if (raw) {
      const phone = cleanPhone(raw);
      if (!phone) return json({ error: "Invalid number." }, 400);
      const thread = await getThread(siteId, phone);
      await markRead(siteId, phone);
      return json({ ...thread, phone, usage, canSend });
    }
    return json({ conversations: await listConversations(siteId), usage, canSend });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await context.params;
  const auth = await authorize(request, siteId);
  if (auth.denied) return auth.denied;
  const body = (await request.json().catch(() => null)) as { phone?: string; body?: string } | null;
  try {
    const message = await sendReply(siteId, auth.site, String(body?.phone ?? ""), String(body?.body ?? ""));
    return json({ message, usage: await textUsage(siteId) });
  } catch (error) {
    return failure(error);
  }
}
