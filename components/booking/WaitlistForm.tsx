"use client";

import { useState } from "react";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { clientLanguage, pick } from "@/app/lib/i18n";
import { booking } from "@/app/lib/i18n/text/booking";

/*
 * Booking page (Pro sites): "No time that works? Join the waitlist".
 * POST /api/booking/waitlist. When a time opens up on one of their days,
 * the client gets an email with a link straight to it.
 */

const input = "w-full rounded-xl border p-3 text-sm";

function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function WaitlistForm({
  siteId,
  customer,
  service,
}: {
  siteId: string | null;
  customer: CustomerConfig;
  service: string;
}) {
  const tx = pick(booking, customer);
  const today = new Date().toLocaleDateString("en-CA");
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(addDays(today, 14));
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [pet, setPet] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  if (!siteId || customer.entitlements?.tier !== "pro") return null;

  async function join() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/booking/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, email, name, petName: pet, service, dateFrom: from, dateTo: to }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error((tx === booking.en && json?.error) || tx.waitlistFailed);
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : tx.waitlistFailed);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
        {tx.waitlistDone}
      </p>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm font-semibold text-indigo-700 hover:underline">
        {tx.waitlistOpen}
      </button>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
      <p className="text-sm font-semibold text-gray-900">{tx.waitlistTitle}</p>
      <p className="text-xs text-gray-600">
        {tx.waitlistText(service)}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-gray-600">
          {tx.dateFrom}
          <input type="date" className={input} min={today} value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="text-xs text-gray-600">
          {tx.dateTo}
          <input type="date" className={input} min={from} value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>
      <input className={input} type="email" placeholder={tx.yourEmail} value={email} onChange={(e) => setEmail(e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <input className={input} placeholder={tx.yourName} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        <input className={input} placeholder={tx.petNameShort} maxLength={50} value={pet} onChange={(e) => setPet(e.target.value)} />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={join}
          disabled={busy || !email}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {busy ? tx.joining : tx.joinWaitlist}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm text-gray-600">
          {tx.cancel}
        </button>
      </div>
    </div>
  );
}
