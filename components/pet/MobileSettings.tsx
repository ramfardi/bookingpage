"use client";

import { useEffect, useState } from "react";

import ZoneSettings from "./ZoneSettings";
import { rich, useT } from "@/components/OwnerLanguage";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import {
  DEFAULT_LEAVE_NOTICE_MINUTES,
  serviceMode,
  type ServiceMode,
  LEAVE_NOTICE_OPTIONS,
  feeSummary,
} from "@/app/lib/mobileService";

/*
 * Mobile services (setup + editor): does the groomer travel to clients
 * (never / only / both, with the services done at the salon), and for
 * mobile visits: where they drive from, the travel fee, and when to send
 * the "time to leave" email. Mobile bookings ask for the client's
 * address; salon ones don't (app/lib/mobileService.ts isMobileService).
 */

type Mobile = NonNullable<CustomerConfig["mobile"]>;
export type Where = "salon" | "mobile" | "both";

const input =
  "w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-teal-600 focus:outline-none";
const label = "mb-1 block text-xs font-medium text-gray-600";

const numOrUndefined = (v: string) => {
  if (v.trim() === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

export default function MobileSettings({
  mobile,
  onChange,
  siteId,
  editToken,
  locked = false,
  onUpgrade,
  services,
  askFresh = false,
  onWhere,
}: {
  /* Setup: told the answer (salon only / mobile only / both), for the starter texts. */
  onWhere?: (where: Where) => void;
  /* Setup: nothing chosen yet, the groomer answers the question. */
  askFresh?: boolean;
  /* Packages and the services in them (a package is mobile if any of them is). */
  packages?: { label: string; includes?: string[] }[];
  mobile?: Mobile | null;
  services: string[]; // the site's current service names
  onChange: (next: Mobile) => void;
  /* Editor only: lets the owner check the base address on the map. */
  siteId?: string | null;
  editToken?: string | null;
  /* Plan without mobile (Basic / trial ended): settings kept, clients don't see them. */
  locked?: boolean;
  onUpgrade?: () => void;
}) {
  const m: Mobile = mobile ?? { enabled: false, services: [] };
  const t = useT();
  const set = (patch: Partial<Mobile>) => onChange({ ...m, ...patch });

  // Salon only / mobile only / both (per service: mobile.serviceModes).
  const [where, setWhere] = useState<Where | null>(() =>
    askFresh ? null : !m.enabled ? "salon" : Object.values(m.serviceModes ?? {}).some((v) => v !== "mobile") ? "both" : "mobile"
  );
  // Setup: a saved draft restored after the page opened already has an answer.
  useEffect(() => {
    if (where === null && m.enabled) {
      const w = Object.values(m.serviceModes ?? {}).some((v) => v !== "mobile") ? "both" : "mobile";
      setWhere(w);
      onWhere?.(w);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.enabled]);

  function choose(next: Where) {
    setWhere(next);
    onWhere?.(next);
    if (next === "salon") set({ enabled: false });
    else if (next === "mobile") set({ enabled: true, serviceModes: {} });
    else set({ enabled: true });
  }
  const unit = m.unit === "mi" ? "mi" : "km";

  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState("");

  async function checkAddress() {
    if (!siteId || !editToken || !m.baseAddress?.trim()) return;
    setChecking(true);
    setCheckError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/geocode`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ query: m.baseAddress }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't check the address.");
      set({ baseLat: json.lat, baseLon: json.lon, baseLabel: json.label });
    } catch (error) {
      setCheckError(error instanceof Error ? error.message : "Couldn't check the address.");
    } finally {
      setChecking(false);
    }
  }

  const missingBase = m.enabled && !m.baseAddress?.trim();

  return (
    <div className="rounded-2xl border bg-white p-4 space-y-3">
      <div>
        <h3 className="font-semibold">{t("Mobile services")}</h3>
        <p className="mt-1 text-sm text-gray-500">
          {t("For services you do at the client's home. Clients enter their address (a postal code is enough) when booking and see the travel fee. Your calendar blocks the drive time, and we email you when it's time to leave.")}
        </p>
      </div>

      {locked && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          <span>{t("🔒 Mobile grooming is a Pro feature. Your settings are kept, but clients won't see them on your plan.")}</span>
          {onUpgrade && (
            <button type="button" onClick={onUpgrade} className="font-semibold underline">
              {t("Upgrade to Pro")}
            </button>
          )}
        </div>
      )}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-gray-800">{t("Do you ever groom at your clients' homes (mobile grooming)?")}</legend>
        {(
          [
            ["salon", "No, clients come to me", "At my salon or home studio. Bookings don't ask for an address, and clients get yours."],
            ["mobile", "Yes, I only travel to clients", "Every booking asks for the client's address and shows the travel fee."],
            ["both", "Both", "Some services at my salon, some at the client's home. You choose which below."],
          ] as [Where, string, string][]
        ).map(([value, title, hint]) => (
          <label
            key={value}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${where === value ? "border-teal-600 bg-teal-50" : "border-gray-200"}`}
          >
            <input type="radio" name="mobile-where" className="mt-1" checked={where === value} onChange={() => choose(value)} />
            <span>
              <span className="font-medium text-gray-900">{t(title)}</span>
              <span className="block text-xs text-gray-500">{t(hint)}</span>
            </span>
          </label>
        ))}
        {where === null && <p className="text-xs text-amber-700">{t("Choose one. You can change it any time in the editor.")}</p>}
      </fieldset>

      {where === "both" && (
        <div className="rounded-xl border border-gray-200 p-3">
          <p className="text-sm font-medium text-gray-800">{t("Where do you do each service?")}</p>
          <p className="text-xs text-gray-500">
            {t("Client's home: the client enters their address and sees the travel fee. Salon: no address asked, and the client's emails show your salon address (Contact details → Address). Both: the client chooses when booking.")}
          </p>
          {services.length ? (
            <ul className="mt-2 space-y-1.5">
              {services.map((name) => {
                const mode = serviceMode(m.enabled ? { mobile: m } : { mobile: { ...m, enabled: true } }, name);
                return (
                  <li key={name} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 flex-1">{name}</span>
                    <select
                      className="rounded-lg border border-gray-300 p-1.5 text-sm"
                      value={mode}
                      aria-label={`Where you do ${name}`}
                      onChange={(e) => {
                        const next = { ...(m.serviceModes ?? {}) };
                        for (const k of Object.keys(next)) if (k.trim().toLowerCase() === name.trim().toLowerCase()) delete next[k];
                        const v = e.target.value as ServiceMode;
                        if (v !== "mobile") next[name] = v; // mobile is the default
                        set({ serviceModes: next });
                      }}
                    >
                      <option value="mobile">{t("🚐 Client's home")}</option>
                      <option value="salon">{t("🏠 My salon")}</option>
                      <option value="both">{t("🚐/🏠 Both: client chooses")}</option>
                    </select>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-gray-500">{t("Add your services first, then choose here.")}</p>
          )}
          <p className="mt-2 text-xs text-gray-500">{t("Several services booked together: only the places all of them allow.")}</p>
        </div>
      )}

      {m.enabled && (
        <div className="space-y-4">
          <p className="rounded-lg border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">
            {rich(t(where === "both" ? "📍 **Every home-visit booking asks for the client's address** (a postal code or neighbourhood is enough) and shows the travel fee. No such booking goes through without it, so your route, drive times and route optimization always work." : "📍 **Every booking asks for the client's address** (a postal code or neighbourhood is enough) and shows the travel fee. No such booking goes through without it, so your route, drive times and route optimization always work."))}
          </p>

          <div>
            <span className={label}>{t("Where you drive from")}</span>
            <div className="flex gap-2">
              <input
                className={input}
                placeholder={t("Street address or postal code, city")}
                maxLength={200}
                value={m.baseAddress ?? ""}
                onChange={(e) =>
                  set({ baseAddress: e.target.value, baseLat: undefined, baseLon: undefined, baseLabel: undefined })
                }
              />
              {siteId && editToken && (
                <button
                  type="button"
                  onClick={checkAddress}
                  disabled={checking || !m.baseAddress?.trim()}
                  className="shrink-0 rounded-lg border border-gray-300 px-3 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                >
                  {checking ? t("Checking…") : t("Check")}
                </button>
              )}
            </div>
            {m.baseLabel && <p className="mt-1 text-xs text-teal-700">{t("Found:")} {m.baseLabel}</p>}
            {checkError && <p className="mt-1 text-xs text-red-600">{checkError}</p>}
            <p className="mt-1 text-xs text-gray-500">
              {t("Private: clients never see it, only their distance and fee.")}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <span className={label}>{t("Distance in")}</span>
              <select className={input} value={unit} onChange={(e) => set({ unit: e.target.value as "km" | "mi" })}>
                <option value="km">km</option>
                <option value="mi">{t("miles")}</option>
              </select>
            </div>
            <div>
              <span className={label}>{t("Free within")} ({unit})</span>
              <input
                className={input}
                type="number"
                min={0}
                step="any"
                placeholder="10"
                value={m.freeDistance ?? ""}
                onChange={(e) => set({ freeDistance: numOrUndefined(e.target.value) })}
              />
            </div>
            <div>
              <span className={label}>{t("Then per")} {unit}</span>
              <div className="flex items-center gap-1">
                <input
                  className="w-10 shrink-0 rounded-lg border border-gray-300 p-2 text-center text-sm focus:border-teal-600 focus:outline-none"
                  maxLength={4}
                  aria-label="Currency symbol"
                  value={m.currency ?? "$"}
                  onChange={(e) => set({ currency: e.target.value })}
                />
                <input
                  className={`${input} min-w-0`}
                  type="number"
                  min={0}
                  step="any"
                  placeholder="1.50"
                  value={m.feePerUnit ?? ""}
                  onChange={(e) => set({ feePerUnit: numOrUndefined(e.target.value) })}
                />
              </div>
            </div>
            <div>
              <span className={label}>{t("Max distance")} ({unit})</span>
              <input
                className={input}
                type="number"
                min={0}
                step="any"
                placeholder={t("No limit")}
                value={m.maxDistance ?? ""}
                onChange={(e) => set({ maxDistance: numOrUndefined(e.target.value) })}
              />
            </div>
          </div>

          <div>
            <span className={label}>{t("“Time to leave” email")}</span>
            <select
              className={input}
              value={m.leaveNoticeMinutes ?? DEFAULT_LEAVE_NOTICE_MINUTES}
              onChange={(e) => set({ leaveNoticeMinutes: Number(e.target.value) })}
            >
              <option value={0}>{t("When it's time to leave")}</option>
              {LEAVE_NOTICE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {t("{n} min before I need to leave", { n })}
                </option>
              ))}
            </select>
          </div>

          <ZoneSettings mobile={m} onChange={set} siteId={siteId} editToken={editToken} />

          <label className="flex items-start gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              className="mt-1"
              checked={m.showOnHomepage !== false}
              onChange={(e) => set({ showOnHomepage: e.target.checked })}
            />
            <span>
              {t("Show \"Where we groom\" on my homepage")}
              <span className="block text-xs text-gray-500">
                {t("Your areas and days, plus a box where visitors check if you come to them and their travel fee. Your home base is never shown.")}
              </span>
            </span>
          </label>

          {missingBase ? (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              {t("Add where you drive from to work out distances and travel fees. Until then, clients still enter their address, and you agree any travel fee with them.")}
            </p>
          ) : (
            <p className="rounded-lg bg-teal-50 p-3 text-sm text-teal-900">
              {t("Clients will see:")} <strong>{feeSummary({ mobile: m })}</strong> {t("Distances and drive times are estimates (no live traffic).")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
