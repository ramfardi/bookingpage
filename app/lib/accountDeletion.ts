import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";
import { signToken, verifyToken } from "@/app/lib/bookingTokens";
import { stripe } from "@/app/lib/petBilling";
import { cancelSmsReminder } from "@/app/lib/sms";
import { ACCENTS, EmailBuilder, POWERED_BY, type EmailTheme } from "@/app/lib/email/template";

/*
 * Account deletion, every kind of site (supabase/account_deletion.sql).
 *
 * 1. requestDeletion(): the owner asks in the editor (edit link + emailed
 *    code + typing the business name). Nothing is removed yet: the site
 *    stays online for DELETE_AFTER_DAYS and the owner gets an email with a
 *    link to cancel.
 * 2. cancelDeletion(): from the editor or that link.
 * 3. purgeDueDeletions() (daily cron) -> purgeSite(): cancels the Stripe
 *    plan and any scheduled emails and texts, deletes uploaded photos,
 *    removes every row with the site's id (purge_site), the owner's login
 *    sessions and setup drafts, then confirms by email.
 *
 * Stripe and payment records kept by Stripe itself, and emails already
 * delivered, are outside our database; the privacy policy says so.
 */

export const DELETE_AFTER_DAYS = 7;
const DAY = 86_400_000;
const BASE_URL = () => (process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "");
const db = () => getSupabase();
const resend = () => new Resend(process.env.RESEND_API_KEY!);

export type DeletionStatus = { pending: boolean; deleteAfter: string | null };

export async function deletionStatus(siteId: string): Promise<DeletionStatus> {
  const { data, error } = await db()
    .from("account_deletions")
    .select("delete_after, cancelled_at")
    .eq("site_id", siteId)
    .maybeSingle();
  // Table not created yet: nothing pending.
  if (error || !data || data.cancelled_at) return { pending: false, deleteAfter: null };
  return { pending: true, deleteAfter: data.delete_after };
}

export const cancelUrl = (siteId: string) =>
  `${BASE_URL()}/api/account-deletion/cancel?t=${encodeURIComponent(signToken({ a: "delete-cancel", s: siteId }))}`;

export function siteFromCancelToken(token: string): string | null {
  try {
    const p = verifyToken(token) as { a?: string; s?: string } | null;
    return p?.a === "delete-cancel" && typeof p.s === "string" ? p.s : null;
  } catch {
    return null;
  }
}

function sendEmail(to: string, subject: string, e: EmailBuilder, key: string) {
  const built = e.build({ footer: ["You're receiving this because of a request on your SimpleBookMe account.", POWERED_BY] });
  return resend().emails.send(
    { from: "SimpleBookMe <booking@simplebookme.com>", to, subject, html: built.html, text: built.text, tags: [{ name: "category", value: "account" }] },
    { idempotencyKey: key.slice(0, 256) }
  );
}

const theme = (): EmailTheme => ({ brandName: "SimpleBookMe", accent: ACCENTS.default });

export async function requestDeletion(siteId: string, customer: CustomerConfig, ownerEmail: string | null): Promise<DeletionStatus> {
  const deleteAfter = new Date(Date.now() + DELETE_AFTER_DAYS * DAY).toISOString();
  const { error } = await db()
    .from("account_deletions")
    .upsert({ site_id: siteId, owner_email: ownerEmail, requested_at: new Date().toISOString(), delete_after: deleteAfter, cancelled_at: null }, { onConflict: "site_id" });
  if (error) throw new Error(`account_deletions: ${error.message}`);

  if (ownerEmail) {
    const when = new Date(deleteAfter).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    const e = new EmailBuilder(theme(), `Your SimpleBookMe account will be deleted on ${when}.`);
    e.heading("Your account will be deleted");
    e.paragraph(
      `You asked to delete ${customer.businessName || "your website"} and all its data. It stays online until ${when}, then your website, bookings, clients and photos are deleted for good.`
    );
    e.button("Keep my account", cancelUrl(siteId));
    e.small("Changed your mind? Click the button above or open your editor before then. If you didn't ask for this, click it now and reply to this email.");
    const { error: mailError } = await sendEmail(ownerEmail, "Your SimpleBookMe account will be deleted", e, `delete-request/${siteId}/${deleteAfter.slice(0, 10)}`);
    if (mailError) console.error("Deletion email failed:", mailError);
  }
  return { pending: true, deleteAfter };
}

export async function cancelDeletion(siteId: string): Promise<boolean> {
  const { data, error } = await db()
    .from("account_deletions")
    .update({ cancelled_at: new Date().toISOString() })
    .eq("site_id", siteId)
    .is("cancelled_at", null)
    .select("site_id");
  if (error) throw new Error(`account_deletions: ${error.message}`);
  return Boolean(data?.length);
}

/* Photos in our "gallery" bucket that this site's data points to. */
const STORAGE_PATH = /\/storage\/v1\/object\/public\/gallery\/([A-Za-z0-9_\-/.]+)/g;
export function storagePaths(...values: unknown[]): string[] {
  const out = new Set<string>();
  for (const v of values) for (const m of JSON.stringify(v ?? null).matchAll(STORAGE_PATH)) out.add(m[1]);
  return [...out];
}

async function cancelScheduled(siteId: string) {
  const { data: rows } = await db()
    .from("booking_appointments")
    .select("*")
    .eq("site_id", siteId)
    .gte("appointment_at", new Date(Date.now() - 2 * DAY).toISOString())
    .limit(2000);
  const ids: string[] = [];
  for (const r of (rows ?? []) as Record<string, unknown>[]) {
    for (const col of ["reminder_resend_id", "review_resend_id", "leave_resend_id", "invoice_resend_id"]) if (typeof r[col] === "string") ids.push(r[col] as string);
    await cancelSmsReminder(r).catch(() => {});
  }
  const { data: rebooks } = await db().from("booking_rebook_reminders").select("resend_id").eq("site_id", siteId).limit(2000);
  for (const r of (rebooks ?? []) as { resend_id: string | null }[]) if (r.resend_id) ids.push(r.resend_id);
  for (const id of ids) {
    // Already sent ones can't be cancelled; that's fine.
    await resend().emails.cancel(id).catch(() => {});
  }
}

export async function purgeSite(siteId: string): Promise<{ rows: number; photos: number }> {
  const { data: site } = await db().from("sites").select("site_id, data, owner_email").eq("site_id", siteId).maybeSingle();
  const customer = (site?.data as CustomerConfig | undefined) ?? null;
  const ownerEmail = (site?.owner_email as string | null) ?? null;

  // 1. Stop billing now.
  const { data: sub } = await db().from("site_subscriptions").select("stripe_subscription_id, status").eq("site_id", siteId).maybeSingle();
  if (sub?.stripe_subscription_id && ["active", "trialing", "past_due"].includes(String(sub.status))) {
    await stripe()
      .subscriptions.cancel(sub.stripe_subscription_id)
      .catch((e) => console.error("Cancelling the subscription failed:", siteId, e));
  }

  // 2. No more emails or texts to clients.
  await cancelScheduled(siteId).catch((e) => console.error("Cancelling scheduled messages failed:", siteId, e));

  // 3. Photos (collected before the rows that point to them are gone).
  const [{ data: appts }, { data: pets }] = await Promise.all([
    db().from("booking_appointments").select("*").eq("site_id", siteId).limit(10000),
    db().from("client_pets").select("*").eq("site_id", siteId).limit(10000),
  ]);
  const paths = storagePaths(customer, appts, pets);

  // 4. Every row with this site's id, then the site.
  const { data: removed, error } = await db().rpc("purge_site", { p_site_id: siteId });
  if (error) throw new Error(`purge_site: ${error.message}`);

  for (let i = 0; i < paths.length; i += 100) {
    const { error: storageError } = await db().storage.from("gallery").remove(paths.slice(i, i + 100));
    if (storageError) console.error("Deleting photos failed:", siteId, storageError.message);
  }

  // 5. The owner's logins and setup drafts, unless they still own another site.
  if (ownerEmail) {
    const { count } = await db().from("sites").select("site_id", { count: "exact", head: true }).eq("owner_email", ownerEmail);
    if (!count) {
      await db().from("owner_sessions").delete().eq("email", ownerEmail);
      await db().from("setup_drafts").delete().eq("email", ownerEmail);
    }
    const e = new EmailBuilder(theme(), "Your SimpleBookMe account has been deleted.");
    e.heading("Your account has been deleted");
    e.paragraph(
      `${customer?.businessName || "Your website"} and its data (bookings, clients, pets, photos and settings) have been deleted from SimpleBookMe. Copies in our backups are overwritten within 30 days.`
    );
    e.small("Thank you for trying SimpleBookMe. You're welcome back anytime.");
    const { error: mailError } = await sendEmail(ownerEmail, "Your SimpleBookMe account has been deleted", e, `delete-done/${siteId}`);
    if (mailError) console.error("Deletion done email failed:", mailError);
  }

  return { rows: Number(removed) || 0, photos: paths.length };
}

/* Daily cron: delete accounts whose 7 days are over. */
export async function purgeDueDeletions(now = Date.now()) {
  const { data, error } = await db()
    .from("account_deletions")
    .select("site_id")
    .is("cancelled_at", null)
    .lte("delete_after", new Date(now).toISOString())
    .limit(50);
  if (error) {
    // Table not created yet (supabase/account_deletion.sql).
    console.error("account_deletions lookup failed:", error.message);
    return { deleted: 0 };
  }
  let deleted = 0;
  for (const { site_id } of (data ?? []) as { site_id: string }[]) {
    try {
      await purgeSite(site_id);
      deleted++;
    } catch (e) {
      console.error("Account deletion failed:", site_id, e);
    }
  }
  return { deleted };
}
