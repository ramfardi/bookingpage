import "server-only";

import crypto from "crypto";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { getEntitlements } from "@/app/lib/plan";
import { getDayPlan, localDate, type DayPlan } from "@/app/lib/dayPlan";
import { currencySymbol } from "@/app/lib/servicePrice";
import { TIME_CLOCK, type StaffMember } from "@/app/lib/staff";
import { loadGroomers } from "@/app/lib/staffServer";
import { groomerEarnings, type GroomerEarnings } from "@/app/lib/staffEarnings";
import { ownerLanguage, type OwnerLanguage } from "@/app/lib/i18n/owner";
import { clockStatus, type ClockStatus } from "@/app/lib/timeClock";

/*
 * A groomer's private "My day" page (/my-day/{siteId}/{staffId}?k=...),
 * teams only (app/lib/staff.ts). No login: the link itself is the key,
 * signed with BOOKING_TOKEN_SECRET. The owner resets it on the Team tab
 * (linkVersion), which stops the old link at once. It works only while
 * the groomer is on the team with a seat and the plan is Pro.
 *
 * Shows today's and tomorrow's visits (their own only), the pet details
 * and notes they need, and their earnings this month. Client phone
 * numbers only when the owner allows it (staff.showPhones).
 */

const BASE_URL = () => (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");

export function staffDayKey(siteId: string, member: Pick<StaffMember, "id" | "linkVersion">): string {
  return crypto
    .createHmac("sha256", process.env.BOOKING_TOKEN_SECRET!)
    .update(`staff-day:${siteId}:${member.id}:${member.linkVersion ?? 0}`)
    .digest("base64url")
    .slice(0, 32);
}

export const staffDayUrl = (siteId: string, member: Pick<StaffMember, "id" | "linkVersion">) =>
  `${BASE_URL()}/my-day/${encodeURIComponent(siteId)}/${encodeURIComponent(member.id)}?k=${staffDayKey(siteId, member)}`;

function keysMatch(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export type StaffDay = {
  groomer: { id: string; name: string; color: string };
  businessName: string;
  currency: string;
  plan: DayPlan;
  earnings: GroomerEarnings | null; // this month so far
  timeClock: boolean; // clock in / out is on (TIME_CLOCK)
  clock: ClockStatus | null; // null: off, or couldn't load
  lang: OwnerLanguage; // the salon owner's language (app/lib/i18n/owner.ts): the page shows in it
};

/* The site and groomer a private link belongs to, or null when it's wrong, reset or no longer allowed. */
export async function staffFromLink(
  siteId: string,
  staffId: string,
  key: string
): Promise<{ customer: CustomerConfig; member: StaffMember; groomer: { id: string; name: string; color: string } } | null> {
  if (!siteId || !staffId || !/^[A-Za-z0-9_-]{32}$/.test(key)) return null;
  const { data } = await getSupabase().from("sites").select("data").eq("site_id", siteId).maybeSingle();
  const customer = (data?.data as CustomerConfig | undefined) ?? null;
  if (!customer || customer.templateId !== "pet") return null;

  const member = (customer.staff?.members ?? []).find((m) => m.id === staffId && !m.hidden);
  if (!member || !keysMatch(staffDayKey(siteId, member), key)) return null;

  // Still on the team with a seat, on a plan with Upcoming (Pro or the free start).
  const groomers = await loadGroomers(siteId, customer);
  const groomer = groomers.find((g) => g.id === staffId);
  if (!groomer || !(await getEntitlements(siteId, customer)).upcoming) return null;
  return { customer, member, groomer: { id: groomer.id, name: groomer.name, color: groomer.color } };
}

/* The groomer's day, or null when the link is wrong, reset or no longer allowed. */
export async function loadStaffDay(siteId: string, staffId: string, key: string): Promise<StaffDay | null> {
  const access = await staffFromLink(siteId, staffId, key);
  if (!access) return null;
  const { customer, groomer } = access;

  const plan = await getDayPlan(siteId, customer, [localDate(customer, 0), localDate(customer, 1)], {
    privateNotes: true,
    staffId,
    hidePhones: customer.staff?.showPhones !== true,
  });
  const today = localDate(customer, 0);
  const earnings = await groomerEarnings(siteId, customer, staffId, `${today.slice(0, 8)}01`, today).catch((e) => {
    console.error("Groomer earnings failed:", e);
    return null;
  });
  const clock = TIME_CLOCK
    ? await clockStatus(siteId, customer, staffId).catch((e) => {
        console.error("Clock status failed:", e);
        return null;
      })
    : null;

  return {
    groomer,
    businessName: customer.businessName || "Your salon",
    currency: currencySymbol(customer),
    plan,
    earnings,
    timeClock: TIME_CLOCK,
    clock,
    lang: ownerLanguage(customer),
  };
}
