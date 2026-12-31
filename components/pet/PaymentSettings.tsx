"use client";
import { useT } from "@/components/OwnerLanguage";

import { cleanMethods } from "@/app/lib/payMethods";
import { useCallback, useEffect, useState } from "react";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { TAX_PRESETS } from "@/app/lib/taxes";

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
  const t = useT();
  const p: Payments = payments ?? {};
  // "How you get paid" (PayMethodsPicker): Stripe only with "Card online";
  // the own-link field lives in the picker once methods are chosen.
  const methods = cleanMethods(p.methods);
  const showStripe = !methods || methods.includes("card_online");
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
        <h3 className="font-semibold">{showStripe ? t("Card payments, invoices & taxes") : t("Invoices & taxes")}</h3>
        <p className="mt-1 text-sm text-gray-500">
          {showStripe
            ? t("Get paid by card after each visit: email a pay link or show a QR code, and clients can add a tip. Optional: clients save a card when booking so you can charge a no-show fee. Money goes straight to your own Stripe account; SimpleBookMe takes no cut.") : t("Review and send an invoice after each visit. It shows the total and the ways to pay you chose above. To take card payments online, tick \"Card online with SimpleBookMe\" above.")}
        </p>
      </div>

      {locked ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          <span>{t("🔒 Card payments are a Pro feature.")}</span>
          {onUpgrade && (
            <button type="button" onClick={onUpgrade} className="font-semibold underline">
              {t("Upgrade to Pro")}
            </button>
          )}
        </div>
      ) : (
        <>
          {showStripe && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
            <div className="text-sm">
              {!status ? (
                <span className="text-gray-500">{t("Checking…")}</span>
              ) : status.chargesEnabled ? (
                <span className="font-semibold text-emerald-700">{t("✓ Stripe connected")}{status.currency ? ` (${status.currency.toUpperCase()})` : ""}</span>
              ) : status.connected ? (
                <span className="text-amber-800">{t("Stripe setup isn't finished yet.")}</span>
              ) : (
                <span className="text-gray-700">{t("Not connected")}</span>
              )}
            </div>
            {!status?.chargesEnabled && (
              <button
                type="button"
                onClick={connect}
                disabled={busy}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {busy ? t("Opening Stripe…") : status?.connected ? t("Finish Stripe setup") : t("Connect Stripe")}
              </button>
            )}
          </div>
          )}

          {showStripe && status?.chargesEnabled && (
            <div className="space-y-2">
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" className="mt-0.5" checked={Boolean(p.cardOnFile)} onChange={(e) => onChange({ ...p, cardOnFile: e.target.checked })} />
                <span>
                  {t("Ask clients to save a card after they request a booking (no-show protection)")}
                  <span className="block text-xs text-gray-500">{t("Optional for the client. Nothing is charged unless you charge a no-show fee.")}</span>
                </span>
              </label>
              <div className="flex items-center gap-2 text-sm">
                <span className="shrink-0 whitespace-nowrap text-gray-700">{t("No-show fee")}</span>
                <input
                  className="w-24 shrink-0 rounded-lg border border-gray-300 p-2 text-sm focus:border-teal-600 focus:outline-none"
                  type="number"
                  min={0}
                  step="1"
                  placeholder={t("e.g. 40")}
                  value={p.noShowFee ?? ""}
                  onChange={(e) => onChange({ ...p, noShowFee: e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)) })}
                />
                <span className="text-xs text-gray-500">{status.currency?.toUpperCase() ?? ""} · {t("mention it in your grooming policy")}</span>
              </div>
            </div>
          )}
          {/* Invoices: owner reviews and sends after each visit */}
          <div className="space-y-2 rounded-xl border p-3">
            <p className="text-sm font-semibold text-gray-900">{t("Invoices")}</p>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={p.invoiceEmail !== false}
                onChange={(e) => onChange({ ...p, invoiceEmail: e.target.checked })}
              />
              <span>
                {t("Email me the invoice to review when each appointment ends")}
                <span className="block text-xs text-gray-500">
                  {t("Add or remove items and adjust the price, then send it to the client with one click.")}
                </span>
              </span>
            </label>
            {!methods && !status?.chargesEnabled && (
              <div>
                <span className="mb-1 block text-xs font-medium text-gray-600">{t("Your payment link (used while Stripe isn't connected)")}</span>
                <input
                  className={input}
                  inputMode="url"
                  placeholder={t("https://paypal.me/yourname (gets the exact amount) or your Square / Stripe link")}
                  value={p.invoiceLink ?? ""}
                  onChange={(e) => onChange({ ...p, invoiceLink: e.target.value })}
                />
                <p className="mt-1 text-xs text-gray-500">{t("Leave empty to use your deposit link.")}</p>
              </div>
            )}
            <div>
              <span className="mb-1 block text-xs font-medium text-gray-600">
                {methods ? t("Extra payment note (optional, shown on invoices)") : t("Other ways to pay (optional, shown on invoices)")}
              </span>
              <textarea
                className={input}
                rows={2}
                maxLength={300}
                placeholder={t("e.g. Interac e-Transfer to pay@happypaws.ca, or cash at the van")}
                value={p.payInstructions ?? ""}
                onChange={(e) => onChange({ ...p, payInstructions: e.target.value })}
              />
            </div>
          </div>
          {/* Sales taxes added to invoices */}
          <div className="space-y-2 rounded-xl border p-3">
            <p className="text-sm font-semibold text-gray-900">{t("Taxes on invoices")}</p>
            <p className="text-xs text-gray-500">
              {t("Only if you're registered to collect them. Added to each invoice from your prices and fees.")}
            </p>
            {(p.taxes ?? []).map((tax, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  className={`${input.replace("w-full ", "")} min-w-0 flex-1`}
                  placeholder="GST"
                  maxLength={20}
                  value={tax.name}
                  onChange={(e) => onChange({ ...p, taxes: (p.taxes ?? []).map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })}
                />
                <input
                  className={`${input.replace("w-full ", "")} w-24 shrink-0 text-right`}
                  type="number"
                  step="0.001"
                  min="0"
                  max="30"
                  aria-label={t("Rate in percent")}
                  value={Number.isFinite(tax.rate) ? tax.rate : ""}
                  onChange={(e) => onChange({ ...p, taxes: (p.taxes ?? []).map((x, j) => (j === i ? { ...x, rate: Number(e.target.value) } : x)) })}
                />
                <span className="text-sm text-gray-500">%</span>
                <button
                  type="button"
                  aria-label={t("Remove tax")}
                  className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-300 disabled:cursor-not-allowed disabled:opacity-40"
                  onClick={() => onChange({ ...p, taxes: (p.taxes ?? []).filter((_, j) => j !== i) })}
                >
                  {t("Remove")}
                </button>
              </div>
            ))}
            {(p.taxes ?? []).length < 3 && (
              <div className="flex flex-wrap gap-1.5">
                {TAX_PRESETS.filter((tp) => !(p.taxes ?? []).some((x) => x.name === tp.name)).map((tp) => (
                  <button
                    key={tp.name}
                    type="button"
                    className="rounded-full border border-teal-600 px-2.5 py-0.5 text-xs font-medium text-teal-800 hover:bg-teal-50"
                    onClick={() => onChange({ ...p, taxes: [...(p.taxes ?? []), tp] })}
                  >
                    + {tp.name} {tp.rate}%
                  </button>
                ))}
              </div>
            )}
          </div>
          {error && <p className="text-sm text-red-600">{t(error)}</p>}
        </>
      )}
    </div>
  );
}
