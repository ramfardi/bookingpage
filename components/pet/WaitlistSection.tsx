"use client";
import { useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerLocale, type OwnerLanguage } from "@/app/lib/i18n/owner";

import { useCallback, useEffect, useState } from "react";

/*
 * Upcoming tab: who's on the waitlist (GET/DELETE /api/site/{siteId}/waitlist).
 * People are emailed automatically when an appointment on one of their
 * days is cancelled.
 */

type Entry = {
  id: string;
  client_email: string;
  client_name: string | null;
  pet_name: string | null;
  service: string | null;
  date_from: string;
  date_to: string;
  notified_count: number;
};

let LANG: OwnerLanguage = "en"; // the groomer's language (set by WaitlistSection)
const short = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString(ownerLocale(LANG), { month: "short", day: "numeric", timeZone: "UTC" });

export default function WaitlistSection({ siteId, editToken }: { siteId: string; editToken: string }) {
  const t = useT();
  LANG = useOwnerLanguage();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/waitlist`, {
        headers: { "x-edit-token": editToken },
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't load the waitlist.");
      setEntries(json as Entry[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load the waitlist.");
    }
  }, [siteId, editToken]);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(id: string) {
    await fetch(`/api/site/${encodeURIComponent(siteId)}/waitlist?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "x-edit-token": editToken },
    }).catch(() => {});
    load();
  }

  return (
    <section className="mt-8">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
        {t("Waitlist")}{entries ? ` (${entries.length})` : ""}
      </h3>
      <p className="mb-3 text-xs text-gray-500">
        {t("When you cancel an appointment, the first people waiting for that day get an email with a link to book it.")}
      </p>
      {error && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{t(error)}</p>}
      {entries && entries.length === 0 && (
        <p className="rounded-xl border bg-white p-4 text-sm text-gray-500">
          {t("Nobody is waiting. Clients see “Join the waitlist” on your booking page.")}
        </p>
      )}
      <ul className="space-y-2">
        {entries?.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-3 text-sm">
            <div>
              <p className="font-semibold text-gray-900">
                {e.client_name || e.client_email}
                {e.pet_name && <span className="font-normal text-gray-500"> · {e.pet_name}</span>}
              </p>
              <p className="text-gray-600">
                {e.service || t("Any service")} · {short(e.date_from)}–{short(e.date_to)}
                {e.notified_count > 0 && <span className="text-emerald-700"> · {t("emailed")} {e.notified_count}×</span>}
              </p>
            </div>
            <div className="flex gap-3">
              <a className="font-semibold text-teal-700 hover:underline" href={`mailto:${e.client_email}`}>
                {t("Email")}
              </a>
              <button type="button" className="text-gray-500 hover:text-red-600" onClick={() => remove(e.id)}>
                {t("Remove")}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
