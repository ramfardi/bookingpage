import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";
import { Temporal } from "@js-temporal/polyfill";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { signToken, verifyToken } from "@/app/lib/bookingTokens";
import { withEntitlements } from "@/app/lib/plan";
import { trackEmailUsage } from "@/app/lib/emailUsage";
import { cleanLines, mergeLines, parseSelection, selectionParam, shopActive, shopLines, type ShopLine } from "@/app/lib/shop";
import { shopAddedOwnerEmail, shopConfirmEmail } from "@/app/lib/email/shopEmails";

/*
 * Shop page → "Add to my next groom". The client gives their email; if they
 * have an upcoming appointment, they get an email with a one-tap link that
 * adds the items to it (so nobody can add items to someone else's visit).
 * Items on the appointment: booking_appointments.shop_items (supabase/shop.sql).
 */

const db = () => getSupabase();
const resend = () => new Resend(process.env.RESEND_API_KEY!);
const BASE_URL = () => (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");
const exact = (v: string) => v.replace(/[\\%_]/g, (c) => "\\" + c);

export async function loadShopSite(siteId: string): Promise<CustomerConfig | null> {
  const { data } = await db().from("sites").select("data").eq("site_id", siteId).maybeSingle();
  return data?.data ? withEntitlements(siteId, data.data as CustomerConfig) : null;
}

function local(iso: string, customer: CustomerConfig, row: Record<string, unknown>) {
  const tz = customer.timeZone?.trim();
  if (tz) {
    const z = Temporal.Instant.from(new Date(iso).toISOString()).toZonedDateTimeISO(tz);
    return { date: z.toPlainDate().toString(), time: z.toPlainTime().toString({ smallestUnit: "minute" }) };
  }
  return { date: String(row.appointment_date ?? iso).slice(0, 10), time: String(row.appointment_time ?? "").slice(0, 5) };
}

function sender(customer: CustomerConfig) {
  const name = (customer.businessName || "Your groomer").replace(/[\r\n"<>]/g, " ").trim().slice(0, 60) || "Your groomer";
  const replyTo = customer.email?.replyTo?.trim() || customer.contact?.email?.trim() || customer.email?.bookingNotifications?.trim();
  return { from: `${name} <booking@simplebookme.com>`, replyTo };
}

/* Step 1: email the client a confirm link, if they have an upcoming appointment. */
export async function requestAddToVisit(siteId: string, email: string, rawItems: string) {
  const customer = await loadShopSite(siteId);
  if (!customer || !shopActive(customer)) return { ok: false as const, error: "The shop isn't open." };
  const items = shopLines(customer, parseSelection(rawItems));
  if (!items.length) return { ok: false as const, error: "Please add at least one item." };
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return { ok: false as const, error: "Please check your email address." };

  const { data } = await db()
    .from("booking_appointments")
    .select("*")
    .eq("site_id", siteId)
    .ilike("customer_email", exact(clean))
    .gt("appointment_at", new Date().toISOString())
    .order("appointment_at", { ascending: true })
    .limit(1);
  const row = data?.[0] as Record<string, unknown> | undefined;
  // Same answer either way, so nobody can check who has an appointment.
  if (!row) return { ok: true as const };

  const when = local(String(row.appointment_at), customer, row);
  const token = signToken({
    a: "shop",
    s: siteId,
    e: String(row.event_uid),
    i: selectionParam(Object.fromEntries(items.map((l) => [l.id, l.qty]))),
    n: Math.floor(Date.now() / 3_600_000).toString(36), // one link per hour
  });
  const mail = shopConfirmEmail({
    customer,
    clientName: (row.customer_name as string | null) ?? null,
    date: when.date,
    time: when.time,
    service: String(row.service ?? "appointment"),
    items,
    confirmUrl: `${BASE_URL()}/api/shop/confirm?t=${encodeURIComponent(token)}`,
  });
  const s = sender(customer);
  const { error } = await resend().emails.send(
    {
      from: s.from,
      to: String(row.customer_email),
      ...(s.replyTo ? { replyTo: s.replyTo } : {}),
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      tags: [{ name: "category", value: "shop_confirm" }],
    },
    // One email per client, item list and hour (stops repeated taps).
    { idempotencyKey: `shop-confirm/${row.event_uid}/${selectionParam(Object.fromEntries(items.map((l) => [l.id, l.qty])))}/${Math.floor(Date.now() / 3_600_000)}`.slice(0, 256) }
  );
  if (error) console.error("Shop confirm email failed:", error);
  else await trackEmailUsage(siteId);
  return { ok: true as const };
}

export function readShopToken(token: string | null): { siteId: string; eventUID: string; items: string; nonce: string } | null {
  if (!token) return null;
  try {
    const t = verifyToken(token) as { a?: string; s?: string; e?: string; i?: string; n?: string };
    return t?.a === "shop" && t.s && t.e && t.i ? { siteId: t.s, eventUID: t.e, items: t.i, nonce: String(t.n ?? "") } : null;
  } catch {
    return null;
  }
}

export async function loadShopConfirm(token: string | null) {
  const t = readShopToken(token);
  if (!t) return null;
  const customer = await loadShopSite(t.siteId);
  if (!customer) return null;
  const { data: row } = await db().from("booking_appointments").select("*").eq("site_id", t.siteId).eq("event_uid", t.eventUID).maybeSingle();
  const items = shopLines(customer, parseSelection(t.items));
  return { t, customer, row: row as Record<string, unknown> | null, items, when: row ? local(String(row.appointment_at), customer, row) : null };
}

/* Step 2: the client tapped the link: add the items to the appointment. */
export async function confirmAddToVisit(token: string | null) {
  const loaded = await loadShopConfirm(token);
  if (!loaded) return { status: "invalid" as const };
  const { t, customer, row, items, when } = loaded;
  if (!row || !when || new Date(String(row.appointment_at)).getTime() <= Date.now()) return { status: "gone" as const, customer };
  if (!items.length) return { status: "invalid" as const };

  // The same link twice adds the items once.
  const key = `${t.items}#${t.nonce}`;
  const done = Array.isArray(row.shop_added_keys) ? (row.shop_added_keys as string[]) : [];
  const current = cleanLines(row.shop_items);
  if (done.includes(key)) return { status: "already" as const, customer, when, items: current };

  const all = mergeLines(current, items);
  let { error } = await db()
    .from("booking_appointments")
    .update({ shop_items: all, shop_added_keys: [...done, key].slice(-20) })
    .eq("site_id", t.siteId)
    .eq("event_uid", t.eventUID);
  if (error && /shop_added_keys/.test(error.message)) {
    ({ error } = await db().from("booking_appointments").update({ shop_items: all }).eq("site_id", t.siteId).eq("event_uid", t.eventUID));
  }
  if (error) throw new Error(`shop: ${error.message}`);

  // Tell the groomer what to bring.
  const owner = customer.email?.bookingNotifications?.trim();
  if (owner) {
    const mail = shopAddedOwnerEmail({
      customer,
      clientName: (row.customer_name as string | null) ?? null,
      clientEmail: String(row.customer_email),
      petName: (row.pet_name as string | null) ?? null,
      date: when.date,
      time: when.time,
      added: items,
      all,
    });
    const { error: sendError } = await resend().emails.send(
      { from: "SimpleBookMe <booking@simplebookme.com>", to: owner, replyTo: String(row.customer_email), subject: mail.subject, html: mail.html, text: mail.text, tags: [{ name: "category", value: "shop_added" }] },
      { idempotencyKey: `shop-added/${t.eventUID}/${key}`.slice(0, 256) }
    );
    if (sendError) console.error("Shop owner email failed:", sendError);
    else await trackEmailUsage(t.siteId);
  }
  return { status: "added" as const, customer, when, items: all as ShopLine[] };
}
