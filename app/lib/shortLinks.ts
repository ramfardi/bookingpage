import "server-only";

import crypto from "crypto";

import { getSupabase } from "@/app/lib/supabase";

/*
 * Short links for texts: https://simplebookme.com/l/Ab3dE9xQ instead of an
 * 800-character signed link, so the text fits in 1 segment (Twilio bills
 * per 160 characters). Table: public.short_links (supabase/short_links.sql).
 *
 * Only our own links are shortened (the redirect checks it again), and
 * they expire. If the table isn't there yet, the long link is used.
 */

const BASE_URL = () => (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");
const OWN = /^https:\/\/([a-z0-9-]+\.)?simplebookme\.com\//i;

export const isOwnLink = (url: string) => OWN.test(url) || url.startsWith(`${BASE_URL()}/`);

export async function shortLink(url: string, opts: { siteId?: string | null; days?: number } = {}): Promise<string> {
  if (!isOwnLink(url)) return url;
  const code = crypto.randomBytes(6).toString("base64url"); // 8 characters
  const expires = new Date(Date.now() + (opts.days ?? 30) * 86_400_000).toISOString();
  const { error } = await getSupabase().from("short_links").insert({ code, url, site_id: opts.siteId ?? null, expires_at: expires });
  if (error) {
    console.warn("Short link not created (run supabase/short_links.sql?):", error.message);
    return url;
  }
  return `${BASE_URL()}/l/${code}`;
}

/* The long link for a code, or null (unknown, expired). */
export async function resolveShortLink(code: string): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]{6,16}$/.test(code)) return null;
  const { data } = await getSupabase().from("short_links").select("url, expires_at").eq("code", code).maybeSingle();
  if (!data?.url) return null;
  if (data.expires_at && new Date(String(data.expires_at)).getTime() < Date.now()) return null;
  return isOwnLink(String(data.url)) ? String(data.url) : null;
}
