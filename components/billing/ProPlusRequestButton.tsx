"use client";

import { useState } from "react";

import { staffPriceText, staffReplyPriceText } from "@/app/lib/staff";

/*
 * "Activate Pro Plus": asks SimpleBookMe to switch Pro Plus on for this
 * site (saved + emailed to the admin, activated by hand on /admin/plans).
 * The groomer picks: just me, groomers at $5 (replies forwarded) or groomers
 * at $8 (groomers can reply). Canada only (checked by the API). Used at the
 * end of setup and in Subscription.
 */

type Team = "" | "forward" | "reply";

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
  const [team, setTeam] = useState<Team>("");
  const [error, setError] = useState("");

  async function send() {
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/billing/proplus-request", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ siteId, team: team || undefined }),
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

  const options: { value: Team; label: string }[] = [
    { value: "", label: "Just me" },
    { value: "forward", label: `With groomers, ${staffPriceText()}/month each: clients' replies are forwarded to the groomer's phone (they call or text back)` },
    { value: "reply", label: `With groomers, ${staffReplyPriceText()}/month each: groomers reply right from their phone` },
  ];

  return (
    <div className={className}>
      <fieldset className="mb-3 space-y-1.5 text-left text-sm">
        {options.map((o) => (
          <label key={o.value || "solo"} className="flex items-start gap-2">
            <input type="radio" name={`proplus-team-${siteId}`} className="mt-1" checked={team === o.value} onChange={() => setTeam(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </fieldset>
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
