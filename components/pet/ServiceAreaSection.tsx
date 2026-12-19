"use client";

import { useState } from "react";
import Link from "next/link";
import { useSiteBase } from "@/app/lib/useSiteBase";
import dynamic from "next/dynamic";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { activeZones, daysText, feeSummary, formatMoney, mobileEnabled, type ZoneMatch } from "@/app/lib/mobileService";
import { hasServiceArea } from "@/components/booking/ServiceAreaMap";
import SectionTitle from "@/components/pet/SectionTitle";

// Leaflet only runs in the browser.
const ServiceAreaMap = dynamic(() => import("@/components/booking/ServiceAreaMap"), { ssr: false });

/*
 * Pet grooming homepage, after the price list (Pro, mobile groomers;
 * on by default, the owner can switch it off: mobile.showOnHomepage).
 * Where the groomer works, which areas on which days, and a quick
 * "Do you come to me?" check with the estimated travel fee. Uses the
 * booking page's estimate (/api/booking/travel); never shows the base.
 */

type Estimate =
  | {
      status: "ok";
      distance: number;
      unit: string;
      fee: number;
      currency: string;
      outOfRange: boolean;
      maxDistance: number | null;
      zone?: ZoneMatch | null;
    }
  | { status: "not_found" }
  | { status: "unknown" }
  | { status: "error"; message: string };

export function showsServiceArea(customer?: CustomerConfig | null): boolean {
  return Boolean(customer && mobileEnabled(customer) && customer.mobile?.showOnHomepage !== false);
}

export default function ServiceAreaSection({ customer }: { customer: CustomerConfig }) {
  const [value, setValue] = useState("");
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [loading, setLoading] = useState(false);
  const base = useSiteBase();

  if (!showsServiceArea(customer)) return null;

  const m = customer.mobile!;
  // Areas with their days (named zones the owner set up).
  const zones = (m.zones ?? []).filter((z) => z.name?.trim() && z.days?.length);
  const showMap = hasServiceArea(customer) && (typeof m.areaLat === "number" || activeZones(customer).length > 0);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    const location = value.replace(/\s+/g, " ").trim();
    if (location.length < 3 || loading) return;
    setLoading(true);
    setEstimate(null);
    try {
      const res = await fetch("/api/booking/travel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId: customer.siteId, location }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't check this location.");
      setEstimate(json as Estimate);
    } catch (error) {
      setEstimate({ status: "error", message: error instanceof Error ? error.message : "Couldn't check this location." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="service-area" className="px-5 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-4xl">
        <SectionTitle>We Come to You</SectionTitle>
        {m.areaLabel?.trim() && (
          <p className="mx-auto mt-5 max-w-2xl text-center text-lg font-medium text-gray-800">{m.areaLabel.trim()}</p>
        )}
        {feeSummary(customer) && (
          <p className="mx-auto mt-1 max-w-2xl text-center text-gray-600">{feeSummary(customer)}</p>
        )}

        {zones.length > 0 && (
          <ul className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-2">
            {zones.map((z) => (
              <li key={z.id || z.name} className="flex items-center gap-3 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3">
                <span aria-hidden="true" className="text-xl">📍</span>
                <span>
                  <span className="block font-semibold text-teal-950">{z.name}</span>
                  <span className="text-sm text-teal-800">{daysText(z.days)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}

        {showMap && (
          <div className="mx-auto mt-6 max-w-3xl">
            <p className="mb-2 text-sm font-semibold text-teal-900">📍 Where we&apos;re based and the area we cover</p>
            <ServiceAreaMap customer={customer} mapOnly />
          </div>
        )}

        {/* Do you come to me? + travel fee */}
        <form onSubmit={check} className="mx-auto mt-8 max-w-2xl rounded-3xl border bg-white p-5 shadow-sm sm:p-6">
          <label htmlFor="area_check" className="block font-semibold text-gray-900">
            Do we come to you? Check your travel fee
          </label>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              id="area_check"
              type="text"
              maxLength={200}
              autoComplete="street-address"
              placeholder="Your address or postal code"
              className="min-w-0 flex-1 rounded-xl border bg-white p-3"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (estimate) setEstimate(null);
              }}
            />
            <button
              type="submit"
              disabled={loading || value.trim().length < 3}
              className="rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
            >
              {loading ? "Checking…" : "Check"}
            </button>
          </div>

          <div className="mt-3 text-sm" aria-live="polite">
            {estimate?.status === "ok" && !estimate.outOfRange && (
              <div className="rounded-xl bg-teal-50 p-3 text-teal-950">
                <p>
                  ✅ Yes, we come to you! About <strong>{estimate.distance} {estimate.unit}</strong> away ·{" "}
                  {estimate.fee > 0 ? (
                    <>
                      travel fee <strong>{formatMoney(estimate.fee, estimate.currency)}</strong> (estimate)
                    </>
                  ) : (
                    <strong>no travel fee</strong>
                  )}
                </p>
                {estimate.zone && (
                  <p className="mt-1 font-medium">
                    📍 We&apos;re in {estimate.zone.names.join(" & ")} on {daysText(estimate.zone.days)}.
                  </p>
                )}
                <Link href={`${base}/pricing`} className="mt-2 inline-block font-semibold text-teal-800 hover:underline">
                  Choose your services →
                </Link>
              </div>
            )}
            {estimate?.status === "ok" && estimate.outOfRange && (
              <p className="rounded-xl bg-red-50 p-3 text-red-800">
                Sorry, that&apos;s about {estimate.distance} {estimate.unit} away, outside our service area
                {estimate.maxDistance ? ` (up to ${estimate.maxDistance} ${estimate.unit})` : ""}.
              </p>
            )}
            {estimate?.status === "not_found" && (
              <p className="text-amber-800">We couldn&apos;t find that. Try adding your city, or use your postal code.</p>
            )}
            {estimate?.status === "unknown" && (
              <p className="text-gray-600">We couldn&apos;t work out the distance. Contact us and we&apos;ll confirm.</p>
            )}
            {estimate?.status === "error" && <p className="text-amber-800">{estimate.message}</p>}
          </div>
          <p className="mt-2 text-[11px] text-gray-500">Location search © OpenStreetMap contributors</p>
        </form>
      </div>
    </section>
  );
}
