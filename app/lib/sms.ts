import "server-only";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { withEntitlements } from "@/app/lib/plan";
import { cleanPhone, formatPhone } from "@/app/lib/phone";
import { businessInCanada, isCanadianMobile } from "@/app/lib/canada";
import { PRO_PLUS_TEXTS } from "@/app/lib/petPlans";
import { STAFF_TEXTS } from "@/app/lib/staff";
import { clientLanguage, intlLocale, type ClientLanguage } from "@/app/lib/i18n";
import { smsAt, smsReminder } from "@/app/lib/i18n/text/smsReminder";

/*
 * Automatic text reminders (Pro Plus, pet grooming), sent with Twilio.
 *
 * Two modes, the owner switches in the editor (customer.sms.autoReminders):
 * - off (default): the one-tap "💬 Text" buttons, sent from the groomer's
 *   own phone (components/pet/TextButtons.tsx). Free, nothing here runs.
 * - on (Pro Plus): the client gets a text the day before (same time as the reminder
 *   email), if they ticked "Text me a reminder" when booking.
 *
 * The reminder is scheduled with Twilio when the booking is confirmed or
 * moved, cancelled with it, and picked up by the daily cron when the
 * visit is more than 34 days away. One shared SimpleBookMe number sends
 * (or the site's own Messaging Service, site_subscriptions.sms_service_sid).
 * Clients can reply: app/api/sms/inbound and app/lib/smsInbox.ts (two-way).
 *
 * Platform switch: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and
 * TWILIO_MESSAGING_SERVICE_SID must be set (and SMS_REMINDERS not "off").
 * SMS_MONTHLY_CAP (default PRO_PLUS_TEXTS = 300) limits texts sent per site
 * per month: reminders and the groomer's replies (incoming texts don't count).
 * Teams get STAFF_TEXTS (200) more for each paid groomer seat (app/lib/staff.ts).
 *
 * Canada only (app/lib/canada.ts), so the bill can't run away:
 * - only businesses in Canada send texts, and only to Canadian numbers;
 * - SMS_PLATFORM_MONTHLY_CAP (default 3000) stops ALL texts once the whole
 *   platform has sent that many this month;
 * - also set Twilio Geo Permissions to Canada only (Twilio Console).
 * SQL: supabase/sms_vaccines.sql, supabase/sms_two_way.sql.
 */

const MIN = 60_000;
const REMINDER_BEFORE_MS = 24 * 60 * MIN; // same as the reminder email
const TWILIO_MIN_AHEAD_MS = 16 * MIN; // Twilio schedules 15 min .. 35 days ahead
const TWILIO_MAX_AHEAD_MS = 34 * 24 * 60 * MIN;
const SEND_NOW_IF_VISIT_AFTER_MS = 3 * 60 * MIN; // booked late: text now if the visit is 3+ h away

export type SmsState = "scheduled" | "sent" | "skipped" | "failed" | "opted_out" | "canceled";

export function smsConfigured(): boolean {
  return Boolean(
    process.env.SMS_REMINDERS !== "off" &&
      process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_MESSAGING_SERVICE_SID
  );
}

/* Every site together, per calendar month (UTC). */
export const platformMonthlyCap = () => {
  const n = Number(process.env.SMS_PLATFORM_MONTHLY_CAP);
  return Number.isFinite(n) && n >= 0 ? n : 3000;
};

/* Texts a site may send this month: the base allowance + STAFF_TEXTS per paid groomer seat. */
export const monthlyCap = (staffSeats = 0) => {
  const n = Number(process.env.SMS_MONTHLY_CAP);
  return (Number.isFinite(n) && n >= 0 ? n : PRO_PLUS_TEXTS) + Math.max(0, staffSeats) * STAFF_TEXTS;
};

/* Paid groomer seats (site_subscriptions.staff_seats, supabase/staff.sql); 0 if unknown. */
export async function paidStaffSeats(siteId: string): Promise<number> {
  const { data, error } = await getSupabase().from("site_subscriptions").select("staff_seats").eq("site_id", siteId).maybeSingle();
  return error ? 0 : Math.max(0, Number(data?.staff_seats) || 0);
}

/* This site's monthly text allowance. */
export const siteTextCap = async (siteId: string) => monthlyCap(await paidStaffSeats(siteId));

/* The site sends automatic reminders: platform on, owner switched it on, Pro Plus plan. */
export function autoRemindersOn(customer: CustomerConfig | null | undefined): boolean {
  if (!customer || !smsConfigured()) return false;
  if (customer.templateId !== "pet" || customer.sms?.autoReminders !== true) return false;
  if (!businessInCanada(customer)) return false; // Pro Plus is Canada only
  return customer.entitlements?.autoTexts === true;
}

/* ---------------- message ---------------- */

function whenText(row: Row, customer: CustomerConfig): string {
  const tz = customer.timeZone?.trim();
  const at = new Date(String(row.appointment_at));
  if (tz && !Number.isNaN(at.getTime())) {
    try {
      const day = at.toLocaleDateString("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric" });
      const time = at.toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" });
      return `${day} at ${time}`;
    } catch {
      // bad time zone: fall through
    }
  }
  const date = String(row.appointment_date ?? "");
  const [h, m] = String(row.appointment_time ?? "00:00").slice(0, 5).split(":").map(Number);
  const d = new Date(`${date}T12:00:00Z`);
  const day = Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
  const time = `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  return `${day} at ${time}`;
}

/* The appointment's day and time in a client language other than English. */
function localWhen(row: Row, customer: CustomerConfig, lang: Exclude<ClientLanguage, "en">): string {
  const locale = intlLocale(lang);
  const tz = customer.timeZone?.trim();
  const at = new Date(String(row.appointment_at));
  const dayOpts = { weekday: "short", month: "short", day: "numeric" } as const;
  if (tz && !Number.isNaN(at.getTime())) {
    try {
      return `${at.toLocaleDateString(locale, { ...dayOpts, timeZone: tz })} ${smsAt[lang]} ${at.toLocaleTimeString(locale, { timeZone: tz, hour: "numeric", minute: "2-digit" })}`;
    } catch {
      // bad time zone: fall through
    }
  }
  const date = String(row.appointment_date ?? "");
  const [h, m] = String(row.appointment_time ?? "00:00").slice(0, 5).split(":").map(Number);
  const d = new Date(`${date}T12:00:00Z`);
  const day = Number.isNaN(d.getTime()) ? date : d.toLocaleDateString(locale, { ...dayOpts, timeZone: "UTC" });
  const clock = new Date(Date.UTC(2000, 0, 1, h || 0, m || 0)).toLocaleTimeString(locale, { timeZone: "UTC", hour: "numeric", minute: "2-digit" });
  return `${day} ${smsAt[lang]} ${clock}`;
}

export function reminderText(row: Row, customer: CustomerConfig): string {
  const lang = clientLanguage(customer);
  if (lang !== "en") {
    const phone = customer.contact?.phone?.trim();
    return smsReminder[lang]({
      business: (customer.businessName || "").replace(/\s+/g, " ").trim().slice(0, 40),
      pet: String(row.pet_name ?? "").trim(),
      service: String(row.service ?? "").trim().slice(0, 80),
      when: localWhen(row, customer, lang).replace(/\.$/, ""), // "2:00 p.m." + "." -> one period
      phone: phone ? formatPhone(cleanPhone(phone) ?? phone) || phone : "",
    });
  }
  const business = (customer.businessName || "your groomer").replace(/\s+/g, " ").trim().slice(0, 40);
  const pet = String(row.pet_name ?? "").trim();
  const service = String(row.service ?? "appointment").trim().slice(0, 80);
  const phone = customer.contact?.phone?.trim();
  const call = phone ? ` or call ${formatPhone(cleanPhone(phone) ?? phone) || phone}` : "";
  const contact = ` Need to change it? Reply to this text${call}.`;
  return `Reminder from ${business}: ${pet ? `${pet}'s` : "your"} ${service} is on ${whenText(row, customer)}.${contact} Reply STOP to opt out.`;
}

/* ---------------- Twilio ---------------- */

type TwilioResult = { ok: true; sid: string; status: string } | { ok: false; code: number | null; message: string };

async function twilio(path: string, form: Record<string, string>): Promise<TwilioResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}${path}`, {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(form).toString(),
    });
    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok) return { ok: false, code: Number(json?.code) || null, message: String(json?.message ?? res.statusText) };
    return { ok: true, sid: String(json?.sid ?? ""), status: String(json?.status ?? "") };
  } catch (error) {
    return { ok: false, code: null, message: error instanceof Error ? error.message : String(error) };
  }
}

/* serviceSid: the site's own Messaging Service (its own number), else the shared one. */
export function sendText(to: string, body: string, sendAt?: Date, serviceSid?: string | null): Promise<TwilioResult> {
  // Last line of defence: nothing is ever sent outside Canada.
  if (!isCanadianMobile(to)) return Promise.resolve({ ok: false, code: null, message: "Not a Canadian mobile number" });
  return twilio("/Messages.json", {
    To: to,
    MessagingServiceSid: serviceSid || process.env.TWILIO_MESSAGING_SERVICE_SID!,
    Body: body,
    ...(sendAt ? { ScheduleType: "fixed", SendAt: sendAt.toISOString() } : {}),
  });
}

export const cancelText = (messageSid: string) => twilio(`/Messages/${messageSid}.json`, { Status: "canceled" });

/* The site's own Messaging Service SID (MG...), or null for the shared number. */
export async function siteServiceSid(siteId: string): Promise<string | null> {
  const { data, error } = await getSupabase().from("site_subscriptions").select("sms_service_sid").eq("site_id", siteId).maybeSingle();
  if (error) return null; // column not added yet (supabase/sms_two_way.sql)
  const sid = String(data?.sms_service_sid ?? "").trim();
  return /^MG[0-9a-f]{32}$/i.test(sid) ? sid : null;
}

/*
 * Insert into sms_messages. The two-way columns (direction, client_phone,
 * body) are dropped and retried if supabase/sms_two_way.sql isn't run yet,
 * so the monthly caps keep counting either way.
 */
export async function insertSmsRow(row: Record<string, unknown>): Promise<boolean> {
  const db = getSupabase().from("sms_messages");
  let { error } = await db.insert(row);
  if (error && /direction|client_phone|body|read_at/.test(error.message)) {
    const { direction: _d, client_phone: _c, body: _b, read_at: _r, ...base } = row;
    void _d; void _c; void _b; void _r;
    ({ error } = await getSupabase().from("sms_messages").insert(base));
  }
  if (error) console.error("Logging text failed:", error.message);
  return !error;
}

/* null when the site may send one more text this month, else why not. Never sends unchecked. */
export async function capReason(siteId: string): Promise<string | null> {
  try {
    const cap = await siteTextCap(siteId);
    if ((await usedThisMonth(siteId)) >= cap) return `You've used all ${cap} texts for this month. They reset on the 1st.`;
    if ((await usedThisMonth(null)) >= platformMonthlyCap()) {
      console.error(`Texts paused: the platform reached ${platformMonthlyCap()} texts this month (SMS_PLATFORM_MONTHLY_CAP).`);
      return "Texting is paused for the moment. Please try again later or call the client.";
    }
    return null;
  } catch (error) {
    console.error("Text cap check failed:", error);
    return "Couldn't check your text allowance. Please try again.";
  }
}

/* ---------------- appointments ---------------- */

type Row = Record<string, unknown>;

const supabase = () => getSupabase();

async function save(row: Row, patch: { sid?: string | null; at?: string | null; state: SmsState }) {
  const { error } = await supabase()
    .from("booking_appointments")
    .update({
      ...(patch.sid !== undefined ? { sms_reminder_sid: patch.sid } : {}),
      ...(patch.at !== undefined ? { sms_reminder_at: patch.at } : {}),
      sms_reminder_state: patch.state,
    })
    .eq("event_uid", String(row.event_uid))
    .eq("site_id", String(row.site_id));
  if (error) console.error("Saving text reminder state failed:", error.message);
}

async function log(row: Row, status: string, extra: { sid?: string; sendAt?: Date; error?: string; body?: string }) {
  const phone = String(row.customer_phone ?? "");
  await insertSmsRow({
    site_id: String(row.site_id),
    event_uid: String(row.event_uid),
    kind: "reminder",
    to_phone: phone,
    client_phone: cleanPhone(phone) ?? phone,
    direction: "out",
    body: extra.body ?? null,
    twilio_sid: extra.sid ?? null,
    status,
    send_at: extra.sendAt?.toISOString() ?? null,
    error: extra.error?.slice(0, 300) ?? null,
  });
}

/* Texts scheduled or sent this month: one site's, or every site's (siteId null). */
export async function usedThisMonth(siteId: string | null): Promise<number> {
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  let q = supabase()
    .from("sms_messages")
    .select("id", { count: "exact", head: true })
    .in("status", ["scheduled", "sent"])
    .gte("created_at", start.toISOString());
  if (siteId) q = q.eq("site_id", siteId);
  const { count, error } = await q;
  if (error) throw new Error(`sms_messages: ${error.message}`);
  return count ?? 0;
}

async function markCanceled(sid: string) {
  await supabase().from("sms_messages").update({ status: "canceled" }).eq("twilio_sid", sid);
}

/* Cancel a scheduled reminder (appointment cancelled or moved). Best-effort. */
export async function cancelSmsReminder(row: Row | null | undefined) {
  const sid = row?.sms_reminder_sid ? String(row.sms_reminder_sid) : "";
  if (!sid || row?.sms_reminder_state !== "scheduled" || !smsConfigured()) return;
  const r = await cancelText(sid);
  if (!r.ok) console.warn("Could not cancel scheduled text", sid, r.message);
  else await markCanceled(sid);
}

/*
 * Make sure this appointment's reminder text is right: scheduled for the
 * day before, moved if the visit moved, nothing if the client didn't ask
 * or the site doesn't send texts. Safe to call again and again.
 */
export async function ensureSmsReminder(row: Row, customerIn?: CustomerConfig | null, now = Date.now()) {
  if (!smsConfigured()) return;
  const siteId = String(row.site_id ?? "");
  const phone = String(row.customer_phone ?? "").trim();
  const visitMs = new Date(String(row.appointment_at)).getTime();
  if (!siteId || !Number.isFinite(visitMs)) return;

  let customer = customerIn ?? null;
  if (!customer) {
    const { data } = await supabase().from("sites").select("data").eq("site_id", siteId).maybeSingle();
    customer = (data?.data as CustomerConfig) ?? null;
  }
  if (customer && !customer.entitlements) customer = await withEntitlements(siteId, customer);

  const wanted = row.sms_consent === true && Boolean(phone) && visitMs > now && autoRemindersOn(customer);
  const target = new Date(visitMs - REMINDER_BEFORE_MS);
  const currentSid = row.sms_reminder_sid ? String(row.sms_reminder_sid) : "";
  const currentAt = row.sms_reminder_at ? new Date(String(row.sms_reminder_at)).getTime() : NaN;

  // Already right: scheduled / sent for this time.
  if (wanted && currentSid && currentAt === target.getTime() && ["scheduled", "sent"].includes(String(row.sms_reminder_state))) return;
  if (row.sms_reminder_state === "opted_out") return;

  // Visit moved (or texts switched off): cancel the old one.
  if (currentSid && row.sms_reminder_state === "scheduled") {
    await cancelSmsReminder(row);
    await save(row, { sid: null, at: null, state: "canceled" });
  }
  if (!wanted) return;

  const ahead = target.getTime() - now;
  let sendAt: Date | undefined;
  if (ahead > TWILIO_MAX_AHEAD_MS) return; // the daily cron schedules it later
  if (ahead >= TWILIO_MIN_AHEAD_MS) sendAt = target;
  else if (visitMs - now < SEND_NOW_IF_VISIT_AFTER_MS) {
    await save(row, { sid: null, at: null, state: "skipped" });
    return;
  } // else: booked inside the last day, text now

  // Canada only: never text a number outside Canada (US needs carrier
  // registration, overseas is expensive).
  if (!isCanadianMobile(phone)) {
    await log(row, "skipped", { error: "Not a Canadian mobile number" });
    await save(row, { sid: null, at: null, state: "skipped" });
    return;
  }

  const capped = await capReason(siteId);
  if (capped) {
    console.warn(`Text reminder skipped for ${siteId}: ${capped}`);
    // Couldn't count: leave it for the next try (never risk an unchecked bill).
    if (!capped.startsWith("Couldn't")) await save(row, { sid: null, at: null, state: "skipped" });
    return;
  }

  const body = reminderText(row, customer!);
  const result = await sendText(phone, body, sendAt, await siteServiceSid(siteId));
  if (result.ok) {
    await log(row, sendAt ? "scheduled" : "sent", { sid: result.sid, sendAt, body });
    await save(row, { sid: result.sid, at: target.toISOString(), state: sendAt ? "scheduled" : "sent" });
    return;
  }
  // 21610: the client replied STOP to our number before.
  const optedOut = result.code === 21610;
  await log(row, "failed", { error: `${result.code ?? ""} ${result.message}` });
  await save(row, { sid: null, at: null, state: optedOut ? "opted_out" : "failed" });
  if (!optedOut) console.error("Text reminder failed:", result.code, result.message);
}

/* Load the appointment, then ensureSmsReminder (confirm route, recurring visits). */
export async function ensureSmsReminderFor(siteId: string, eventUID: string, customer?: CustomerConfig | null) {
  if (!smsConfigured()) return;
  const { data, error } = await supabase()
    .from("booking_appointments")
    .select("*")
    .eq("site_id", siteId)
    .eq("event_uid", eventUID)
    .maybeSingle();
  if (error || !data) return;
  await ensureSmsReminder(data as Row, customer);
}

/* Daily cron: visits that came within Twilio's window and still need a text. */
export async function scheduleDueSmsReminders(now = Date.now()) {
  if (!smsConfigured()) return { checked: 0 };
  const { data, error } = await supabase()
    .from("booking_appointments")
    .select("*")
    .eq("sms_consent", true)
    .is("sms_reminder_sid", null)
    .is("sms_reminder_state", null)
    .gt("appointment_at", new Date(now).toISOString())
    .lte("appointment_at", new Date(now + REMINDER_BEFORE_MS + TWILIO_MAX_AHEAD_MS).toISOString())
    .limit(200);
  if (error) {
    // Columns not added yet (supabase/sms_vaccines.sql).
    console.error("Text reminder lookup failed:", error.message);
    return { checked: 0 };
  }
  const sites = new Map<string, CustomerConfig | null>();
  for (const row of data ?? []) {
    const siteId = String(row.site_id);
    if (!sites.has(siteId)) {
      const { data: site } = await supabase().from("sites").select("data").eq("site_id", siteId).maybeSingle();
      sites.set(siteId, site?.data ? await withEntitlements(siteId, site.data as CustomerConfig) : null);
    }
    await ensureSmsReminder(row, sites.get(siteId), now).catch((e) => console.error("Text reminder failed:", e));
  }
  return { checked: data?.length ?? 0 };
}
