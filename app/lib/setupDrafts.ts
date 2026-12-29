import "server-only";

import { randomBytes } from "crypto";
import { SafeResend as Resend } from "@/app/lib/safeResend";

import { getSupabase } from "@/app/lib/supabase";
import { EmailBuilder, SIMPLEBOOKME_THEME, ACCENTS, PAW_EMAIL_ICON, link, join } from "@/app/lib/email/template";

/*
 * "Save and finish later" for /setup.
 * - saveDraft: stores what the person typed (table setup_drafts), emails a
 *   "Continue setting up" link, and schedules ONE reminder for the next day
 *   (Resend scheduledAt). Saving again updates the same draft; the link email
 *   is re-sent at most every 10 minutes, the reminder is never re-scheduled.
 * - loadDraft: the link (/setup?draft=<token>) brings everything back.
 * - completeDrafts: when the site is created, drafts close and the
 *   reminder is cancelled.
 * Needs supabase/setup_drafts.sql.
 */

const DAY = 86_400_000;
export const DRAFT_DAYS = 30;
const RESEND_LINK_AFTER_MS = 10 * 60_000;
const MAX_NEW_DRAFTS_PER_EMAIL_PER_DAY = 3;
export const MAX_DRAFT_BYTES = 300_000;

const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");
const FROM = () => process.env.RESEND_FROM_EMAIL || "SimpleBookMe <support@simplebookme.com>";

let client: Resend | null = null;
const resend = () => (client ??= new Resend(process.env.RESEND_API_KEY));

export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 200;
const validToken = (t: string) => /^[a-f0-9]{48}$/.test(t);
const cleanIndustry = (v: unknown) => {
  const s = String(v ?? "").trim();
  return /^[a-z0-9-]{1,40}$/.test(s) ? s : null;
};

export function draftUrl(token: string, industry: string | null) {
  return `${BASE_URL}/setup?${industry ? `industry=${encodeURIComponent(industry)}&` : ""}draft=${token}`;
}

export function draftEmail(kind: "link" | "reminder", info: { business: string; url: string; pet: boolean }) {
  const name = info.business || "your business";
  const e = new EmailBuilder(
    { ...SIMPLEBOOKME_THEME, accent: info.pet ? ACCENTS.pet : ACCENTS.default, logoUrl: info.pet ? PAW_EMAIL_ICON : null },
    kind === "link"
      ? `Your setup for ${name} is saved. Pick up where you left off any time.`
      : `Your booking website for ${name} is almost ready.`
  );
  if (kind === "link") {
    e.heading("Your setup is saved");
    e.paragraph(`Everything you entered for ${name} is saved. Open the link below on any device to pick up where you left off.`);
  } else {
    e.heading("Your booking website is almost ready");
    e.paragraph(
      `You started setting up a booking website for ${name} yesterday. Everything you entered is saved: finishing takes just a few minutes, and your site goes live as soon as you click "Create website".`
    );
  }
  e.button("Continue setting up", info.url);
  e.small(`This link keeps your answers for ${DRAFT_DAYS} days. Anyone with the link can see them, so don't forward this email.`);
  e.paragraph(join("Questions? Just reply to this email or write to ", link("support@simplebookme.com", "mailto:support@simplebookme.com"), "."));
  return {
    subject: kind === "link" ? `Continue setting up ${name} on SimpleBookMe` : `Your website for ${name} is almost ready`,
    ...e.build({
      footer: [
        kind === "link"
          ? "You're receiving this because you clicked \"Save and finish later\" on simplebookme.com. We'll send one reminder tomorrow, and none if you finish first."
          : "You're receiving this because you saved your setup on simplebookme.com. This is the only reminder we'll send.",
      ],
    }),
  };
}

type SaveInput = { token?: unknown; email?: unknown; step?: unknown; industry?: unknown; data?: unknown };
type SaveResult = { ok: true; token: string; emailed: boolean } | { ok: false; status: number; error: string };

export async function saveDraft(input: SaveInput, now = new Date()): Promise<SaveResult> {
  const supabase = getSupabase();
  const email = String(input.email ?? "").trim().toLowerCase();
  if (!validEmail(email)) return { ok: false, status: 400, error: "Please enter a valid email first." };
  const data = input.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return { ok: false, status: 400, error: "Nothing to save." };
  if (JSON.stringify(data).length > MAX_DRAFT_BYTES) return { ok: false, status: 413, error: "Too much to save." };
  const step = String(input.step ?? "").slice(0, 20);
  const industry = cleanIndustry(input.industry);
  const business = String((data as { form?: { businessName?: unknown } }).form?.businessName ?? "").trim().slice(0, 100);
  const pet = (data as { templateId?: unknown }).templateId === "pet" || industry === "pet-grooming";

  // Existing draft: update it (same link).
  const given = String(input.token ?? "");
  if (validToken(given)) {
    const { data: row } = await supabase
      .from("setup_drafts")
      .select("token, email, industry, link_sent_at, completed_at, created_at")
      .eq("token", given)
      .maybeSingle();
    if (row && !row.completed_at && now.getTime() - new Date(row.created_at).getTime() < DRAFT_DAYS * DAY) {
      const keptIndustry = industry ?? cleanIndustry(row.industry);
      const emailChanged = row.email !== email;
      const sendLink =
        emailChanged || !row.link_sent_at || now.getTime() - new Date(row.link_sent_at).getTime() > RESEND_LINK_AFTER_MS;
      const { error } = await supabase
        .from("setup_drafts")
        .update({
          email,
          business_name: business || null,
          industry: keptIndustry,
          step,
          data,
          updated_at: now.toISOString(),
          ...(sendLink ? { link_sent_at: now.toISOString() } : {}),
        })
        .eq("token", given);
      if (error) return { ok: false, status: 500, error: "Couldn't save. Please try again." };
      if (sendLink) await sendDraftEmail("link", email, { business, url: draftUrl(given, keptIndustry), pet }, given, now);
      return { ok: true, token: given, emailed: sendLink };
    }
  }

  // New draft. A few per email address per day at most.
  const { count } = await supabase
    .from("setup_drafts")
    .select("token", { count: "exact", head: true })
    .eq("email", email)
    .gte("created_at", new Date(now.getTime() - DAY).toISOString());
  if ((count ?? 0) >= MAX_NEW_DRAFTS_PER_EMAIL_PER_DAY) {
    return { ok: false, status: 429, error: "We've already sent you a link today. Please use the link in your email." };
  }

  const token = randomBytes(24).toString("hex");
  const { error } = await supabase.from("setup_drafts").insert({
    token,
    email,
    business_name: business || null,
    industry,
    step,
    data,
    link_sent_at: now.toISOString(),
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
  });
  if (error) {
    console.error("Setup draft insert failed:", error);
    return { ok: false, status: 500, error: "Couldn't save. Please try again." };
  }

  const url = draftUrl(token, industry);
  await sendDraftEmail("link", email, { business, url, pet }, token, now);

  // One reminder tomorrow; cancelled if they finish first.
  const reminderId = await sendDraftEmail("reminder", email, { business, url, pet }, token, now, new Date(now.getTime() + DAY));
  if (reminderId) await supabase.from("setup_drafts").update({ reminder_email_id: reminderId }).eq("token", token);

  return { ok: true, token, emailed: true };
}

async function sendDraftEmail(
  kind: "link" | "reminder",
  to: string,
  info: { business: string; url: string; pet: boolean },
  token: string,
  now: Date,
  sendAt?: Date
): Promise<string | null> {
  if (!process.env.RESEND_API_KEY) return null;
  const mail = draftEmail(kind, info);
  try {
    const { data, error } = await resend().emails.send(
      {
        from: FROM(),
        to,
        replyTo: "support@simplebookme.com",
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        tags: [{ name: "category", value: kind === "link" ? "setup_draft" : "setup_reminder" }],
        ...(sendAt ? { scheduledAt: sendAt.toISOString() } : {}),
      },
      // Same draft, same 10 minutes: at most one email.
      { idempotencyKey: `setup-${kind}/${token}/${Math.floor(now.getTime() / RESEND_LINK_AFTER_MS)}` }
    );
    if (error) {
      console.error(`Setup ${kind} email error:`, error);
      return null;
    }
    return data?.id ?? null;
  } catch (e) {
    console.error(`Setup ${kind} email failed:`, e);
    return null;
  }
}

export async function loadDraft(token: string, now = new Date()) {
  if (!validToken(token)) return null;
  const { data: row } = await getSupabase()
    .from("setup_drafts")
    .select("data, step, industry, completed_at, created_at")
    .eq("token", token)
    .maybeSingle();
  if (!row) return null;
  if (row.completed_at) return { done: true as const };
  if (now.getTime() - new Date(row.created_at).getTime() > DRAFT_DAYS * DAY) return null;
  return { done: false as const, data: row.data, step: row.step, industry: row.industry };
}

/* Site created: close the person's open drafts and cancel the reminder. */
export async function completeDrafts({ token, email }: { token?: string; email?: string }, now = new Date()) {
  const supabase = getSupabase();
  const rows: { token: string; reminder_email_id: string | null }[] = [];
  if (token && validToken(token)) {
    const { data } = await supabase
      .from("setup_drafts")
      .select("token, reminder_email_id")
      .eq("token", token)
      .is("completed_at", null);
    rows.push(...(data ?? []));
  }
  const mail = String(email ?? "").trim().toLowerCase();
  if (validEmail(mail)) {
    const { data } = await supabase
      .from("setup_drafts")
      .select("token, reminder_email_id")
      .eq("email", mail)
      .is("completed_at", null);
    for (const r of data ?? []) if (!rows.some((x) => x.token === r.token)) rows.push(r);
  }
  for (const r of rows) {
    if (r.reminder_email_id && process.env.RESEND_API_KEY) {
      const { error } = await resend().emails.cancel(r.reminder_email_id).catch((e) => ({ error: e }));
      if (error) console.error("Setup reminder cancel failed:", error);
    }
    await supabase.from("setup_drafts").update({ completed_at: now.toISOString() }).eq("token", r.token);
  }
  return rows.length;
}
