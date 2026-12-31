"use client";
import { rich, useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerLocale } from "@/app/lib/i18n/owner";

import { useCallback, useEffect, useState } from "react";

import OwnerVerify from "@/components/pet/OwnerVerify";

/*
 * Editor → Account & data (every kind of site):
 * - Pet grooming: download all data as CSV files (/api/site/{id}/export).
 * - Delete the account: 7 days to change your mind, then everything is
 *   removed (app/lib/accountDeletion.ts). Needs the emailed code.
 */
export default function AccountSettings({
  siteId,
  editToken,
  businessName,
  canExport,
}: {
  siteId: string;
  editToken: string;
  businessName: string;
  canExport: boolean; // pet grooming
}) {
  const t = useT();
  const lang = useOwnerLanguage();
  const [status, setStatus] = useState<{ pending: boolean; deleteAfter: string | null } | null>(null);
  const [verifyFor, setVerifyFor] = useState<"export" | "delete" | null>(null);
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState<"export" | "delete" | "cancel" | null>(null);
  const [error, setError] = useState("");
  const [askDelete, setAskDelete] = useState(false);
  const headers = { "x-edit-token": editToken };

  const load = useCallback(async () => {
    const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/account`, { headers: { "x-edit-token": editToken }, cache: "no-store" });
    if (res.ok) setStatus(await res.json());
  }, [siteId, editToken]);
  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  async function exportData() {
    setBusy("export");
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/export`, { headers, cache: "no-store" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.code === "OWNER_VERIFICATION_REQUIRED") return setVerifyFor("export");
        throw new Error(json?.error || "Couldn't prepare your data.");
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `simplebookme-data-${new Date().toISOString().slice(0, 10)}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't prepare your data.");
    } finally {
      setBusy(null);
    }
  }

  async function post(action: "delete" | "cancel") {
    setBusy(action);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/account`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ action, confirm }),
      });
      const json = await res.json().catch(() => null);
      if (json?.code === "OWNER_VERIFICATION_REQUIRED") return setVerifyFor("delete");
      if (!res.ok) throw new Error(json?.error || "Something went wrong.");
      setStatus(json);
      setAskDelete(false);
      setConfirm("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  const when = status?.deleteAfter
    ? new Date(status.deleteAfter).toLocaleDateString(ownerLocale(lang), { weekday: "long", month: "long", day: "numeric" })
    : "";

  return (
    <section className="space-y-6">
      {status?.pending && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-semibold">{t("Your account will be deleted on {date}.", { date: when })}</p>
          <p className="mt-1">{t("Your website stays online until then. After that, everything is deleted for good.")}</p>
          <button
            type="button"
            onClick={() => post("cancel")}
            disabled={busy !== null}
            className="mt-3 rounded-xl bg-red-700 px-4 py-2 font-semibold text-white disabled:opacity-60"
          >
            {busy === "cancel" ? t("Cancelling…") : t("Keep my account")}
          </button>
        </div>
      )}

      {verifyFor && (
        <div className="rounded-2xl border bg-white p-4">
          <p className="mb-3 text-sm text-gray-700">{t("For your security, please confirm it's you first.")}</p>
          <OwnerVerify
            siteId={siteId}
            onVerified={() => {
              const next = verifyFor;
              setVerifyFor(null);
              if (next === "export") exportData();
            }}
          />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{t(error)}</p>}

      {canExport && (
        <div className="rounded-2xl border bg-white p-4">
          <h3 className="font-medium">{t("📦 Download my data")}</h3>
          <p className="mt-1 text-sm text-gray-600">
            {t("One zip file with CSV files for your clients, pets, appointments, invoices, payments and waitlist, plus your website settings. Opens in Excel, Google Sheets or Numbers.")}
          </p>
          <button
            type="button"
            onClick={exportData}
            disabled={busy !== null}
            className="mt-3 rounded-xl border px-4 py-2 text-sm font-semibold disabled:opacity-60"
          >
            {busy === "export" ? t("Preparing…") : t("Download my data (.zip)")}
          </button>
        </div>
      )}

      {!status?.pending && (
        <div className="rounded-2xl border border-red-200 bg-white p-4">
          <h3 className="font-medium text-red-800">{t("Delete my account")}</h3>
          <p className="mt-1 text-sm text-gray-600">
            {t("Deletes your website and everything in it: bookings, clients, pets, photos, invoices and settings. Your paid plan is cancelled. You have 7 days to change your mind; then it can't be undone.")}
            {canExport && " " + t("Download your data first if you want to keep a copy.")}
          </p>
          {!askDelete ? (
            <button type="button" onClick={() => setAskDelete(true)} className="mt-3 rounded-xl border border-red-300 px-4 py-2 text-sm font-semibold text-red-700">
              {t("Delete my account…")}
            </button>
          ) : (
            <div className="mt-3 space-y-2">
              <label className="block text-sm text-gray-700">
                {rich(t("Type **{name}** to confirm", { name: businessName }))}
                <input
                  type="text"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="off"
                  className="mt-1 w-full rounded-xl border p-2.5"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => post("delete")}
                  disabled={busy !== null || confirm.trim().toLowerCase() !== businessName.trim().toLowerCase()}
                  className="rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {busy === "delete" ? t("Please wait…") : t("Delete in 7 days")}
                </button>
                <button type="button" onClick={() => setAskDelete(false)} className="rounded-xl border px-4 py-2 text-sm">
                  {t("Cancel")}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-gray-500">
        {t("See our")} <a href="/privacy" className="underline">{t("Privacy Policy")}</a> {t("for what we keep and why. Questions:")}{" "}
        <a href="mailto:support@simplebookme.com" className="underline">support@simplebookme.com</a>.
      </p>
    </section>
  );
}
