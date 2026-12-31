"use client";
import { useT } from "@/components/OwnerLanguage";

import { useState } from "react";

/*
 * "Cancel appointment" for the groomer (Upcoming, Route, Clients).
 * Asks first, with "Email the client" (on by default) and an optional
 * message. When the client asked to cancel, shows their request and an
 * "Approve cancellation" button instead.
 * API: POST /api/site/{siteId}/appointments { action: "cancel" }.
 */

export default function CancelAppointment({
  siteId,
  editToken,
  eventUID,
  what,
  cancelRequest = null,
  onCancelled,
}: {
  siteId: string;
  editToken: string;
  eventUID: string;
  what: string; // "Full Groom for Bella, Tue 10:00 AM"
  cancelRequest?: { note: string | null } | null;
  onCancelled: () => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [notify, setNotify] = useState(true);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function cancel() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ action: "cancel", eventUID, notify, message, byClient: Boolean(cancelRequest) }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't cancel it. Please try again.");
      onCancelled();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't cancel it. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-3">
      {cancelRequest && !open && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-semibold">{t("The client asked to cancel")}</p>
          {cancelRequest.note && <p className="mt-0.5">“{cancelRequest.note}”</p>}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700"
          >
            {t("Approve cancellation")}
          </button>
        </div>
      )}

      {!cancelRequest && !open && (
        <button type="button" onClick={() => setOpen(true)} className="text-sm font-semibold text-red-600 hover:underline">
          {t("Cancel appointment")}
        </button>
      )}

      {open && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm">
          <p className="font-semibold text-gray-900">{t("Cancel {what}?", { what })}</p>
          <p className="mt-0.5 text-gray-600">
            {t("The time opens up on your booking page and the client's reminders stop. This can't be undone.")}
          </p>
          <label className="mt-2 flex items-center gap-2 text-gray-800">
            <input type="checkbox" className="h-4 w-4" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
            {t("Email the client that it's cancelled")}
          </label>
          {notify && (
            <textarea
              className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              rows={2}
              maxLength={1000}
              placeholder={t("Optional message, e.g. Sorry, the van is in the shop that day.")}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          )}
          {error && <p className="mt-2 text-red-700">{t(error)}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={cancel}
              className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {busy ? t("Cancelling…") : t("Cancel appointment")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setOpen(false)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-50"
            >
              {t("Keep it")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
