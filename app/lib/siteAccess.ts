import "server-only";

import crypto from "crypto";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { publicMobile } from "@/app/lib/mobileService";

/*
 * Who may edit a booking website.
 *
 * - siteId is public: every visitor's browser gets it (the booking form
 *   needs it). It must never be enough to edit.
 * - edit_token (sites.edit_token, see supabase/site_edit_tokens.sql) is
 *   the secret. It is only in the owner's edit link:
 *     /site/{siteId}?mode=preview&token={edit_token}
 *   and is sent by the editor in the x-edit-token header.
 * - Anything sent to the public is passed through toPublicConfig(), which
 *   removes the owner's private notification email and home base.
 */

export const EDIT_TOKEN_HEADER = "x-edit-token";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com";

export function generateEditToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function editUrlFor(siteId: string, editToken: string): string {
  return `${BASE_URL}/site/${encodeURIComponent(siteId)}?mode=preview&token=${encodeURIComponent(editToken)}`;
}

/* Site config without private fields, safe to send to any browser. */
export function toPublicConfig(config: CustomerConfig): CustomerConfig {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { email, ...rest } = config as CustomerConfig & { editToken?: unknown };
  delete (rest as { editToken?: unknown }).editToken;
  // The owner's home base (mobile services) stays private too.
  if (rest.mobile) rest.mobile = publicMobile(rest.mobile);
  // "Don't show my address": the street address never leaves the server.
  // Team: clients only need each groomer's name, colour, photo, services and
  // hours. Their email, cell, pay and private "My day" link stay on the server.
  if (rest.staff?.members?.length) {
    rest.staff = {
      ...rest.staff,
      members: rest.staff.members.map((m) => ({
        id: m.id,
        name: m.name,
        ...(m.color ? { color: m.color } : {}),
        ...(m.photo ? { photo: m.photo } : {}),
        ...(m.services ? { services: m.services } : {}),
        ...(m.days ? { days: m.days } : {}),
        ...(m.hidden ? { hidden: true } : {}),
      })),
    };
  }
  // The owner's private cell (clients' text replies go there): never public.
  if (rest.messaging?.ownerCell) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { ownerCell, ...messaging } = rest.messaging;
    rest.messaging = messaging;
  }
  if (rest.contact?.hideAddress) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { address, ...contact } = rest.contact;
    rest.contact = contact;
  }
  return rest as CustomerConfig;
}

function tokensMatch(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/*
 * The site's full config if `token` is its edit token, otherwise null.
 * Looks up by site_id only (never by subdomain).
 */
export async function getSiteForEditing(
  siteId: string,
  token: string | null | undefined
): Promise<{ data: CustomerConfig } | null> {
  const cleanToken = (token ?? "").trim();
  if (!siteId || !/^[a-zA-Z0-9_-]{16,128}$/.test(cleanToken)) return null;

  const { data, error } = await getSupabase()
    .from("sites")
    .select("data, edit_token")
    .eq("site_id", siteId)
    .maybeSingle();

  if (error) {
    console.error("Edit token lookup failed:", error.message);
    return null;
  }

  if (!data?.edit_token || !tokensMatch(String(data.edit_token), cleanToken)) {
    return null;
  }

  return { data: data.data as CustomerConfig };
}
