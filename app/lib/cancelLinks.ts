import { signToken, verifyToken } from "@/app/lib/bookingTokens";

/*
 * Client "Need to cancel?" link (confirmation and reminder emails).
 * Short token on purpose: long tokenized links hurt deliverability.
 * The page: app/api/booking/cancel-request/route.ts.
 */

const BASE_URL = () => (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");

export function cancelRequestUrl(siteId: string, eventUID: string) {
  return `${BASE_URL()}/api/booking/cancel-request?t=${encodeURIComponent(signToken({ a: "cr", s: siteId, e: eventUID }))}`;
}

export function readCancelRequestToken(token: string | null): { siteId: string; eventUID: string } | null {
  if (!token) return null;
  try {
    const t = verifyToken(token) as { a?: string; s?: string; e?: string };
    return t?.a === "cr" && t.s && t.e ? { siteId: t.s, eventUID: t.e } : null;
  } catch {
    return null;
  }
}
