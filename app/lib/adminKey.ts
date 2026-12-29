import "server-only";

import crypto from "crypto";

/*
 * The private admin pages (/admin/usage, /admin/text-costs) open only with
 * ?key=ADMIN_REPORT_KEY (Vercel env, at least 16 characters). Spaces and
 * line breaks picked up when copying are ignored.
 */

const serverKey = () => (process.env.ADMIN_REPORT_KEY ?? "").trim();

export function adminKeyOk(raw: string | undefined): boolean {
  const want = serverKey();
  const given = (raw ?? "").trim();
  if (want.length < 16 || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(want);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
