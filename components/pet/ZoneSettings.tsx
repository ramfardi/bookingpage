"use client";

import { useState } from "react";

import type { CustomerConfig, MobileZone, ScheduleDay } from "@/app/lib/customerConfig";
import { DEFAULT_ZONE_RADIUS } from "@/app/lib/mobileService";
import { useT } from "@/components/OwnerLanguage";

/*
 * Mobile settings, part 2:
 *  - Zone days: "Burnaby on Tue & Thu". Clients in a zone can only book
 *    those days, so each day stays in one area (less driving).
 *  - "Show my area on the booking page": an approximate map, optional.
 */

type Mobile = NonNullable<CustomerConfig["mobile"]>;

const DAYS: ScheduleDay[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const input =
  "w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-teal-600 focus:outline-none";
const label = "mb-1 block text-xs font-medium text-gray-600";

export default function ZoneSettings({
  mobile,
  onChange,
  siteId,
  editToken,
}: {
  mobile: Mobile;
  onChange: (patch: Partial<Mobile>) => void;
  siteId?: string | null;
  editToken?: string | null;
}) {
  const t = useT();
  const zones = mobile.zones ?? [];
  const unit = mobile.unit === "mi" ? "mi" : "km";
  const canCheck = Boolean(siteId && editToken);
  const [checking, setChecking] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [places, setPlaces] = useState<Record<string, string>>({});

  const setZone = (id: string, patch: Partial<MobileZone>) =>
    onChange({ zones: zones.map((z) => (z.id === id ? { ...z, ...patch } : z)) });

  function addZone() {
    onChange({
      zones: [...zones, { id: crypto.randomUUID(), name: "", days: [], radius: DEFAULT_ZONE_RADIUS }],
    });
  }

  async function locate(zone: MobileZone) {
    const query = (places[zone.id] ?? zone.name).trim();
    if (!canCheck || !query) return;
    setChecking(zone.id);
    setErrors((e) => ({ ...e, [zone.id]: "" }));
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId!)}/geocode`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken! },
        body: JSON.stringify({ query }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't find that place.");
      setZone(zone.id, { lat: json.lat, lon: json.lon, label: json.label });
    } catch (error) {
      setErrors((e) => ({ ...e, [zone.id]: error instanceof Error ? error.message : "Couldn't find that place." }));
    } finally {
      setChecking(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* -------- zone days -------- */}
      <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3">
        <p className="text-sm font-semibold text-gray-900">{t("Zone days (optional)")}</p>
        <p className="mt-0.5 text-xs text-gray-600">
          {t("Keep each day in one area: e.g. Burnaby on Tuesdays and Thursdays. Clients inside a zone can only book that zone's days; clients outside every zone can book any day you work.")}
        </p>

        {!canCheck && zones.length === 0 && (
          <p className="mt-2 text-xs text-gray-500">{t("You can add zones in your editor after creating your website.")}</p>
        )}

        <div className="mt-3 space-y-3">
          {zones.map((z) => (
            <div key={z.id} className="rounded-lg border bg-white p-3">
              <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                <div>
                  <span className={label}>Area name (clients see it)</span>
                  <input
                    className={input}
                    placeholder="Burnaby"
                    maxLength={40}
                    value={z.name}
                    onChange={(e) => setZone(z.id, { name: e.target.value })}
                  />
                </div>
                <div>
                  <span className={label}>Radius ({unit})</span>
                  <input
                    className={`${input} w-24`}
                    type="number"
                    min={1}
                    step="any"
                    value={z.radius ?? DEFAULT_ZONE_RADIUS}
                    onChange={(e) => setZone(z.id, { radius: Number(e.target.value) || DEFAULT_ZONE_RADIUS })}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ zones: zones.filter((x) => x.id !== z.id) })}
                  className="self-end shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-300 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Remove
                </button>
              </div>

              <div className="mt-2">
                <span className={label}>Centre of the area</span>
                <div className="flex gap-2">
                  <input
                    className={input}
                    placeholder="Neighbourhood, postal code or street (defaults to the name)"
                    value={places[z.id] ?? z.label ?? ""}
                    onChange={(e) => setPlaces((p) => ({ ...p, [z.id]: e.target.value }))}
                  />
                  {canCheck && (
                    <button
                      type="button"
                      onClick={() => locate(z)}
                      disabled={checking === z.id || !(places[z.id] ?? z.name).trim()}
                      className="shrink-0 rounded-lg border border-gray-300 px-3 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                    >
                      {checking === z.id ? "Finding…" : z.lat !== undefined ? "Update" : "Find"}
                    </button>
                  )}
                </div>
                {z.lat !== undefined && z.label && <p className="mt-1 text-xs text-teal-700">Centre: {z.label}</p>}
                {z.lat === undefined && canCheck && (
                  <p className="mt-1 text-xs text-amber-700">Click Find so we know where this area is.</p>
                )}
                {errors[z.id] && <p className="mt-1 text-xs text-red-600">{errors[z.id]}</p>}
              </div>

              <div className="mt-2">
                <span className={label}>Days you work there</span>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((d) => {
                    const on = z.days.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          setZone(z.id, { days: on ? z.days.filter((x) => x !== d) : DAYS.filter((x) => x === d || z.days.includes(x)) })
                        }
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          on ? "bg-teal-700 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>

        {canCheck && (
          <button
            type="button"
            onClick={addZone}
            className="mt-3 rounded-lg border border-teal-600 px-3 py-1.5 text-sm font-semibold text-teal-800 hover:bg-teal-50"
          >
            + Add a zone
          </button>
        )}
      </div>

      {/* -------- show area on booking page -------- */}
      <div className="rounded-xl border p-3">
        <label className="flex items-center gap-3 text-sm font-medium text-gray-900">
          <input
            type="checkbox"
            checked={Boolean(mobile.showArea)}
            onChange={(e) => onChange({ showArea: e.target.checked })}
          />
          {t("Show my service area on the booking page")}
        </label>
        <p className="mt-1 text-xs text-gray-600">
          {t("Clients see a small map of roughly where you work (your exact address is never shown) and your zone days, so they know straight away if you come to them.")}
        </p>
        {mobile.showArea && (
          <input
            className={`${input} mt-2`}
            placeholder={t("Optional line above the map, e.g. Based in Burnaby, serving Metro Vancouver")}
            maxLength={90}
            value={mobile.areaLabel ?? ""}
            onChange={(e) => onChange({ areaLabel: e.target.value })}
          />
        )}
      </div>
    </div>
  );
}
