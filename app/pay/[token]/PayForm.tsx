"use client";

import { useState } from "react";
import { pick, type ClientLanguage } from "@/app/lib/i18n";
import { pay as payText } from "@/app/lib/i18n/text/pay";

/* Pay page: pick a tip, then go to Stripe Checkout (POST /api/pay/checkout). */

const TIPS = [0, 10, 15, 20];

export default function PayForm({
  token,
  amountCents,
  currency,
  lang = "en",
}: {
  token: string;
  amountCents: number;
  currency: string;
  lang?: ClientLanguage; // pet grooming: the site's client language
}) {
  const tx = pick(payText, lang);
  const [tipPct, setTipPct] = useState<number | "custom">(15);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const symbol = currency === "eur" ? "€" : currency === "gbp" ? "£" : "$";
  const tipCents =
    tipPct === "custom" ? Math.max(0, Math.round((Number(custom) || 0) * 100)) : Math.round((amountCents * tipPct) / 100);
  const fmt = (c: number) => `${symbol}${(c / 100).toFixed(2)}`;

  async function pay() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/pay/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, tipCents }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.url) throw new Error((lang === "en" && json?.error) || tx.startFailed);
      window.location.href = json.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : tx.startFailed);
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <p className="text-sm font-semibold text-gray-900">{tx.addTip}</p>
      <div className="mt-2 grid grid-cols-5 gap-2">
        {TIPS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setTipPct(p)}
            className={`rounded-xl border px-2 py-2.5 text-sm font-semibold ${
              tipPct === p ? "border-teal-700 bg-teal-700 text-white" : "border-gray-300 text-gray-800 hover:border-teal-500"
            }`}
          >
            {p === 0 ? tx.noTip : `${p}%`}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setTipPct("custom")}
          className={`rounded-xl border px-2 py-2.5 text-sm font-semibold ${
            tipPct === "custom" ? "border-teal-700 bg-teal-700 text-white" : "border-gray-300 text-gray-800 hover:border-teal-500"
          }`}
        >
          {tx.other}
        </button>
      </div>
      {tipPct === "custom" && (
        <input
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          placeholder={tx.tipAmount(symbol)}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          className="mt-2 w-full rounded-xl border p-3"
        />
      )}

      <div className="mt-5 flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
        <span className="text-gray-600">{tx.totalWithTip(tipCents > 0 ? fmt(tipCents) : "")}</span>
        <span className="text-xl font-bold text-gray-900">{fmt(amountCents + tipCents)}</span>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <button
        type="button"
        onClick={pay}
        disabled={busy}
        className="mt-4 w-full rounded-xl bg-teal-700 px-6 py-3.5 font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {busy ? tx.opening : tx.pay(fmt(amountCents + tipCents))}
      </button>
    </div>
  );
}
