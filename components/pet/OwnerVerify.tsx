"use client";
import { rich, useT } from "@/components/OwnerLanguage";

import { useEffect, useState } from "react";

/*
 * "Verify it's you" step before showing client details. Emails a 6-digit
 * code to the site's owner email (we already know it, nothing to type),
 * then this browser stays verified for 30 days.
 */
export default function OwnerVerify({
  siteId,
  onVerified,
  title = "Client details are private",
  reason = "To keep your clients' information safe, confirm it's you.",
}: {
  siteId: string;
  onVerified: () => void;
  title?: string; // e.g. "Confirm it's you" for protected settings
  reason?: string;
}) {
  const t = useT();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [stage, setStage] = useState<"start" | "sending" | "code" | "verifying">("start");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const url = `/api/site/${encodeURIComponent(siteId)}/owner`;

  useEffect(() => {
    fetch(url, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.verified) onVerified();
        else setSentTo(j?.sentTo ?? null);
      })
      .catch(() => {});
  }, [url, onVerified]);

  async function post(body: unknown) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.error || "Something went wrong.");
    return json;
  }

  async function sendCode() {
    setError("");
    setStage("sending");
    try {
      const json = await post({ action: "send" });
      setSentTo(json.sentTo ?? sentTo);
      setStage("code");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send the code.");
      setStage("start");
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStage("verifying");
    try {
      await post({ action: "verify", code });
      onVerified();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify.");
      setStage("code");
    }
  }

  return (
    <div className="mx-auto mt-6 max-w-md rounded-2xl border bg-white p-6 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-2xl" aria-hidden="true">
        🔒
      </div>
      <h3 className="text-lg font-semibold text-gray-900">{t(title)}</h3>
      <p className="mt-2 text-sm text-gray-600">
        {t(reason)} {rich(t("We'll email a 6-digit code to **{email}**. This device then stays verified for 30 days.", { email: sentTo ?? t("your business email") }))}
      </p>

      {stage === "start" || stage === "sending" ? (
        <button
          type="button"
          onClick={sendCode}
          disabled={stage === "sending"}
          className="mt-5 w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {stage === "sending" ? t("Sending…") : t("Email me a code")}
        </button>
      ) : (
        <form onSubmit={verify} className="mt-5 space-y-3">
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            placeholder="123456"
            aria-label={t("6-digit code")}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-center text-2xl tracking-[0.5em] focus:border-teal-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={code.length !== 6 || stage === "verifying"}
            className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {stage === "verifying" ? t("Checking…") : t("Verify")}
          </button>
          <button type="button" onClick={sendCode} className="text-sm font-medium text-teal-700">
            {t("Send a new code")}
          </button>
        </form>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{t(error)}</p>}
      <p className="mt-4 text-xs text-gray-500">
        {t("Can't get the email? Check Spam, or contact support@simplebookme.com.")}
      </p>
    </div>
  );
}
