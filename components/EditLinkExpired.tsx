"use client";

import { useState } from "react";

/*
 * Shown when the editor is opened without a valid edit token: an old
 * edit link (from before edit tokens), a mistyped link, or a stranger
 * who only knows the public site ID. The new link is only ever emailed
 * to the site's own booking email, so this reveals nothing.
 */
export default function EditLinkExpired({ siteId }: { siteId: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function requestLink() {
    setState("sending");
    try {
      const res = await fetch("/api/site/send-edit-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-6 py-16">
      <div className="w-full max-w-md rounded-3xl border bg-white p-8 text-center shadow-xl">
        <h1 className="text-2xl font-bold text-gray-900">This edit link has changed</h1>
        <p className="mt-3 text-gray-600">
          To keep websites safe, edit links now include a private code. We can
          email a new edit link to the booking email address saved for this
          website.
        </p>

        {state === "sent" ? (
          <p className="mt-6 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
            Done. If this website exists, a new edit link is on its way to the
            website&apos;s booking email. It can take a few minutes; check Spam too.
          </p>
        ) : (
          <button
            type="button"
            onClick={requestLink}
            disabled={state === "sending"}
            className="mt-6 w-full rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {state === "sending" ? "Sending…" : "Email me my edit link"}
          </button>
        )}

        {state === "error" && (
          <p className="mt-4 text-sm text-red-600">
            Something went wrong. Please try again, or write to support@simplebookme.com.
          </p>
        )}

        <p className="mt-6 text-xs text-gray-500">
          No longer have access to that email? Contact support@simplebookme.com.
        </p>
      </div>
    </main>
  );
}
