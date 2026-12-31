"use client";
import { useT } from "@/components/OwnerLanguage";

import { useState } from "react";

/*
 * Clients / Upcoming: get paid for a visit. Request payment (email the
 * pay link or show a QR code for the client to scan in the van), see
 * what was paid (incl. tip), and charge a no-show fee to a saved card.
 * POST /api/site/{siteId}/payments.
 */

type VisitInfo = {
  chargesEnabled: boolean;
  currency: string;
  suggestedCents: number | null;
  payments: { kind: string; amount_cents: number; tip_cents: number; paid_at: string | null }[];
  card: { brand: string | null; last4: string | null } | null;
  noShowFee: number | null;
  invoiceUrl?: string;
};

const sym = (c: string) => (c === "eur" ? "€" : c === "gbp" ? "£" : "$");

export default function PaymentControl({
  siteId,
  editToken,
  eventUID,
  noShow = false,
}: {
  siteId: string;
  editToken: string;
  eventUID: string;
  noShow?: boolean;
}) {
  const t = useT();
  const [info, setInfo] = useState<VisitInfo | null>(null);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [qr, setQr] = useState<{ url: string; img: string } | null>(null);

  async function call(body: object) {
    const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-edit-token": editToken },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.error || "Something went wrong.");
    return json;
  }

  async function load() {
    setOpen(true);
    setError("");
    try {
      const v = (await call({ action: "visit", eventUID })) as VisitInfo;
      setInfo(v);
      if (v.suggestedCents) setAmount((v.suggestedCents / 100).toFixed(2));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  }

  async function request(email: boolean) {
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const r = await call({ action: "request", eventUID, amountCents: Math.round(Number(amount) * 100), email });
      if (email) setMsg(r.emailed ? t("✓ Pay link emailed for {amount}.", { amount: `${sym(info?.currency ?? "usd")}${Number(amount).toFixed(2)}` }) : r.error);
      else {
        const QR = await import("qrcode");
        setQr({ url: r.url, img: await QR.toDataURL(r.url, { width: 260, margin: 1 }) });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function chargeNoShow() {
    if (!info?.noShowFee || !confirm(t("Charge the {amount} no-show fee to the client's saved card?", { amount: `${sym(info.currency)}${info.noShowFee}` }))) return;
    setBusy(true);
    setError("");
    try {
      const r = await call({ action: "no_show", eventUID });
      setMsg(t("✓ Charged {amount} to {card}.", { amount: r.charged, card: r.card }));
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={load} className="mt-2 text-xs font-semibold text-indigo-700 hover:underline">
        {t("💳 Payment")}
      </button>
    );
  }

  const paid = info?.payments ?? [];
  const c = info?.currency ?? "usd";

  return (
    <div className="mt-2 space-y-2 rounded-lg border border-indigo-100 bg-indigo-50/40 p-3 text-sm">
      {!info && !error && <p className="text-gray-500">{t("Loading…")}</p>}
      {paid.map((p, i) => (
        <p key={i} className="font-medium text-emerald-700">
          ✓ {p.kind === "no_show" ? t("No-show fee") : t("Paid")} {sym(c)}
          {((p.amount_cents + p.tip_cents) / 100).toFixed(2)}
          {p.tip_cents > 0 ? " " + t("(incl. {amount} tip)", { amount: `${sym(c)}${(p.tip_cents / 100).toFixed(2)}` }) : ""}
        </p>
      ))}

      {info?.invoiceUrl && !noShow && (
        <a href={info.invoiceUrl} target="_blank" rel="noreferrer" className="inline-block font-semibold text-teal-700 hover:underline">
          {t("🧾 Review & send invoice (add or remove items)")}
        </a>
      )}

      {info && !info.chargesEnabled && (
        <p className="text-amber-800">{t("Connect Stripe under Pet grooming tools → Card payments for card payments and tips, or send an invoice with your own payment link.")}</p>
      )}

      {info?.chargesEnabled && !noShow && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-gray-700">{t("Amount")} {sym(c)}</span>
          <input
            type="number"
            min={1}
            step="0.01"
            className="w-24 rounded-md border border-gray-300 px-2 py-1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <button type="button" disabled={busy || !amount} onClick={() => request(true)} className="rounded-md bg-indigo-600 px-3 py-1 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
            {t("Email pay link")}
          </button>
          <button type="button" disabled={busy || !amount} onClick={() => request(false)} className="rounded-md border border-indigo-600 px-3 py-1 font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50">
            {t("Show QR code")}
          </button>
        </div>
      )}

      {info?.chargesEnabled && noShow && (
        <div className="flex flex-wrap items-center gap-2">
          {info.card ? (
            info.noShowFee ? (
              <button type="button" disabled={busy} onClick={chargeNoShow} className="rounded-md bg-red-600 px-3 py-1 font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                {t("Charge {amount} no-show fee", { amount: `${sym(c)}${info.noShowFee}` })}
              </button>
            ) : (
              <span className="text-gray-600">{t("Set a no-show fee in Card payments to charge it.")}</span>
            )
          ) : (
            <span className="text-gray-600">{t("This client hasn't saved a card.")}</span>
          )}
          {info.card && <span className="text-xs text-gray-500">{info.card.brand} •••• {info.card.last4}</span>}
        </div>
      )}

      {qr && (
        <div className="rounded-lg bg-white p-3 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr.img} alt={t("Payment QR code")} width={260} height={260} className="mx-auto" />
          <p className="mt-1 text-xs text-gray-600">{t("The client scans this with their phone camera to pay and tip.")}</p>
        </div>
      )}
      {msg && <p className="text-emerald-700">{msg}</p>}
      {error && <p className="text-red-600">{t(error)}</p>}
    </div>
  );
}
