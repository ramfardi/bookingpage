import "server-only";

import crypto from "crypto";
import { cookies } from "next/headers";

import { getSupabase } from "@/app/lib/supabase";

/*
 * Owner verification for private data (the Clients tab).
 *
 * 1. sendOwnerCode(siteId): emails a 6-digit code to the site's owner
 *    email (sites.owner_email). Nobody types an email address, so codes
 *    can't be sent anywhere else.
 * 2. verifyOwnerCode(siteId, code): checks it and starts a 30-day session
 *    for that email in this browser (HttpOnly cookie).
 * 3. ownerCanAccess(siteId): true if this browser's session email owns
 *    the site.
 *
 * Codes and session tokens are stored only as hashes.
 * SQL: supabase/owner_verification.sql
 */

const supabase = getSupabase();

export const SESSION_COOKIE = "sbm_owner";
const SESSION_DAYS = 30;
const CODE_MINUTES = 15;
const MAX_CODES_PER_HOUR = 5;
const MAX_ATTEMPTS = 5;

const SECRET = process.env.BOOKING_TOKEN_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const hash = (value: string) => crypto.createHmac("sha256", SECRET).update(value).digest("hex");

export class OwnerAuthError extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message);
  }
}

/* "sarah@gmail.com" -> "s****@gmail.com" */
export function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  if (!domain) return "your email";
  return `${user.slice(0, 1)}${"*".repeat(Math.max(2, Math.min(6, user.length - 1)))}@${domain}`;
}

export async function getOwnerEmail(siteId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("sites")
    .select("owner_email")
    .eq("site_id", siteId)
    .maybeSingle();
  if (error) throw new Error(`owner lookup: ${error.message}`);
  const email = String(data?.owner_email ?? "").trim().toLowerCase();
  return email || null;
}

/* ---------------- codes ---------------- */

export async function createOwnerCode(siteId: string) {
  const email = await getOwnerEmail(siteId);
  if (!email) throw new OwnerAuthError("This website has no owner email. Please contact support.", 404);

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("owner_login_codes")
    .select("id", { count: "exact", head: true })
    .eq("email", email)
    .gte("created_at", since);

  if ((count ?? 0) >= MAX_CODES_PER_HOUR) {
    throw new OwnerAuthError("Too many codes requested. Please wait an hour and try again.", 429);
  }

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  const { error } = await supabase.from("owner_login_codes").insert({
    email,
    site_id: siteId,
    code_hash: hash(`${email}:${code}`),
    expires_at: new Date(Date.now() + CODE_MINUTES * 60 * 1000).toISOString(),
  });
  if (error) throw new Error(`save code: ${error.message}`);

  return { email, code, minutes: CODE_MINUTES };
}

export async function verifyOwnerCode(siteId: string, code: string, userAgent: string | null) {
  const clean = code.replace(/\D/g, "");
  if (clean.length !== 6) throw new OwnerAuthError("Please enter the 6-digit code.");

  const email = await getOwnerEmail(siteId);
  if (!email) throw new OwnerAuthError("This website has no owner email.", 404);

  const { data: row } = await supabase
    .from("owner_login_codes")
    .select("id, code_hash, attempts, expires_at, used_at")
    .eq("email", email)
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!row) throw new OwnerAuthError("This code has expired. Please request a new one.");
  if (row.attempts >= MAX_ATTEMPTS) {
    throw new OwnerAuthError("Too many wrong tries. Please request a new code.", 429);
  }

  const expected = Buffer.from(String(row.code_hash));
  const given = Buffer.from(hash(`${email}:${clean}`));
  const matches = expected.length === given.length && crypto.timingSafeEqual(expected, given);

  if (!matches) {
    await supabase.from("owner_login_codes").update({ attempts: row.attempts + 1 }).eq("id", row.id);
    throw new OwnerAuthError("That code isn't right. Please check the email and try again.");
  }

  await supabase.from("owner_login_codes").update({ used_at: new Date().toISOString() }).eq("id", row.id);

  // New session for this browser.
  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const { error } = await supabase.from("owner_sessions").insert({
    token_hash: hash(token),
    email,
    user_agent: userAgent?.slice(0, 300) ?? null,
    expires_at: expires.toISOString(),
  });
  if (error) throw new Error(`save session: ${error.message}`);

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });

  return { email };
}

/* ---------------- sessions ---------------- */

export async function getSessionEmail(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;

  const { data } = await supabase
    .from("owner_sessions")
    .select("email, expires_at, last_seen_at")
    .eq("token_hash", hash(token))
    .maybeSingle();

  if (!data || new Date(data.expires_at).getTime() <= Date.now()) return null;

  // Refresh "last seen" at most once an hour.
  if (Date.now() - new Date(data.last_seen_at).getTime() > 60 * 60 * 1000) {
    await supabase
      .from("owner_sessions")
      .update({ last_seen_at: new Date().toISOString() })
      .eq("token_hash", hash(token));
  }

  return String(data.email);
}

/* This browser is verified as the owner of this site. */
export async function ownerCanAccess(siteId: string): Promise<boolean> {
  const [sessionEmail, ownerEmail] = await Promise.all([getSessionEmail(), getOwnerEmail(siteId)]);
  return Boolean(sessionEmail && ownerEmail && sessionEmail === ownerEmail);
}

export async function endOwnerSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await supabase.from("owner_sessions").delete().eq("token_hash", hash(token));
  }
  store.delete(SESSION_COOKIE);
}
