import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { adminKeyOk } from "@/app/lib/adminKey";
import { getSupabase } from "@/app/lib/supabase";
import { computeEntitlements, type SubscriptionRow } from "@/app/lib/petPlans";
import { STAFF_PRICE, STAFF_REPLY_PRICE } from "@/app/lib/staff";
import type { CustomerConfig } from "@/app/lib/customerConfig";

/*
 * /admin/plans?key=ADMIN_REPORT_KEY[&sub=SUBDOMAIN]
 *
 * For SimpleBookMe only (not linked anywhere): give one groomer Pro Plus by
 * hand, until a date, and choose how their groomers handle clients' text
 * replies ($5 forward-only or $8 can reply). The free start stays Pro for
 * everyone else. Nothing is charged; when the groomer later subscribes,
 * checkout uses the reply mode set here. Without the right key: 404.
 */

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Plans", robots: { index: false, follow: false } };

const day = (iso: string | null | undefined) => (iso ? new Date(iso).toISOString().slice(0, 10) : "—");

export default async function Page({ searchParams }: { searchParams: Promise<{ key?: string; sub?: string; msg?: string }> }) {
  const { key = "", sub = "", msg } = await searchParams;
  if (!adminKeyOk(key)) notFound();

  const db = getSupabase();
  const name = sub.trim().toLowerCase().replace(/\.simplebookme\.com.*$/, "").replace(/^https?:\/\//, "");
  let site: { site_id: string; data: CustomerConfig } | null = null;
  if (name) {
    const { data } = await db.from("sites").select("site_id, data").or(`subdomain.eq.${name},site_id.eq.${name}`).limit(1).maybeSingle();
    site = (data as { site_id: string; data: CustomerConfig } | null) ?? null;
  }
  const { data: subRow } = site ? await db.from("site_subscriptions").select("*").eq("site_id", site.site_id).maybeSingle() : { data: null };
  const ent = site ? computeEntitlements(subRow as SubscriptionRow | null) : null;
  const groomers = site ? (site.data.staff?.members ?? []).filter((m) => !m.hidden).length : 0;
  const replies = site?.data.staff?.groomerReplies === true;
  const until = (subRow as { proplus_until?: string | null } | null)?.proplus_until ?? null;
  const granted = Boolean(until && new Date(until).getTime() > Date.now());
  const defaultUntil = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);

  // Everyone with Pro Plus given by hand right now.
  const { data: grants } = await db.from("site_subscriptions").select("site_id, proplus_until").gt("proplus_until", new Date().toISOString()).order("proplus_until");

  return (
    <main className="mx-auto max-w-3xl p-6 text-sm">
      <h1 className="text-2xl font-bold">Plans by hand</h1>
      <p className="mt-1 text-gray-600">
        The free start is Pro for everyone. Turn on Pro Plus for one groomer here, with ${STAFF_PRICE} seats (replies forwarded to the
        groomer, who can&apos;t reply) or ${STAFF_REPLY_PRICE} seats (groomers can reply). Nothing is charged.
      </p>
      {msg && <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-emerald-900">{msg}</p>}

      <form method="get" className="mt-4 flex gap-2">
        <input type="hidden" name="key" value={key} />
        <input name="sub" defaultValue={sub} placeholder="subdomain, e.g. seawallsuds" className="min-w-0 flex-1 rounded-lg border p-2" />
        <button className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white">Find</button>
      </form>

      {name && !site && <p className="mt-4 text-red-700">No site called &ldquo;{name}&rdquo;.</p>}

      {site && ent && (
        <section className="mt-6 space-y-4 rounded-2xl border p-4">
          <div>
            <p className="text-lg font-semibold">{site.data.businessName || site.site_id}</p>
            <p className="text-gray-600">
              {site.data.subdomain}.simplebookme.com · site id {site.site_id}
            </p>
          </div>
          <ul className="grid gap-1 text-gray-700 sm:grid-cols-2">
            <li>Plan: {ent.plan ?? (ent.source === "trial" ? "free start (Pro)" : ent.source)}</li>
            <li>
              Free start: {ent.freeBookingsLeft ?? "—"} bookings left · ends {day(ent.trialEndsAt)}
            </li>
            <li>Pro Plus by hand: {granted ? `on until ${day(until)}` : "off"}</li>
            <li>
              Groomers: {groomers} · replies: {replies ? `groomers can reply ($${STAFF_REPLY_PRICE})` : `forwarded only ($${STAFF_PRICE})`}
            </li>
            <li>Country: {site.data.contact?.country || site.data.contact?.province || "—"} (texts are Canada only)</li>
          </ul>

          <form method="post" action="/api/admin/plans" className="space-y-3 rounded-xl bg-gray-50 p-3">
            <input type="hidden" name="key" value={key} />
            <input type="hidden" name="sub" value={sub} />
            <input type="hidden" name="siteId" value={site.site_id} />
            <input type="hidden" name="action" value="grant" />
            <p className="font-semibold">{granted ? "Change Pro Plus" : "Turn on Pro Plus"}</p>
            <label className="flex items-center gap-2">
              Until
              <input type="date" name="until" defaultValue={granted ? day(until) : defaultUntil} className="rounded-lg border p-1.5" />
            </label>
            <fieldset className="space-y-1">
              <legend className="font-medium">Clients&apos; text replies for the team</legend>
              <label className="flex items-center gap-2">
                <input type="radio" name="team" value="forward" defaultChecked={!replies} /> ${STAFF_PRICE} seats: forwarded to the groomer (they
                can&apos;t reply)
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="team" value="reply" defaultChecked={replies} /> ${STAFF_REPLY_PRICE} seats: groomers can reply
              </label>
            </fieldset>
            <button className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white">{granted ? "Save" : "Turn on Pro Plus"}</button>
          </form>

          {granted && (
            <form method="post" action="/api/admin/plans">
              <input type="hidden" name="key" value={key} />
              <input type="hidden" name="sub" value={sub} />
              <input type="hidden" name="siteId" value={site.site_id} />
              <input type="hidden" name="action" value="revoke" />
              <button className="rounded-lg border border-red-300 px-4 py-2 font-semibold text-red-700">Turn off Pro Plus now</button>
            </form>
          )}
        </section>
      )}

      <h2 className="mt-8 text-lg font-semibold">Pro Plus by hand right now</h2>
      {(grants ?? []).length ? (
        <ul className="mt-2 divide-y rounded-xl border">
          {((grants ?? []) as { site_id: string; proplus_until: string }[]).map((g) => (
            <li key={g.site_id} className="flex justify-between px-3 py-2">
              <a className="underline" href={`?key=${encodeURIComponent(key)}&sub=${encodeURIComponent(g.site_id)}`}>
                {g.site_id}
              </a>
              <span className="text-gray-600">until {day(g.proplus_until)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-gray-500">Nobody.</p>
      )}
    </main>
  );
}
