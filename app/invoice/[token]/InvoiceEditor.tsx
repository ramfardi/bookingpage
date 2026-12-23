"use client";

import { useState } from "react";
import { applyTaxes, isPaymentItem, type Tax } from "@/app/lib/taxes";

/* Owner's invoice editor: add / remove / adjust items, note, send, mark paid. */

type Item = { label: string; cents: number; kind?: "tax" | "payment" };
type Row = { label: string; amount: string; payment?: boolean };

const QUICK = ["De-matting", "Nail trim", "Teeth brushing", "Flea treatment", "Discount"];

export default function InvoiceEditor({
  token,
  initialItems,
  taxes = [],
  initialNote,
  status: initialStatus,
  currency,
  clientEmail,
  payWith,
  instructions,
}: {
  token: string;
  initialItems: Item[];
  taxes?: Tax[];
  initialNote: string;
  status: "draft" | "sent" | "paid";
  currency: string;
  clientEmail: string;
  payWith: string | null;
  instructions: string | null;
}) {
  const sym = currency === "eur" ? "€" : currency === "gbp" ? "£" : "$";
  // Tax lines are worked out (below), not edited.
  const [rows, setRows] = useState<Row[]>(
    initialItems
      .filter((i) => i.kind !== "tax")
      .map((i) => ({ label: i.label, amount: (i.cents / 100).toFixed(2), payment: isPaymentItem(i) }))
  );
  const [note, setNote] = useState(initialNote);
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const items: Item[] = rows
    .filter((r) => r.label.trim() && r.amount.trim() !== "" && Number.isFinite(Number(r.amount)))
    .map((r) => ({ label: r.label.trim(), cents: Math.round(Number(r.amount) * 100), ...(r.payment ? { kind: "payment" as const } : {}) }));
  // Same calculation as the server: charges, tax, then payments made.
  const withTax = applyTaxes(items, taxes);
  const taxLines = withTax.filter((i) => i.kind === "tax");
  const total = withTax.reduce((s, i) => s + i.cents, 0);
  const fmt = (c: number) => `${c < 0 ? "−" : ""}${sym}${(Math.abs(c) / 100).toFixed(2)}`;
  const paid = status === "paid";

  async function act(action: "save" | "send" | "paid") {
    if (action === "send" && !confirm(`Send this invoice (${fmt(total)}) to ${clientEmail}?`)) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const res = await fetch("/api/invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action, items, note }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Something went wrong.");
      setStatus(json.status ?? status);
      setMsg(action === "send" ? `✓ Sent to ${clientEmail}.` : action === "paid" ? "✓ Marked as paid." : "✓ Saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const set = (i: number, patch: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span
          className={`rounded-full px-3 py-1 font-semibold ${
            paid ? "bg-emerald-100 text-emerald-800" : status === "sent" ? "bg-indigo-100 text-indigo-800" : "bg-gray-100 text-gray-700"
          }`}
        >
          {paid ? "Paid" : status === "sent" ? "Sent, waiting for payment" : "Draft, not sent yet"}
        </span>
      </div>

      <div className="rounded-2xl border bg-white p-5">
        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                className="min-w-0 flex-1 rounded-lg border border-gray-300 p-2 text-sm"
                value={r.label}
                maxLength={80}
                disabled={paid}
                placeholder="Item"
                onChange={(e) => set(i, { label: e.target.value })}
              />
              <span className="text-sm text-gray-500">{sym}</span>
              <input
                className="w-24 rounded-lg border border-gray-300 p-2 text-right text-sm"
                type="number"
                step="0.01"
                inputMode="decimal"
                value={r.amount}
                disabled={paid}
                onChange={(e) => set(i, { amount: e.target.value })}
              />
              {!paid && (
                <button type="button" aria-label="Remove item" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="px-2 text-lg text-gray-400 hover:text-red-600">
                  ×
                </button>
              )}
            </div>
          ))}
        </div>

        {!paid && (
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={() => setRows([...rows, { label: "", amount: "" }])} className="rounded-lg border border-teal-600 px-3 py-1 font-semibold text-teal-800 hover:bg-teal-50">
              + Add item
            </button>
            {QUICK.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setRows([...rows, { label: q, amount: q === "Discount" ? "-10.00" : "" }])}
                className="rounded-lg bg-gray-100 px-3 py-1 text-gray-700 hover:bg-gray-200"
              >
                + {q}
              </button>
            ))}
          </div>
        )}

        {taxLines.length > 0 && (
          <div className="mt-3 space-y-1 border-t pt-3 text-sm text-gray-700">
            {taxLines.map((t) => (
              <div key={t.label} className="flex justify-between">
                <span>{t.label}</span>
                <span>{fmt(t.cents)}</span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t pt-3">
          <span className="font-semibold text-gray-900">Total</span>
          <span className="text-2xl font-bold text-gray-900">{fmt(total)}</span>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Use a negative amount (e.g. −10) for a discount. Prices before tax, as on your price list.
          {taxes.length > 0 ? " Tax is added automatically (set in Card payments)." : ""}
        </p>
      </div>

      <textarea
        className="w-full rounded-xl border border-gray-300 p-3 text-sm"
        rows={3}
        maxLength={1000}
        disabled={paid}
        placeholder="Note to the client (optional), e.g. Bella was a star! Brush behind her ears twice a week."
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />

      <div className="rounded-xl bg-gray-100 p-3 text-sm text-gray-700">
        {payWith ? (
          <>
            <strong>How the client pays:</strong> {payWith}
            {instructions && (
              <span className="mt-1 block whitespace-pre-line text-gray-600">
                {payWith.startsWith("No payment link") ? "" : "Other ways to pay: "}
                {instructions}
              </span>
            )}
          </>
        ) : (
          <>
            <strong>No payment method yet.</strong> In your editor, open Booking &amp; payments → How you get paid and
            choose how clients pay you. You can still save this invoice.
          </>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {msg && <p className="text-sm font-medium text-emerald-700">{msg}</p>}

      {!paid && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || !items.length}
            onClick={() => act("send")}
            className="rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {busy ? "Working…" : status === "sent" ? `Send again (${fmt(total)})` : `Send to client (${fmt(total)})`}
          </button>
          <button type="button" disabled={busy || !items.length} onClick={() => act("save")} className="rounded-xl border px-5 py-3 font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50">
            Save draft
          </button>
          {status === "sent" && (
            <button type="button" disabled={busy} onClick={() => act("paid")} className="rounded-xl border border-emerald-600 px-5 py-3 font-semibold text-emerald-800 hover:bg-emerald-50">
              Mark as paid
            </button>
          )}
        </div>
      )}
      <p className="text-xs text-gray-500">This page is private to you. Keep the email it came in.</p>
    </div>
  );
}
