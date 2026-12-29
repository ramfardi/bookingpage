import { trackEmailUsage } from "@/app/lib/emailUsage";
import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { bookingUrl } from "@/app/lib/rebookReminders";
import { waitlistOpeningEmail } from "@/app/lib/email/appointmentEmails";

/*
 * Waitlist / fill cancellations (supabase/phase4.sql).
 * Clients with no suitable time join with a date range. When an
 * appointment is cancelled, the first few people waiting for that day
 * get an email with a link straight to that time. First to book (and
 * be confirmed) gets it.
 */

export const MAX_RANGE_DAYS = 31;
export const NOTIFY_PER_OPENING = 5;

export type WaitlistEntry = {
  id: string;
  site_id: string;
  client_email: string;
  client_name: string | null;
  pet_name: string | null;
  service: string | null;
  date_from: string; // YYYY-MM-DD
  date_to: string;
  note: string | null;
  notified_count: number;
  last_notified_at: string | null;
  created_at: string;
};

const text = (v: unknown, max: number) => {
  const s = String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  return s || null;
};
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

export function validateEntry(input: Record<string, unknown>, today: string) {
  const email = String(input.email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Please enter a valid email.");
  const from = isDate(input.dateFrom) ? input.dateFrom : null;
  const to = isDate(input.dateTo) ? input.dateTo : from;
  if (!from || !to || to < from) throw new Error("Please choose the dates that work for you.");
  if (to < today) throw new Error("Please choose dates in the future.");
  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
  if (days > MAX_RANGE_DAYS) throw new Error(`Please choose a range of up to ${MAX_RANGE_DAYS} days.`);
  return {
    client_email: email,
    client_name: text(input.name, 100),
    pet_name: text(input.petName, 50),
    service: text(input.service, 200),
    date_from: from < today ? today : from,
    date_to: to,
    note: text(input.note, 300),
  };
}

export async function addToWaitlist(siteId: string, input: Record<string, unknown>, today: string) {
  const entry = validateEntry(input, today);
  const supabase = getSupabase();
  // One live entry per client per site: update it instead of piling up.
  await supabase.from("waitlist").delete().eq("site_id", siteId).eq("client_email", entry.client_email);
  const { error } = await supabase.from("waitlist").insert({ id: crypto.randomUUID(), site_id: siteId, ...entry });
  if (error) throw new Error(`waitlist: ${error.message}`);
  return entry;
}

export async function listWaitlist(siteId: string, today: string): Promise<WaitlistEntry[]> {
  const supabase = getSupabase();
  await supabase.from("waitlist").delete().eq("site_id", siteId).lt("date_to", today); // expired
  const { data, error } = await supabase
    .from("waitlist")
    .select("*")
    .eq("site_id", siteId)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) throw new Error(`waitlist: ${error.message}`);
  return (data ?? []) as WaitlistEntry[];
}

export async function removeFromWaitlist(siteId: string, id: string) {
  await getSupabase().from("waitlist").delete().eq("site_id", siteId).eq("id", id);
}

const sameService = (a?: string | null, b?: string | null) =>
  !a || !b || a.trim().toLowerCase() === b.trim().toLowerCase();

/*
 * A time just opened up (an appointment was cancelled): email the first
 * people waiting for that date. Best-effort: never blocks a cancellation.
 */
export async function notifyWaitlist(
  siteId: string,
  customer: CustomerConfig,
  opening: { date: string; time: string; service?: string | null }
): Promise<number> {
  if (customer.entitlements && customer.entitlements.tier !== "pro") return 0; // Pro feature
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("waitlist")
    .select("*")
    .eq("site_id", siteId)
    .lte("date_from", opening.date)
    .gte("date_to", opening.date)
    .order("created_at", { ascending: true })
    .limit(50);
  if (error || !data?.length) return 0;

  const matches = (data as WaitlistEntry[]).filter((e) => sameService(e.service, opening.service)).slice(0, NOTIFY_PER_OPENING);
  if (!matches.length) return 0;

  const base = bookingUrl(customer);
  const resend = new Resend(process.env.RESEND_API_KEY!);
  const sender = (customer.businessName || "Your groomer").replace(/[\r\n"<>]/g, " ").trim().slice(0, 60) || "Your groomer";
  const replyTo =
    customer.email?.replyTo?.trim() || customer.contact?.email?.trim() || customer.email?.bookingNotifications?.trim();

  let sent = 0;
  for (const entry of matches) {
    const service = opening.service || entry.service || "";
    const link =
      base && !customer.booking?.is_external
        ? `${base}?${new URLSearchParams({ ...(service ? { service } : {}), date: opening.date, time: opening.time }).toString()}`
        : base;
    const email = waitlistOpeningEmail({
      customer,
      clientName: entry.client_name,
      petName: entry.pet_name,
      service,
      date: opening.date,
      time: opening.time,
      bookingUrl: link,
    });
    const { error: sendError } = await resend.emails.send(
      {
        from: `${sender} <booking@simplebookme.com>`,
        to: entry.client_email,
        ...(replyTo ? { replyTo } : {}),
        subject: email.subject,
        html: email.html,
        text: email.text,
        tags: [{ name: "category", value: "waitlist_opening" }],
      },
      { idempotencyKey: `waitlist/${entry.id}/${opening.date}/${opening.time}`.slice(0, 256) }
    );
    if (sendError) {
      console.error("Waitlist email failed:", sendError);
      continue;
    }
    sent += 1;
    await trackEmailUsage(siteId);
    await supabase
      .from("waitlist")
      .update({ notified_count: entry.notified_count + 1, last_notified_at: new Date().toISOString() })
      .eq("id", entry.id);
  }
  return sent;
}
