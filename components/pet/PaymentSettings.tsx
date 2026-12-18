"use client";

import { useCallback, useEffect, useState } from "react";

import type { CustomerConfig } from "@/app/lib/customerConfig";

/*
 * Editor (Pro): card payments through the groomer's own Stripe account
 * (Stripe Connect). Connect / status, plus "ask clients to save a card"
 * and the no-show fee. POST /api/site/{siteId}/payments.
 */

type Payments = NonNullable<CustomerConfig["payments"]>;
type Status = { connected: boolean; chargesEnabled: boolean; detailsSubmitted: boolean; currency: string | null };

const input =
  "w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-teal-600 focus:outline-none";

export default function PaymentSettings({
  siteId,
  editToken,
  payments,
  onChange,
  locked = false,
  onUpgrade,
}: {
  siteId: string;
  editToken: string;
  payments?: Payments | null;
  onChange: (next: Payments) => void;
  locked?: boolean;
  onUpgrade?: () => void;
}) {
  const p: Payments = payments ?? {};
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const call = useCallback(
    async (action: string) => {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ action }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Something went wrong.");
      return json;
    },
    [siteId, editToken]
  );

  const refresh = useCallback(() => {
    if (locked) return;
    call("status")
      .then(setStatus)
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load payments."));
  }, [call, locked]);

  useEffect(() => {
    refresh();
    const onFocus = () => refresh(); // back from Stripe onboarding in another tab
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  async function connect() {
    setBusy(true);
    setError("");
    const tab = window.open("", "_blank");
    try {
      const { url } = await call("connect");
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (e) {
      tab?.close();
      setError(e instanceof Error ? e.message : "Couldn't open Stripe.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border bg-white p-4">
      <div>
        <h3 className="font-semibold">Card payments &amp; tips</h3>
        <p className="mt-1 text-sm text-gray-500">
          Get paid by card after each visit: email a pay link or show a QR code, and clients can add a tip. Optional:
          clients save a card when booking so you can charge a no-show fee. Money goes straight to your own Stripe
          account; SimpleBookMe takes no cut.
        </p>
      </div>

      {locked ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          <span>🔒 Card payments are a Pro feature.</span>
          {onUpgrade && (
            <button type="button" onClick={onUpgrade} className="font-semibold underline">
              Upgrade to Pro
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
            <div className="text-sm">
              {!status ? (
                <span className="text-gray-500">Checking…</span>
              ) : status.chargesEnabled ? (
                <span className="font-semibold text-emerald-700">✓ Stripe connected{status.currency ? ` (${status.currency.toUpperCase()})` : ""}</span>
              ) : status.connected ? (
                <span className="text-amber-800">Stripe setup isn&apos;t finished yet.</span>
              ) : (
                <span className="text-gray-700">Not connected</span>
              )}
            </div>
            {!status?.chargesEnabled && (
              <button
                type="button"
                onClick={connect}
                disabled={busy}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {busy ? "Opening Stripe…" : status?.connected ? "Finish Stripe setup" : "Connect Stripe"}
              </button>
            )}
          </div>

          {status?.chargesEnabled && (
            <div className="space-y-2">
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" className="mt-0.5" checked={Boolean(p.cardOnFile)} onChange={(e) => onChange({ ...p, cardOnFile: e.target.checked })} />
                <span>
                  Ask clients to save a card after they request a booking (no-show protection)
                  <span className="block text-xs text-gray-500">Optional for the client. Nothing is charged unless you charge a no-show fee.</span>
                </span>
              </label>
              <div className="flex items-center gap-2 text-sm">
                <span className="shrink-0 whitespace-nowrap text-gray-700">No-show fee</span>
                <input
                  className="w-24 shrink-0 rounded-lg border border-gray-300 p-2 text-sm focus:border-teal-600 focus:outline-none"
                  type="number"
                  min={0}
                  step="1"
                  placeholder="e.g. 40"
                  value={p.noShowFee ?? ""}
                  onChange={(e) => onChange({ ...p, noShowFee: e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)) })}
                />
                <span className="text-xs text-gray-500">{status.currency?.toUpperCase() ?? ""} · mention it in your grooming policy</span>
              </div>
            </div>
          )}
          {/* Invoices: owner reviews and sends after each visit */}
          <div className="space-y-2 rounded-xl border p-3">
            <p className="text-sm font-semibold text-gray-900">Invoices</p>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={p.invoiceEmail !== false}
                onChange={(e) => onChange({ ...p, invoiceEmail: e.target.checked })}
              />
              <span>
                Email me the invoice to review when each appointment ends
                <span className="block text-xs text-gray-500">
                  Add or remove items and adjust the price, then send it to the client with one click.
                </span>
              </span>
            </label>
            {!status?.chargesEnabled && (
              <div>
                <span className="mb-1 block text-xs font-medium text-gray-600">Your payment link (used while Stripe isn&apos;t connected)</span>
                <input
                  className={input}
                  inputMode="url"
                  placeholder="https://paypal.me/yourname (gets the exact amount) or your Square / Stripe link"
                  value={p.invoiceLink ?? ""}
                  onChange={(e) => onChange({ ...p, invoiceLink: e.target.value })}
                />
                <p className="mt-1 text-xs text-gray-500">Leave empty to use your deposit link.</p>
              </div>
            )}
            <div>
              <span className="mb-1 block text-xs font-medium text-gray-600">Other ways to pay (optional, shown on invoices)</span>
              <textarea
                className={input}
                rows={2}
                maxLength={300}
                placeholder="e.g. Interac e-Transfer to pay@happypaws.ca, or cash at the van"
                value={p.payInstructions ?? ""}
                onChange={(e) => onChange({ ...p, payInstructions: e.target.value })}
              />
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </>
      )}
    </div>
  );
}
