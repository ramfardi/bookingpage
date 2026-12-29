import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminKeyOk } from "@/app/lib/adminKey";

import { getSupabase } from "@/app/lib/supabase";
import { monthlyCap, segmentCount } from "@/app/lib/sms";
import { STAFF_PRICE } from "@/app/lib/staff";

/*
 * /admin/text-costs?key=ADMIN_REPORT_KEY[&month=YYYY-MM]
 *
 * For SimpleBookMe only (not linked anywhere): texts each site sent in a
 * month, its groomer seats and allowance, and what those texts cost you,
 * so you can check the 200 texts per groomer allowance is covered by the
 * staff price. Without the right key the page doesn't exist (404).
 *
 * Costs are estimates: SMS_COST_PER_TEXT (default 0.0125 USD, carrier
 * fees included) per outgoing text, plus SMS_NUMBER_MONTHLY (default
 * 1.15 USD) for the one shared number. Check them against your Twilio bill.
 */

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Text costs", robots: { index: false, follow: false } };

const money = (n: number) => `$${n.toFixed(2)}`;


export default async function Page({ searchParams }: { searchParams: Promise<{ key?: string; month?: string }> }) {
  const { key = "", month: monthParam } = await searchParams;
  if (!adminKeyOk(key)) notFound();

  const now = new Date();
  const month = /^\d{4}-\d{2}$/.test(monthParam ?? "") ? monthParam! : now.toISOString().slice(0, 7);
  const start = new Date(`${month}-01T00:00:00Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const perText = Number(process.env.SMS_COST_PER_TEXT) > 0 ? Number(process.env.SMS_COST_PER_TEXT) : 0.0125;
  const numberCost = Number(process.env.SMS_NUMBER_MONTHLY) >= 0 && process.env.SMS_NUMBER_MONTHLY ? Number(process.env.SMS_NUMBER_MONTHLY) : 1.15;

  // Outgoing texts this month, counted per site (same rule as the monthly cap).
  const db = getSupabase();
  const counts = new Map<string, number>();
  for (let from = 0; from < 200_000; from += 1000) {
    const { data, error } = await db
      .from("sms_messages")
      .select("site_id, kind, body")
      .in("status", ["scheduled", "sent"])
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString())
      .order("created_at")
      .range(from, from + 999);
    if (error) throw new Error(`sms_messages: ${error.message}`);
    // Segments, what Twilio bills (a long text is 2 or 3). Older reminder rows have no body: 2.
    for (const r of (data ?? []) as { site_id: string; kind: string; body: string | null }[])
      counts.set(r.site_id, (counts.get(r.site_id) ?? 0) + segmentCount(r.body, r.kind === "reminder" ? 2 : 1));
    if (!data || data.length < 1000) break;
  }

  const ids = [...counts.keys()];
  const [sitesRes, subsRes] = ids.length
    ? await Promise.all([
        db.from("sites").select("site_id, data->businessName").in("site_id", ids),
        db.from("site_subscriptions").select("site_id, plan, staff_seats").in("site_id", ids),
      ])
    : [{ data: [] }, { data: [] }];
  const names = new Map(((sitesRes.data ?? []) as { site_id: string; businessName?: string }[]).map((s) => [s.site_id, s.businessName ?? s.site_id]));
  const subs = new Map(((subsRes.data ?? []) as { site_id: string; plan: string | null; staff_seats?: number | null }[]).map((s) => [s.site_id, s]));

  const rows = ids
    .map((id) => {
      const texts = counts.get(id) ?? 0;
      const seats = Math.max(0, Number(subs.get(id)?.staff_seats) || 0);
      const cost = texts * perText;
      const staffRevenue = seats * STAFF_PRICE;
      // Texts above the base allowance, paid for by the staff seats.
      const extraTexts = Math.max(0, texts - monthlyCap(0));
      return {
        id,
        name: names.get(id) ?? id,
        plan: subs.get(id)?.plan ?? "—",
        seats,
        texts,
        cap: monthlyCap(seats),
        perGroomer: Math.round(texts / (1 + seats)),
        cost,
        extraCost: extraTexts * perText,
        staffRevenue,
      };
    })
    .sort((a, b) => b.texts - a.texts);

  const totalTexts = rows.reduce((s, r) => s + r.texts, 0);
  const totalCost = totalTexts * perText + numberCost;

  return (
    <main className="mx-auto max-w-5xl p-6 text-sm">
      <h1 className="text-2xl font-bold">Text costs · {month}</h1>
      <p className="mt-1 text-gray-600">
        Counted in segments (160 characters each; what Twilio bills). Estimated at {money(perText)} per segment plus {money(numberCost)} for the shared number. Incoming texts are free for
        groomers and not counted here.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border p-4">
          <p className="text-gray-500">Texts sent</p>
          <p className="text-2xl font-bold">{totalTexts}</p>
        </div>
        <div className="rounded-xl border p-4">
          <p className="text-gray-500">Estimated cost</p>
          <p className="text-2xl font-bold">{money(totalCost)}</p>
        </div>
        <div className="rounded-xl border p-4">
          <p className="text-gray-500">Sites texting</p>
          <p className="text-2xl font-bold">{rows.length}</p>
        </div>
      </div>

      <table className="mt-6 w-full text-left">
        <thead className="text-xs uppercase text-gray-500">
          <tr>
            <th className="py-2 pr-2">Site</th>
            <th className="py-2 pr-2">Plan</th>
            <th className="py-2 pr-2 text-right">Groomer seats</th>
            <th className="py-2 pr-2 text-right">Texts / allowance</th>
            <th className="py-2 pr-2 text-right">Per person</th>
            <th className="py-2 pr-2 text-right">Cost</th>
            <th className="py-2 text-right">Seats cover extra texts?</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t">
              <td className="py-2 pr-2">{r.name}</td>
              <td className="py-2 pr-2">{r.plan}</td>
              <td className="py-2 pr-2 text-right">{r.seats}</td>
              <td className="py-2 pr-2 text-right">
                {r.texts} / {r.cap}
              </td>
              <td className="py-2 pr-2 text-right">{r.perGroomer}</td>
              <td className="py-2 pr-2 text-right">{money(r.cost)}</td>
              <td className="py-2 text-right">
                {r.seats === 0 ? "—" : `${money(r.extraCost)} of ${money(r.staffRevenue)} ${r.extraCost <= r.staffRevenue ? "✓" : "⚠️"}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="mt-6 text-gray-500">No texts this month.</p>}
      <p className="mt-6 text-xs text-gray-500">
        &ldquo;Per person&rdquo; = texts ÷ (owner + groomer seats). The last column compares the cost of texts above the base{" "}
        {monthlyCap(0)} with what the groomer seats pay you.
      </p>
    </main>
  );
}
