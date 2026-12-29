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

/*
 * TEMPORARY troubleshooting (?debug=1): why a key isn't accepted. Shows only
 * whether the server has a key and the two lengths, never a key. Remove once
 * the key works.
 */
export function adminKeyDebug(raw: string | undefined): string {
  const want = serverKey();
  const given = (raw ?? "").trim();
  if (!process.env.ADMIN_REPORT_KEY) {
    return "The server has NO ADMIN_REPORT_KEY. Check the name in Vercel (exact spelling, Production ticked), then redeploy.";
  }
  if (want.length < 16) return `The server's ADMIN_REPORT_KEY is only ${want.length} characters. It needs at least 16.`;
  if (!given) return "No key in the link. Add ?key=YOUR_KEY.";
  if (given.length !== want.length) {
    return `Keys differ in length: the link has ${given.length} characters, the server ${want.length}. Copy the key again (no quotes, one line).`;
  }
  return adminKeyOk(raw)
    ? "The key is correct. Open the link without &debug=1."
    : `Same length (${want.length}) but different characters. Paste the same key in Vercel again and redeploy, or check the link.`;
}
