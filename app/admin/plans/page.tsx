import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { adminKeyOk } from "@/app/lib/adminKey";
import { getSupabase } from "@/app/lib/supabase";
import { FREE_BOOKINGS, computeEntitlements, type SubscriptionRow } from "@/app/lib/petPlans";
import { countFreeBookings } from "@/app/lib/plan";
import { STAFF_PRICE, STAFF_REPLY_PRICE } from "@/app/lib/staff";
import { businessInCanada, canadaCheckDetails } from "@/app/lib/canada";
import { clientLanguage } from "@/app/lib/i18n";

/* The site's client language: "English" or "🇫🇷 French" etc. (answer them in their language). */
const LANG_LABEL: Record<string, string> = { en: "English", fr: "🇫🇷 French", es: "Spanish", pt: "Portuguese", de: "German", ar: "Arabic" };
const langBadge = (c: CustomerConfig | undefined) => {
  if (!c) return null;
  const l = clientLanguage(c);
  return (
    <span className={`ml-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${l === "en" ? "bg-gray-100 text-gray-700" : "bg-blue-100 text-blue-800"}`}>
      {LANG_LABEL[l] ?? l}
    </span>
  );
};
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
  const used = site ? await countFreeBookings(site.site_id) : null;
  const ent = site ? computeEntitlements(subRow as SubscriptionRow | null, Date.now(), used) : null;
  const groomers = site ? (site.data.staff?.members ?? []).filter((m) => !m.hidden).length : 0;
  const requested = (subRow as { proplus_requested_at?: string | null; proplus_requested_team?: string | null } | null) ?? null;
  const askedAt = requested?.proplus_requested_at ?? null;
  const askedTeam = requested?.proplus_requested_team ?? null;
  // Pre-select what they asked for; otherwise their current setting.
  const replies = askedAt ? askedTeam === "reply" : site?.data.staff?.groomerReplies === true;
  const inCanada = site ? businessInCanada(site.data) : false;
  const teamText = (t: string | null | undefined) =>
    t === "reply" ? `groomers at $${STAFF_REPLY_PRICE} (can reply)` : t === "forward" ? `groomers at $${STAFF_PRICE} (replies forwarded)` : "just them (no groomers)";

  // Pro Plus requests waiting (supabase/proplus_requests.sql; empty if not run yet).
  const { data: reqRows } = await db
    .from("site_subscriptions")
    .select("site_id, proplus_requested_at, proplus_requested_team")
    .not("proplus_requested_at", "is", null)
    .order("proplus_requested_at", { ascending: false });
  const reqIds = ((reqRows ?? []) as { site_id: string }[]).map((r) => r.site_id);
  const { data: reqSites } = reqIds.length ? await db.from("sites").select("site_id, subdomain, data").in("site_id", reqIds) : { data: [] };
  const reqSiteBy = new Map(((reqSites ?? []) as { site_id: string; subdomain: string | null; data: CustomerConfig }[]).map((s) => [s.site_id, s]));
  const requests = ((reqRows ?? []) as { site_id: string; proplus_requested_at: string; proplus_requested_team: string | null }[]).map((r) => {
    const s = reqSiteBy.get(r.site_id);
    return {
      siteId: r.site_id,
      at: r.proplus_requested_at,
      team: r.proplus_requested_team,
      subdomain: s?.subdomain || s?.data?.subdomain || r.site_id,
      business: s?.data?.businessName || "",
      groomers: (s?.data?.staff?.members ?? []).filter((m) => !m.hidden).length,
      canada: s ? businessInCanada(s.data) : false,
      data: s?.data,
    };
  });
  const until = (subRow as { proplus_until?: string | null } | null)?.proplus_until ?? null;
  const granted = Boolean(until && new Date(until).getTime() > Date.now());
  const defaultUntil = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);

  // Everyone with Pro Plus given by hand right now, with their site details.
  const { data: grantRows } = await db.from("site_subscriptions").select("*").gt("proplus_until", new Date().toISOString()).order("proplus_until");
  const grantIds = ((grantRows ?? []) as { site_id: string }[]).map((g) => g.site_id);
  const { data: grantSites } = grantIds.length ? await db.from("sites").select("site_id, subdomain, data").in("site_id", grantIds) : { data: [] };
  const siteBy = new Map(((grantSites ?? []) as { site_id: string; subdomain: string | null; data: CustomerConfig }[]).map((s) => [s.site_id, s]));
  // Free start used per site (bookings so far, of FREE_BOOKINGS).
  const grantUsed = await Promise.all(grantIds.map((id) => countFreeBookings(id)));
  const grants = ((grantRows ?? []) as (SubscriptionRow & { site_id: string; proplus_until: string })[]).map((g, i) => {
    const s = siteBy.get(g.site_id);
    const e = computeEntitlements(g, Date.now(), grantUsed[i]);
    return {
      used: grantUsed[i],
      trialEndsAt: g.trial_ends_at ?? null,
      planText: e.source === "subscription" ? `paying ${e.plan}` : e.source === "trial" ? "free start" : "free start over, no plan",
      siteId: g.site_id,
      until: g.proplus_until,
      subdomain: s?.subdomain || s?.data?.subdomain || g.site_id,
      business: s?.data?.businessName || "",
      groomers: (s?.data?.staff?.members ?? []).filter((m) => !m.hidden).length,
      replies: s?.data?.staff?.groomerReplies === true,
      data: s?.data,
    };
  });
  const post = (siteId: string, fields: Record<string, string>, label: string, cls: string) => (
    <form method="post" action="/api/admin/plans" className="inline">
      <input type="hidden" name="key" value={key} />
      <input type="hidden" name="sub" value={sub} />
      <input type="hidden" name="siteId" value={siteId} />
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button className={cls}>{label}</button>
    </form>
  );

  return (
    <main className="mx-auto max-w-3xl p-6 text-sm">
      <h1 className="text-2xl font-bold">Plans by hand</h1>
      <p className="mt-1 text-gray-600">
        The free start is Pro for everyone. Turn on Pro Plus for one groomer here, with ${STAFF_PRICE} seats (replies forwarded to the
        groomer, who can&apos;t reply) or ${STAFF_REPLY_PRICE} seats (groomers can reply). Nothing is charged.
      </p>
      {msg && <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-emerald-900">{msg}</p>}

      {requests.length > 0 && (
        <section className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-3">
          <h2 className="font-semibold text-amber-950">Pro Plus requests waiting ({requests.length})</h2>
          <ul className="mt-2 divide-y divide-amber-200">
            {requests.map((r) => (
              <li key={r.siteId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <a className="font-semibold underline" href={`?key=${encodeURIComponent(key)}&sub=${encodeURIComponent(r.subdomain)}`}>
                    {r.subdomain}
                  </a>
                  {r.business ? ` · ${r.business}` : ""}
                  {langBadge(r.data)}
                  <span className="block text-xs text-amber-900">
                    Wants Pro Plus with {teamText(r.team)} · {r.groomers} groomer{r.groomers === 1 ? "" : "s"} · asked {day(r.at)}
                    {!r.canada && " · ⚠ not in Canada"}
                  </span>
                </span>
                <span className="flex gap-2">
                  <a
                    href={`?key=${encodeURIComponent(key)}&sub=${encodeURIComponent(r.subdomain)}`}
                    className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    Review
                  </a>
                  {post(r.siteId, { action: "dismiss" }, "Dismiss", "rounded-lg border border-amber-400 px-2.5 py-1 text-xs font-semibold")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <form method="get" className="mt-4 flex gap-2">
        <input type="hidden" name="key" value={key} />
        <input name="sub" defaultValue={sub} placeholder="subdomain, e.g. seawallsuds" className="min-w-0 flex-1 rounded-lg border p-2" />
        <button className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white">Find</button>
      </form>

      {name && !site && <p className="mt-4 text-red-700">No site called &ldquo;{name}&rdquo;.</p>}

      {site && ent && (
        <section className="mt-6 space-y-4 rounded-2xl border p-4">
          <div>
            <p className="text-lg font-semibold">
              {site.data.businessName || site.site_id}
              {langBadge(site.data)}
            </p>
            <p className="text-gray-600">
              {site.data.subdomain}.simplebookme.com · site id {site.site_id}
            </p>
          </div>
          <ul className="grid gap-1 text-gray-700 sm:grid-cols-2">
            <li>Plan: {ent.plan ?? (ent.source === "trial" ? "free start (Pro)" : ent.source)}</li>
            <li>
              Free start: {used !== null ? `${Math.min(used, FREE_BOOKINGS)} of ${FREE_BOOKINGS} used` : "—"} · ends {day(ent.trialEndsAt)} at the latest
            </li>
            <li>Pro Plus by hand: {granted ? `on until ${day(until)}` : "off"}</li>
            <li>
              Groomers: {groomers} · replies: {replies ? `groomers can reply ($${STAFF_REPLY_PRICE})` : `forwarded only ($${STAFF_PRICE})`}
            </li>
            <li>Country: {site.data.contact?.country || site.data.contact?.province || "—"} (texts are Canada only)</li>
            {askedAt && (
              <li className="font-semibold text-amber-800 sm:col-span-2">
                Asked {day(askedAt)} for Pro Plus with {teamText(askedTeam)} (pre-selected below)
              </li>
            )}
          </ul>

          {!inCanada && (
            <p className="rounded-xl bg-amber-50 p-3 text-amber-900">
              Their settings don&apos;t say Canada ({canadaCheckDetails(site.data)}). Turning on Pro Plus here also marks the site as in Canada, so
              texts work. Texts still only go to Canadian mobile numbers.
            </p>
          )}
          {site.data.canadaOverride && <p className="text-xs text-gray-500">Marked as in Canada by you.</p>}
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
      {grants.length ? (
        <div className="mt-2 overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[820px] text-left">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">Site</th>
                <th className="px-3 py-2">Granted</th>
                <th className="px-3 py-2">Free start</th>
                <th className="px-3 py-2">Until</th>
                <th className="px-3 py-2 text-right">Change</th>
              </tr>
            </thead>
            <tbody>
              {grants.map((g) => (
                <tr key={g.siteId} className="border-t align-top">
                  <td className="px-3 py-2">
                    <a className="font-semibold underline" href={`?key=${encodeURIComponent(key)}&sub=${encodeURIComponent(g.subdomain)}`}>
                      {g.subdomain}
                    </a>
                    {langBadge(g.data)}
                    <span className="block text-xs text-gray-500">
                      {g.business ? `${g.business} · ` : ""}
                      {g.siteId}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    Pro Plus with {g.replies ? `$${STAFF_REPLY_PRICE} seats (groomers can reply)` : `$${STAFF_PRICE} seats (replies forwarded)`}
                    <span className="block text-xs text-gray-500">
                      {g.groomers} groomer{g.groomers === 1 ? "" : "s"} besides the owner
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    {g.used !== null ? (
                      <>
                        <span className="font-semibold">
                          {Math.min(g.used, FREE_BOOKINGS)} of {FREE_BOOKINGS}
                        </span>{" "}
                        used
                        <span className="mt-1 block h-1.5 w-24 overflow-hidden rounded-full bg-gray-200">
                          <span className="block h-full bg-teal-600" style={{ width: `${Math.min(100, (g.used / FREE_BOOKINGS) * 100)}%` }} />
                        </span>
                      </>
                    ) : (
                      "—"
                    )}
                    <span className="block text-xs text-gray-500">
                      {g.planText}
                      {g.trialEndsAt ? ` · ends ${day(g.trialEndsAt)} at the latest` : ""}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <form method="post" action="/api/admin/plans" className="flex items-center gap-1">
                      <input type="hidden" name="key" value={key} />
                      <input type="hidden" name="sub" value={sub} />
                      <input type="hidden" name="siteId" value={g.siteId} />
                      <input type="hidden" name="action" value="until" />
                      <input type="date" name="until" defaultValue={day(g.until)} className="rounded border p-1 text-xs" />
                      <button className="rounded border px-2 py-1 text-xs font-semibold">Save</button>
                    </form>
                    {g.trialEndsAt && new Date(g.trialEndsAt).getTime() > Date.now() && day(g.trialEndsAt) !== day(g.until) && (
                      <span className="mt-1 block">{post(g.siteId, { action: "until", until: day(g.trialEndsAt) }, "Match trial end", "text-xs text-indigo-700 underline")}</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap justify-end gap-2">
                      {g.replies
                        ? post(g.siteId, { action: "team", team: "forward" }, `Switch to $${STAFF_PRICE}`, "rounded-lg border px-2.5 py-1 text-xs font-semibold")
                        : post(g.siteId, { action: "team", team: "reply" }, `Switch to $${STAFF_REPLY_PRICE}`, "rounded-lg border px-2.5 py-1 text-xs font-semibold")}
                      {post(g.siteId, { action: "revoke" }, "Turn off Pro Plus", "rounded-lg border border-red-300 px-2.5 py-1 text-xs font-semibold text-red-700")}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-2 text-gray-500">Nobody.</p>
      )}
    </main>
  );
}
