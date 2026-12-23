"use client";

import { useState } from "react";

/*
 * "Activate Pro Plus": asks SimpleBookMe to switch Pro Plus on for this
 * site (emailed to the admin, activated by hand). Used at the end of setup
 * and in Billing.
 */
export default function ProPlusRequestButton({
  siteId,
  editToken,
  className = "",
}: {
  siteId: string;
  editToken: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function send() {
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/billing/proplus-request", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ siteId }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't send your request.");
      setState("sent");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send your request.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <p className={`rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 ${className}`}>
        ✓ Request sent. We&apos;ll switch on Pro Plus for you, usually within one business day, and email you when it&apos;s ready.
      </p>
    );
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={send}
        disabled={state === "sending"}
        className="block w-full rounded-xl bg-indigo-600 px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
      >
        {state === "sending" ? "Sending…" : "Activate Pro Plus"}
      </button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
