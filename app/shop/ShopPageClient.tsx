"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useHostConfig, type HostConfigProps } from "@/app/lib/useHostConfig";
import { useSiteBase } from "@/app/lib/useSiteBase";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { currencySymbol } from "@/app/lib/servicePrice";
import { linesCount, linesTotal, parseSelection, selectionParam, shopActive, shopLines } from "@/app/lib/shop";
import ShopGrid, { SHOP_STORE } from "@/components/pet/ShopGrid";

/*
 * The groomer's Shop page. Clients pick products and either:
 * - book a groom with them (Services page, items carried along), or
 * - add them to their next groom (email + one-tap confirm), or
 * - buy one now with the groomer's own payment link.
 */

export default function ShopPage(props: HostConfigProps) {
  const { customer, mode } = useHostConfig(props);
  const base = useSiteBase();
  const [sel, setSel] = useState<Record<string, number>>({});
  const [panel, setPanel] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    try {
      setSel(parseSelection(sessionStorage.getItem(SHOP_STORE)));
    } catch {
      // storage blocked
    }
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(SHOP_STORE, selectionParam(sel));
    } catch {
      // storage blocked
    }
  }, [sel]);

  if (mode !== "client") return null;
  const c = customer as CustomerConfig;
  const on = shopActive(c);
  const lines = shopLines(c, sel);
  const count = linesCount(lines);
  const sym = currencySymbol(c);
  const total = linesTotal(lines);
  const money = `${sym}${Number.isInteger(total) ? total : total.toFixed(2)}`;
  const bookHref = `${base}/pricing?items=${encodeURIComponent(selectionParam(sel))}`;

  async function addToNextGroom(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/shop/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId: c.siteId, email, items: selectionParam(sel) }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Something went wrong. Please try again.");
      setMessage({
        ok: true,
        text: `If you have an upcoming appointment, we've emailed ${email.trim()} a link to confirm. Tap it and ${c.businessName || "your groomer"} will bring your items.`,
      });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Something went wrong." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-5 pb-32 pt-24 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-gray-950 sm:text-5xl">{c.shop?.title?.trim() || "Shop"}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-gray-600">
            {c.shop?.intro?.trim() || `Products ${c.businessName || "we"} use and love. Add them to your next groom and we'll bring them.`}
          </p>
        </div>

        {!on ? (
          <p className="mt-12 rounded-2xl bg-white p-8 text-center text-gray-500 shadow-sm">The shop isn&apos;t open right now. Please check back soon.</p>
        ) : (
          <div className="mt-10">
            <ShopGrid customer={c} selection={sel} onChange={setSel} showBuy />
          </div>
        )}
      </div>

      {/* Bottom bar: what to do with the picked items */}
      {on && count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 px-5 py-4 shadow-2xl backdrop-blur">
          <div className="mx-auto max-w-4xl">
            {!panel ? (
              <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="font-semibold text-gray-900">
                  🛍 {count} item{count === 1 ? "" : "s"} · {money}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPanel(true)}
                    className="rounded-xl border-2 border-indigo-600 px-5 py-2.5 font-semibold text-indigo-700 hover:bg-indigo-50"
                  >
                    Add to my next groom
                  </button>
                  <Link href={bookHref} className="rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700">
                    Book a groom with these
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={addToNextGroom} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">Add to your next groom</p>
                    <p className="text-sm text-gray-600">Enter the email you booked with. We&apos;ll send you a link to confirm.</p>
                  </div>
                  <button type="button" aria-label="Close" onClick={() => setPanel(false)} className="text-2xl leading-none text-gray-400 hover:text-gray-700">
                    ×
                  </button>
                </div>
                {message ? (
                  <div className={`rounded-xl p-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
                    {message.text}
                    {message.ok && (
                      <p className="mt-2">
                        No appointment yet?{" "}
                        <Link href={bookHref} className="font-semibold underline">
                          Book a groom with these items
                        </Link>
                      </p>
                    )}
                  </div>
                ) : null}
                {!message?.ok && (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="min-w-0 flex-1 rounded-xl border border-gray-300 px-4 py-3 text-base focus:border-indigo-500 focus:outline-none"
                    />
                    <button type="submit" disabled={busy} className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
                      {busy ? "Sending…" : "Send me the link"}
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
