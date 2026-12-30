import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { withEntitlements } from "@/app/lib/plan";
import { businessInCanada, isCanadianMobile } from "@/app/lib/canada";
import { cleanPhone, formatPhone, smsLink } from "@/app/lib/phone";
import { EmailBuilder, SIMPLEBOOKME_THEME, ACCENTS, bold, link, join, themeFor } from "@/app/lib/email/template";
import { capReason, insertSmsRow, monthlyCap, sendSiteText, sendText, siteTextCap, siteServiceSid, smsConfigured, usedThisMonth } from "@/app/lib/sms";
import { FORWARD_REPLIES_ENABLED, textsAllowed } from "@/app/lib/messaging";

/*
 * Two-way texting (Pro Plus, pet grooming).
 *
 * Incoming (app/api/sms/inbound): a client texts our number back. The text
 * goes to the site that last texted that number (or the site whose own
 * Messaging Service received it), is saved in sms_messages (direction
 * "in"), and the groomer gets an email.
 *
 * The editor's Texts inbox (app/api/site/[siteId]/texts) lists the
 * conversations and lets the groomer reply. Replies count toward the
 * monthly cap (app/lib/sms.ts) and only go to numbers that are already
 * this site's clients, so the inbox can't be used to text strangers.
 * SQL: supabase/sms_two_way.sql.
 */

const db = () => getSupabase();
const MAX_REPLY = 480; // 3 text segments
const EMAIL_QUIET_MS = 10 * 60_000; // one email per conversation per 10 minutes
const HISTORY_DAYS = 120;

export type SmsMessage = {
  id: string;
  direction: "in" | "out";
  kind: string; // reminder | reply | inbound
  body: string | null;
  status: string;
  at: string; // created_at, or send_at for scheduled reminders
  read: boolean;
};

export type Conversation = {
  phone: string;
  name: string | null;
  last: SmsMessage;
  unread: number;
};

const OPT_OUT = /^\s*(stop|stopall|unsubscribe|cancel|end|quit|arret|arrêt)\s*[.!]*\s*$/i;

/* ---------------- incoming ---------------- */

/* Which site an incoming text belongs to: own Messaging Service first, else whoever texted this number last. */
export async function siteForIncoming(from: string, serviceSid: string | null): Promise<string | null> {
  const shared = process.env.TWILIO_MESSAGING_SERVICE_SID;
  if (serviceSid && serviceSid !== shared) {
    const { data } = await db().from("site_subscriptions").select("site_id").eq("sms_service_sid", serviceSid).maybeSingle();
    if (data?.site_id) return String(data.site_id);
  }
  const { data, error } = await db()
    .from("sms_messages")
    .select("site_id")
    .eq("client_phone", from)
    .eq("direction", "out")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) console.error("Routing incoming text failed (is supabase/sms_two_way.sql run?):", error.message);
  if (data?.site_id) return String(data.site_id);

  // Fallback: the site whose most recent appointment has this number (e.g. the
  // text that went out wasn't logged with the client's number).
  const { data: appt } = await db()
    .from("booking_appointments")
    .select("site_id")
    .eq("customer_phone", from)
    .order("appointment_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return appt?.site_id ? String(appt.site_id) : null;
}

/* Most recent client name for each phone number on this site. */
async function namesFor(siteId: string, phones: string[]): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  if (!phones.length) return names;
  const { data } = await db()
    .from("booking_appointments")
    .select("customer_phone, customer_name, appointment_at")
    .eq("site_id", siteId)
    .in("customer_phone", phones.slice(0, 200))
    .order("appointment_at", { ascending: false })
    .limit(1000);
  for (const r of data ?? []) {
    const phone = String(r.customer_phone ?? "");
    const name = String(r.customer_name ?? "").trim();
    if (phone && name && !names.has(phone)) names.set(phone, name);
  }
  return names;
}

export async function recordIncoming(input: {
  siteId: string;
  from: string;
  to: string;
  body: string;
  messageSid: string;
}): Promise<void> {
  const body = input.body.slice(0, 1600);
  // Twilio retries webhooks: skip a message we already saved.
  const { data: dupe } = await db().from("sms_messages").select("id").eq("twilio_sid", input.messageSid).maybeSingle();
  if (dupe) return;

  // The last text from this client, to keep the groomer's inbox from flooding with emails.
  const { data: previous } = await db()
    .from("sms_messages")
    .select("created_at")
    .eq("site_id", input.siteId)
    .eq("client_phone", input.from)
    .eq("direction", "in")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const saved = await insertSmsRow({
    site_id: input.siteId,
    kind: "inbound",
    direction: "in",
    to_phone: input.to,
    client_phone: input.from,
    body,
    twilio_sid: input.messageSid,
    status: "received",
  });
  if (!saved) return;

  const recent = previous?.created_at && Date.now() - new Date(previous.created_at).getTime() < EMAIL_QUIET_MS;
  if (!recent) await emailOwner(input.siteId, input.from, body).catch((e) => console.error("Text notification email failed:", e));
  await forwardToOwner(input.siteId, input.from, body).catch((e) => console.error("Forwarding the text failed:", e));
}

/*
 * A client's text reply, forwarded (Pro Plus, app/lib/messaging.ts):
 * - to the groomer they're booked with (their next appointment, else the
 *   latest), when that groomer has a private cell (Team tab);
 *   . "Groomers can reply" on ($8 seats): the groomer answers by replying;
 *   . receive-only ($5 seats): the text says plainly that replying won't
 *     reach the client, and gives the client's number to call or text;
 * - to the owner's private cell when there's no groomer cell, and as a
 *   copy when the owner asked for one (staff.ownerCopyReplies).
 * Never back to the number that sent it (that would loop).
 */
async function forwardToOwner(siteId: string, from: string, body: string) {
  const { data: site } = await db().from("sites").select("data").eq("site_id", siteId).maybeSingle();
  if (!site?.data) return;
  const customer = await withEntitlements(siteId, site.data as CustomerConfig);
  if (!FORWARD_REPLIES_ENABLED || !textsAllowed(customer) || customer.messaging?.forwardReplies === false) return;

  const sender = cleanPhone(from);
  const owner = cleanPhone(customer.messaging?.ownerCell);
  const groomer = await groomerFor(siteId, customer, from);
  const name = (await namesFor(siteId, [from])).get(from) ?? null;
  const who = name ? `${name} (${formatPhone(from) || from})` : formatPhone(from) || from;
  const text = body.slice(0, 400);
  const send = (to: string, tail: string) =>
    sendSiteText({ siteId, to, body: `💬 ${who}: ${text} ${tail}`, kind: "forward", eventUID: `${FORWARD_TAG}${from}`, toOwner: true }).then((r) => {
      if (!r.ok) console.warn("Forward not sent:", r.reason);
    });

  const groomerCell = groomer ? cleanPhone(groomer.cell) : null;
  if (groomerCell && groomerCell !== sender) {
    const canReply = customer.staff?.groomerReplies === true;
    await send(
      groomerCell,
      canReply
        ? `(Reply here to answer ${name ?? "them"}.)`
        : `(Replying here won't reach ${name ?? "the client"}. To change anything, call or text them at ${formatPhone(from) || from}.)`
    );
    if (customer.staff?.ownerCopyReplies && owner && owner !== groomerCell && owner !== sender) {
      await send(owner, `(Sent to ${groomer!.name}. Reply here to answer ${name ?? "them"}.)`);
    }
    return;
  }
  if (owner && owner !== sender) await send(owner, `(Reply here to answer ${name ?? "them"}.)`);
}

/* The groomer a client is booked with: their next appointment's, else their latest's. */
async function groomerFor(siteId: string, customer: CustomerConfig, phone: string) {
  const members = (customer.staff?.members ?? []).filter((m) => !m.hidden && cleanPhone(m.cell));
  if (!members.length) return null;
  const now = new Date().toISOString();
  const { data: next } = await db()
    .from("booking_appointments")
    .select("staff_id")
    .eq("site_id", siteId)
    .eq("customer_phone", phone)
    .gte("appointment_at", now)
    .order("appointment_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  let staffId = (next?.staff_id as string | null) ?? null;
  if (!next) {
    const { data: last } = await db()
      .from("booking_appointments")
      .select("staff_id")
      .eq("site_id", siteId)
      .eq("customer_phone", phone)
      .order("appointment_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    staffId = (last?.staff_id as string | null) ?? null;
  }
  return members.find((m) => m.id === staffId) ?? null;
}

const FORWARD_TAG = "fwd:";
const RELAY_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/*
 * The owner or a groomer replies, from their private cell, to a forwarded
 * text: their message goes to that client (the one in the most recent
 * forward to this cell, within 7 days), from the same number the client has
 * been texting. Counts toward the monthly texts and shows in 💬 Texts.
 * Groomers only when "Groomers can reply" is on ($8 seats); a receive-only
 * groomer is told (once per text) to call or text the client directly.
 * Returns true when the text came from the owner / a groomer (handled).
 */
export async function ownerReply(from: string, body: string): Promise<boolean> {
  const { data } = await db()
    .from("sms_messages")
    .select("site_id, event_uid, created_at")
    .eq("kind", "forward")
    .eq("to_phone", from)
    .gte("created_at", new Date(Date.now() - RELAY_WINDOW_MS).toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const tag = String(data?.event_uid ?? "");
  if (!data?.site_id || !tag.startsWith(FORWARD_TAG)) return false;

  const siteId = String(data.site_id);
  const client = tag.slice(FORWARD_TAG.length);
  const { data: site } = await db().from("sites").select("data").eq("site_id", siteId).maybeSingle();
  if (!site?.data) return true;
  const customer = await withEntitlements(siteId, site.data as CustomerConfig);
  if (!FORWARD_REPLIES_ENABLED || !textsAllowed(customer)) return false;

  const sender = cleanPhone(from);
  const isOwner = sender && cleanPhone(customer.messaging?.ownerCell) === sender;
  const groomer = (customer.staff?.members ?? []).find((m) => !m.hidden && sender && cleanPhone(m.cell) === sender);
  if (!isOwner && !groomer) return false;

  // A receive-only groomer ($5 seat): replying here doesn't reach the client.
  if (!isOwner && customer.staff?.groomerReplies !== true) {
    const name = (await namesFor(siteId, [client])).get(client) ?? "the client";
    await sendSiteText({
      siteId,
      to: from,
      body: `Your reply wasn't sent: replies to this number don't reach clients. Please call or text ${name} directly at ${formatPhone(client) || client}.`,
      kind: "forward",
      toOwner: true,
    }).catch(() => {});
    return true;
  }

  try {
    await sendReply(siteId, customer, client, body);
  } catch (error) {
    const reason = error instanceof TextError ? error.message : "Couldn't send it.";
    console.warn("Reply not passed on:", reason);
    // Tell the sender, so they know to call instead.
    await sendSiteText({ siteId, to: from, body: `Not sent to your client: ${reason} Please call them or use 💬 Texts.`, kind: "forward", toOwner: true }).catch(() => {});
  }
  return true;
}

async function emailOwner(siteId: string, from: string, body: string) {
  const { data: site } = await db().from("sites").select("data, owner_email").eq("site_id", siteId).maybeSingle();
  const customer = site?.data as CustomerConfig | undefined;
  const to = site?.owner_email || customer?.email?.bookingNotifications;
  if (!customer || !to) return;

  const name = (await namesFor(siteId, [from])).get(from) ?? null;
  const who = name ? `${name} (${formatPhone(from)})` : formatPhone(from);
  const stop = OPT_OUT.test(body);
  const business = customer.businessName?.trim() || "your business";

  const e = new EmailBuilder(
    customer ? { ...themeFor(customer), accent: ACCENTS.pet } : { ...SIMPLEBOOKME_THEME, accent: ACCENTS.pet },
    `${who}: ${body.slice(0, 90)}`
  );
  e.heading(`💬 New text from ${name ?? formatPhone(from)}`);
  e.callout(body, "info", who);
  if (stop) e.paragraph(bold("They replied **STOP**, so they won't get any more texts from you unless they reply START."));
  e.paragraph(
    join(
      "Reply from your editor: open your website editor (the private link in your welcome email) and tap ",
      bold("**💬 Texts**"),
      ". Or text them from your own phone: ",
      link(formatPhone(from), smsLink(from, "", false)),
      "."
    )
  );
  e.small("Replies from the Texts inbox count toward your monthly texts. Texts clients send you are free.");

  const { error } = await new Resend(process.env.RESEND_API_KEY!).emails.send(
    {
      from: process.env.RESEND_FROM_EMAIL || "SimpleBookMe <support@simplebookme.com>",
      to,
      subject: `💬 Text from ${name ?? formatPhone(from)} – ${business}`,
      ...e.build({ footer: ["You're receiving this because a client replied to a text from your SimpleBookMe site."] }),
      tags: [{ name: "category", value: "sms_inbound" }],
    },
    { idempotencyKey: `sms-in/${siteId}/${from}/${Math.floor(Date.now() / EMAIL_QUIET_MS)}` }
  );
  if (error) throw new Error(error.message);
}

/* ---------------- inbox ---------------- */

type DbRow = {
  id: string;
  direction: string | null;
  kind: string;
  body: string | null;
  status: string;
  created_at: string;
  send_at: string | null;
  read_at: string | null;
  client_phone: string | null;
  to_phone: string;
};

const toMessage = (r: DbRow): SmsMessage => ({
  id: r.id,
  direction: r.direction === "in" ? "in" : "out",
  kind: r.kind,
  body: r.body,
  status: r.status,
  at: r.status === "scheduled" && r.send_at ? r.send_at : r.created_at,
  read: r.direction !== "in" || Boolean(r.read_at),
});

const since = () => new Date(Date.now() - HISTORY_DAYS * 86_400_000).toISOString();

export async function listConversations(siteId: string): Promise<Conversation[]> {
  const { data, error } = await db()
    .from("sms_messages")
    .select("id, direction, kind, body, status, created_at, send_at, read_at, client_phone, to_phone")
    .eq("site_id", siteId)
    .in("status", ["sent", "scheduled", "received", "failed"])
    .gte("created_at", since())
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw new Error(`sms_messages: ${error.message}`);

  const byPhone = new Map<string, Conversation>();
  for (const r of (data ?? []) as DbRow[]) {
    const phone = r.client_phone || cleanPhone(r.to_phone) || r.to_phone;
    if (!phone) continue;
    const msg = toMessage(r);
    const c = byPhone.get(phone);
    if (!c) byPhone.set(phone, { phone, name: null, last: msg, unread: msg.read ? 0 : 1 });
    else if (!msg.read) c.unread += 1;
  }
  const list = [...byPhone.values()];
  const names = await namesFor(siteId, list.map((c) => c.phone));
  for (const c of list) c.name = names.get(c.phone) ?? null;
  // Unread first, then newest.
  return list.sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0) || b.last.at.localeCompare(a.last.at));
}

export async function getThread(siteId: string, phone: string): Promise<{ name: string | null; messages: SmsMessage[] }> {
  const { data, error } = await db()
    .from("sms_messages")
    .select("id, direction, kind, body, status, created_at, send_at, read_at, client_phone, to_phone")
    .eq("site_id", siteId)
    .eq("client_phone", phone)
    .in("status", ["sent", "scheduled", "received", "failed"])
    .order("created_at", { ascending: true })
    .limit(300);
  if (error) throw new Error(`sms_messages: ${error.message}`);
  const name = (await namesFor(siteId, [phone])).get(phone) ?? null;
  return { name, messages: ((data ?? []) as DbRow[]).map(toMessage) };
}

export async function markRead(siteId: string, phone: string) {
  await db()
    .from("sms_messages")
    .update({ read_at: new Date().toISOString() })
    .eq("site_id", siteId)
    .eq("client_phone", phone)
    .eq("direction", "in")
    .is("read_at", null);
}

export async function textUsage(siteId: string): Promise<{ used: number; cap: number }> {
  return { used: await usedThisMonth(siteId).catch(() => 0), cap: await siteTextCap(siteId).catch(() => monthlyCap()) };
}

/* ---------------- replies ---------------- */

export class TextError extends Error {
  constructor(message: string, public status = 400, public code?: string) {
    super(message);
  }
}

/* A number that has booked with this site, or has texted it. */
async function isSiteClient(siteId: string, phone: string): Promise<boolean> {
  const [appt, sms] = await Promise.all([
    db().from("booking_appointments").select("event_uid").eq("site_id", siteId).eq("customer_phone", phone).limit(1),
    db().from("sms_messages").select("id").eq("site_id", siteId).eq("client_phone", phone).limit(1),
  ]);
  return Boolean(appt.data?.length || sms.data?.length);
}

export async function sendReply(siteId: string, customerIn: CustomerConfig, phoneIn: string, bodyIn: string): Promise<SmsMessage> {
  if (!smsConfigured()) throw new TextError("Texting isn't switched on yet.", 503);
  const customer = customerIn.entitlements ? customerIn : await withEntitlements(siteId, customerIn);
  if (customer.templateId !== "pet" || customer.entitlements?.autoTexts !== true) {
    throw new TextError("Texting clients from here is part of Pro Plus.", 402, "PRO_PLUS_REQUIRED");
  }
  if (!businessInCanada(customer)) throw new TextError("Texting is available to businesses in Canada only.", 400, "CANADA_ONLY");

  const phone = cleanPhone(phoneIn) ?? "";
  if (!isCanadianMobile(phone)) throw new TextError("Texts can only go to Canadian mobile numbers.");
  const text = bodyIn.replace(/\s+\n/g, "\n").trim();
  if (!text) throw new TextError("Write a message first.");
  if (text.length > MAX_REPLY) throw new TextError(`Keep it under ${MAX_REPLY} characters.`);
  if (!(await isSiteClient(siteId, phone))) throw new TextError("You can only text clients who have booked with you or texted you.");

  const capped = await capReason(siteId);
  if (capped) throw new TextError(capped, 429, "TEXT_CAP");

  // The shared number texts for many businesses, so say who it's from.
  const business = (customer.businessName || "").replace(/\s+/g, " ").trim().slice(0, 40);
  const serviceSid = await siteServiceSid(siteId);
  const body = serviceSid || !business ? text : `${business}: ${text}`;

  const result = await sendText(phone, body, undefined, serviceSid);
  const row = {
    site_id: siteId,
    kind: "reply",
    direction: "out",
    to_phone: phone,
    client_phone: phone,
    body,
    twilio_sid: result.ok ? result.sid : null,
    status: result.ok ? "sent" : "failed",
    error: result.ok ? null : `${result.code ?? ""} ${result.message}`.slice(0, 300),
  };
  await insertSmsRow(row);
  if (!result.ok) {
    if (result.code === 21610) throw new TextError("This client replied STOP, so they can't get texts until they reply START.");
    console.error("Reply text failed:", result.code, result.message);
    throw new TextError("Couldn't send the text. Please try again.", 502);
  }
  return { id: result.sid, direction: "out", kind: "reply", body, status: "sent", at: new Date().toISOString(), read: true };
}
