import type { Metadata } from "next";
import { notFound } from "next/navigation";
import crypto from "crypto";

import { getSupabase } from "@/app/lib/supabase";
import { storagePaths } from "@/app/lib/accountDeletion";
import { EMAIL_CAPS } from "@/app/lib/emailUsage";

/*
 * /admin/usage?key=ADMIN_REPORT_KEY[&month=YYYY-MM]
 *
 * For SimpleBookMe only (not linked anywhere): real usage to compare with
 * the free / paid limits of Resend and Supabase (see
 * marketing/costs/running_costs.txt for the estimates).
 *
 * - Emails: what each site sent this month (site_email_usage, counted by
 *   app/lib/emailUsage.ts; platform emails such as login codes and the
 *   welcome email aren't counted), its bookings, and emails per booking.
 * - Database size and file storage, per bucket and per site (photos a
 *   site's pages, pets and report cards point to). Needs
 *   supabase/usage_report.sql.
 *
 * Plan limits come from env, defaulting to the free plans:
 *   RESEND_MONTHLY_LIMIT (3000), RESEND_DAILY_LIMIT (100),
 *   SUPABASE_DB_LIMIT_MB (500), SUPABASE_STORAGE_LIMIT_GB (1).
 * Without the right key the page doesn't exist (404).
 */

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Usage", robots: { index: false, follow: false } };

const MB = 1024 * 1024;
const num = (name: string, fallback: number) => (Number(process.env[name]) > 0 ? Number(process.env[name]) : fallback);
const size = (bytes: number) => (bytes >= 1024 * MB ? `${(bytes / (1024 * MB)).toFixed(2)} GB` : `${(bytes / MB).toFixed(1)} MB`);
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function keyOk(given: string) {
  const want = process.env.ADMIN_REPORT_KEY ?? "";
  if (want.length < 16 || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(want);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function Meter({ label, used, limit, text, note }: { label: string; used: number; limit: number; text: string; note?: string }) {
  const p = pct(used, limit);
  const color = p >= 90 ? "bg-red-600" : p >= 70 ? "bg-amber-500" : "bg-teal-600";
  return (
    <div className="rounded-xl border p-4">
      <p className="text-gray-500">{label}</p>
      <p className="text-xl font-bold">{text}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
        <div className={`h-full ${color}`} style={{ width: `${Math.min(100, p)}%` }} />
      </div>
      <p className="mt-1 text-xs text-gray-500">
        {p}% of the limit{note ? ` · ${note}` : ""}
      </p>
    </div>
  );
}

async function allRows<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>, max = 100_000) {
  const out: T[] = [];
  for (let from = 0; from < max; from += 1000) {
    const { data, error } = await query(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export default async function Page({ searchParams }: { searchParams: Promise<{ key?: string; month?: string }> }) {
  const { key = "", month: monthParam } = await searchParams;
  if (!keyOk(key)) notFound();

  const now = new Date();
  const thisMonth = now.toISOString().slice(0, 7);
  const month = /^\d{4}-\d{2}$/.test(monthParam ?? "") ? monthParam! : thisMonth;
  const start = new Date(`${month}-01T00:00:00Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const daysInMonth = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  const daysSoFar = month === thisMonth ? Math.max(1, (now.getTime() - start.getTime()) / 86_400_000) : daysInMonth;

  const resendMonthly = num("RESEND_MONTHLY_LIMIT", 3000);
  const resendDaily = num("RESEND_DAILY_LIMIT", 100);
  const dbLimit = num("SUPABASE_DB_LIMIT_MB", 500) * MB;
  const storageLimit = num("SUPABASE_STORAGE_LIMIT_GB", 1) * 1024 * MB;

  const db = getSupabase();

  // Emails and bookings per site this month.
  const usage = await allRows<{ site_id: string; count: number }>((a, b) =>
    db.from("site_email_usage").select("site_id, count").eq("month", month).range(a, b)
  ).catch(() => [] as { site_id: string; count: number }[]);
  const emails = new Map(usage.map((u) => [u.site_id, Number(u.count) || 0]));

  const appts = await allRows<{ site_id: string }>((a, b) =>
    db
      .from("booking_appointments")
      .select("site_id")
      .gte("appointment_at", start.toISOString())
      .lt("appointment_at", end.toISOString())
      .order("appointment_at")
      .range(a, b)
  ).catch(() => [] as { site_id: string }[]);
  const bookings = new Map<string, number>();
  for (const r of appts) bookings.set(r.site_id, (bookings.get(r.site_id) ?? 0) + 1);

  // Sites (pet grooming), plans.
  const sites = await allRows<{ site_id: string; data: Record<string, unknown> | null }>((a, b) =>
    db.from("sites").select("site_id, data").eq("data->>templateId", "pet").range(a, b), 5000
  ).catch(() => [] as { site_id: string; data: Record<string, unknown> | null }[]);
  const { data: subs } = await db.from("site_subscriptions").select("site_id, plan, status");
  const planOf = new Map(((subs ?? []) as { site_id: string; plan: string | null; status: string | null }[]).map((s) => [s.site_id, s.status && ["active", "trialing", "past_due"].includes(s.status) ? s.plan ?? "—" : "free start"]));

  // Database and storage (supabase/usage_report.sql).
  const [dbRes, bucketRes] = await Promise.all([db.rpc("usage_db_bytes"), db.rpc("usage_storage_buckets")]);
  const sqlMissing = Boolean(dbRes.error || bucketRes.error);
  const dbBytes = Number(dbRes.data) || 0;
  const buckets = ((bucketRes.data ?? []) as { bucket_id: string; files: number; bytes: number }[]).map((b) => ({ ...b, files: Number(b.files), bytes: Number(b.bytes) }));
  const storageBytes = buckets.reduce((s, b) => s + b.bytes, 0);

  // Photos per site: the files its pages, pets and appointments point to.
  const photoBytes = new Map<string, number>();
  if (!sqlMissing) {
    for (const s of sites.slice(0, 300)) {
      const [{ data: pets }, { data: rows }] = await Promise.all([
        db.from("client_pets").select("*").eq("site_id", s.site_id).limit(5000),
        db.from("booking_appointments").select("*").eq("site_id", s.site_id).limit(5000),
      ]);
      const paths = storagePaths(s.data, pets, rows);
      let bytes = 0;
      for (let i = 0; i < paths.length; i += 500) {
        const { data } = await db.rpc("usage_storage_sizes", { p_bucket: "gallery", p_names: paths.slice(i, i + 500) });
        for (const f of (data ?? []) as { bytes: number }[]) bytes += Number(f.bytes) || 0;
      }
      photoBytes.set(s.site_id, bytes);
    }
  }
  const attributed = [...photoBytes.values()].reduce((a, b) => a + b, 0);
  const galleryBytes = buckets.find((b) => b.bucket_id === "gallery")?.bytes ?? 0;

  const nameOf = (id: string) => {
    const d = sites.find((s) => s.site_id === id)?.data;
    return (typeof d?.businessName === "string" && d.businessName) || id;
  };
  const ids = [...new Set([...emails.keys(), ...bookings.keys(), ...photoBytes.keys()])];
  const rows = ids
    .map((id) => {
      const sent = emails.get(id) ?? 0;
      const booked = bookings.get(id) ?? 0;
      const plan = planOf.get(id) ?? "free start";
      return {
        id,
        name: nameOf(id),
        plan,
        sent,
        booked,
        perBooking: booked ? sent / booked : null,
        cap: plan === "basic" ? EMAIL_CAPS.basic : EMAIL_CAPS.pro,
        photos: photoBytes.get(id) ?? 0,
      };
    })
    .filter((r) => r.sent || r.booked || r.photos)
    .sort((a, b) => b.sent - a.sent || b.photos - a.photos);

  const totalEmails = rows.reduce((s, r) => s + r.sent, 0);
  const totalBooked = rows.reduce((s, r) => s + r.booked, 0);
  const projected = Math.round((totalEmails / daysSoFar) * daysInMonth);
  const perDay = totalEmails / daysSoFar;
  const activeSites = rows.filter((r) => r.sent > 0).length;
  const prev = new Date(start);
  prev.setUTCMonth(prev.getUTCMonth() - 1);
  const prevMonth = prev.toISOString().slice(0, 7);

  return (
    <main className="mx-auto max-w-5xl p-6 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold">Usage · {month}</h1>
        <p className="text-gray-500">
          <a className="underline" href={`?key=${encodeURIComponent(key)}&month=${prevMonth}`}>
            ← {prevMonth}
          </a>
          {month !== thisMonth && (
            <>
              {" · "}
              <a className="underline" href={`?key=${encodeURIComponent(key)}`}>
                this month
              </a>
            </>
          )}
        </p>
      </div>
      <p className="mt-1 text-gray-600">
        Limits: Resend {resendMonthly.toLocaleString()} emails / month and {resendDaily} / day, Supabase database {size(dbLimit)}, file
        storage {size(storageLimit)}. Change them with the env variables when you upgrade (see the comment at the top of this page).
      </p>

      <h2 className="mt-6 text-lg font-semibold">Emails (Resend)</h2>
      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        <Meter
          label={month === thisMonth ? "Sent so far" : "Sent"}
          used={totalEmails}
          limit={resendMonthly}
          text={totalEmails.toLocaleString()}
          note={`${activeSites} site${activeSites === 1 ? "" : "s"} sending`}
        />
        {month === thisMonth && (
          <Meter label="Projected for the month" used={projected} limit={resendMonthly} text={projected.toLocaleString()} note="at this month's pace" />
        )}
        <Meter label="Average per day" used={perDay} limit={resendDaily} text={perDay.toFixed(1)} note="busy days run higher" />
      </div>
      <p className="mt-2 text-xs text-gray-500">
        Counted emails only: bookings, reminders, invoices, report cards… Add about 10 platform emails (welcome, login codes, trial,
        billing) per new groomer. {totalBooked > 0 && `Across all sites: ${(totalEmails / totalBooked).toFixed(1)} emails per booking.`}
      </p>

      <h2 className="mt-6 text-lg font-semibold">Database and file storage (Supabase)</h2>
      {sqlMissing ? (
        <p className="mt-2 rounded-lg bg-amber-50 p-3 text-amber-900">Run supabase/usage_report.sql in Supabase to see database and storage sizes.</p>
      ) : (
        <>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <Meter label="Database" used={dbBytes} limit={dbLimit} text={size(dbBytes)} />
            <Meter
              label="File storage"
              used={storageBytes}
              limit={storageLimit}
              text={size(storageBytes)}
              note={sites.length ? `about ${size(attributed / Math.max(1, photoBytes.size))} per site` : undefined}
            />
          </div>
          <table className="mt-3 w-full text-left">
            <thead className="text-xs uppercase text-gray-500">
              <tr>
                <th className="py-1.5 pr-2">Bucket</th>
                <th className="py-1.5 pr-2 text-right">Files</th>
                <th className="py-1.5 text-right">Size</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((b) => (
                <tr key={b.bucket_id} className="border-t">
                  <td className="py-1.5 pr-2">{b.bucket_id}</td>
                  <td className="py-1.5 pr-2 text-right">{b.files.toLocaleString()}</td>
                  <td className="py-1.5 text-right">{size(b.bytes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {galleryBytes > attributed && (
            <p className="mt-2 text-xs text-gray-500">
              {size(galleryBytes - attributed)} of photos in &ldquo;gallery&rdquo; aren&apos;t used by any site page, pet or report card
              (replaced or removed photos, setup drafts never finished
              {sites.length > 300 ? ", or sites past the first 300 checked" : ""}).
            </p>
          )}
        </>
      )}

      <h2 className="mt-6 text-lg font-semibold">Per site</h2>
      <table className="mt-2 w-full text-left">
        <thead className="text-xs uppercase text-gray-500">
          <tr>
            <th className="py-2 pr-2">Site</th>
            <th className="py-2 pr-2">Plan</th>
            <th className="py-2 pr-2 text-right">Emails / soft cap</th>
            <th className="py-2 pr-2 text-right">Bookings</th>
            <th className="py-2 pr-2 text-right">Emails per booking</th>
            <th className="py-2 text-right">Photos</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t">
              <td className="py-2 pr-2">
                {r.name}
                {r.name !== r.id && <span className="block text-xs text-gray-400">{r.id}</span>}
              </td>
              <td className="py-2 pr-2">{r.plan}</td>
              <td className={`py-2 pr-2 text-right ${r.sent >= r.cap * 0.8 ? "font-semibold text-red-700" : ""}`}>
                {r.sent.toLocaleString()} / {r.cap.toLocaleString()}
              </td>
              <td className="py-2 pr-2 text-right">{r.booked}</td>
              <td className="py-2 pr-2 text-right">{r.perBooking === null ? "—" : r.perBooking.toFixed(1)}</td>
              <td className="py-2 text-right">{sqlMissing ? "—" : size(r.photos)}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="py-6 text-center text-gray-500">
                Nothing this month yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-gray-500">
        Bookings = appointments dated this month. Emails per booking runs high early in a month (reminders for last month&apos;s bookings)
        and for new sites; look at it over a full month. Soft caps only alert you, they never block.
      </p>
    </main>
  );
}
