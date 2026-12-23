import { signToken, verifyToken } from "@/app/lib/bookingTokens";

/*
 * Links to a shared pet profile (/pet-profile?t=...), put in booking emails.
 * - By appointment (eventUID): short, for confirmations and reminders.
 * - By client email + pet name: for the booking request (no appointment yet).
 * Groomer links (g) show the groomer-only fields, but only in a browser
 * verified as the business owner (the same check as the Clients tab).
 */

const BASE_URL = () => (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");

export type PetProfileRef =
  | { siteId: string; eventUID: string; groomer: boolean }
  | { siteId: string; email: string; petName: string; groomer: boolean };

export function petProfileUrl(ref: PetProfileRef): string {
  const payload =
    "eventUID" in ref
      ? { a: "pp", s: ref.siteId, e: ref.eventUID, ...(ref.groomer ? { g: 1 } : {}) }
      : { a: "pp", s: ref.siteId, m: ref.email.trim().toLowerCase(), n: ref.petName.trim(), ...(ref.groomer ? { g: 1 } : {}) };
  return `${BASE_URL()}/pet-profile?t=${encodeURIComponent(signToken(payload))}`;
}

export function readPetProfileToken(token: string | null | undefined): PetProfileRef | null {
  if (!token) return null;
  try {
    const t = verifyToken(token) as { a?: string; s?: string; e?: string; m?: string; n?: string; g?: number };
    if (t?.a !== "pp" || !t.s) return null;
    if (t.e) return { siteId: t.s, eventUID: t.e, groomer: t.g === 1 };
    if (t.m && t.n) return { siteId: t.s, email: t.m, petName: t.n, groomer: t.g === 1 };
    return null;
  } catch {
    return null;
  }
}
