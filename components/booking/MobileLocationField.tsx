"use client";

import { useEffect, useRef, useState } from "react";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import ServiceAreaMap, { hasServiceArea } from "./ServiceAreaMap";
import {
  allServicesMobile,
  daysText,
  feeSummary,
  formatMoney,
  isMobileService,
  mobileEnabled,
  type ZoneMatch,
} from "@/app/lib/mobileService";

/* What the booking form learns from the client's address. */
export type ClientLocation = { zone: ZoneMatch | null; point: { lat: number; lon: number } | null };

/* Top of the booking form: tells clients the business comes to them. */
export function MobileBanner({ customer }: { customer: CustomerConfig }) {
  if (!mobileEnabled(customer)) return null;
  const all = allServicesMobile(customer);
  return (
    <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">
      <p className="font-semibold">🚐 We come to you</p>
      <p className="mt-1">
        {all
          ? "Pick a service, then enter your address to see your travel fee."
          : "Services marked “we come to you” are done at your place. Pick one, then enter your address to see your travel fee."}{" "}
        {feeSummary(customer)}
      </p>
      {/* Optional: approximate area + zone days on a map (mobile.showArea). */}
      {hasServiceArea(customer) && <ServiceAreaMap customer={customer} />}
    </div>
  );
}

/* Service name in the dropdown, flagged when only some services are mobile. */
export function serviceOptionLabel(customer: CustomerConfig, service: string): string {
  if (!mobileEnabled(customer) || allServicesMobile(customer)) return service;
  return isMobileService(customer, service) ? `${service} · we come to you` : service;
}

/*
 * Booking form, mobile services: "Where should we come?" (submitted as
 * client_location). When the client leaves the field we show the
 * estimated distance, drive time and travel fee. The booking API
 * recalculates everything on submit.
 */

type Estimate =
  | {
      status: "ok";
      placeLabel: string;
      distance: number;
      unit: string;
      driveMinutes: number;
      fee: number;
      currency: string;
      outOfRange: boolean;
      maxDistance: number | null;
      zone?: ZoneMatch | null;
      point?: { lat: number; lon: number };
    }
  | { status: "not_found" }
  | { status: "unknown" }
  | { status: "error"; message: string };

export default function MobileLocationField({
  siteId,
  customer,
  onDriveMinutes,
  onLocation,
}: {
  siteId: string | null;
  customer: CustomerConfig;
  /* The client's estimated drive time, so open times leave room for it. */
  onDriveMinutes: (minutes: number) => void;
  /* Zone days + approximate point, for the time picker. */
  onLocation?: (loc: ClientLocation | null) => void;
}) {
  const [value, setValue] = useState("");
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [loading, setLoading] = useState(false);
  const lastLookup = useRef("");

  // Reset drive time if the field goes away.
  useEffect(() => () => onDriveMinutes(0), [onDriveMinutes]);

  const latest = useRef(0);

  async function lookUp() {
    const location = value.replace(/\s+/g, " ").trim();
    if (!siteId || location.length < 3 || location === lastLookup.current) return;
    lastLookup.current = location;
    const id = ++latest.current;
    setLoading(true);
    try {
      const res = await fetch("/api/booking/travel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, location }),
      });
      const json = await res.json().catch(() => null);
      if (id !== latest.current) return; // a newer lookup is running
      if (!res.ok) throw new Error(json?.error || "Couldn't check this location.");
      setEstimate(json as Estimate);
      onDriveMinutes(json?.status === "ok" && !json.outOfRange ? Number(json.driveMinutes) || 0 : 0);
      onLocation?.(
        json?.status === "ok" && !json.outOfRange
          ? { zone: json.zone ?? null, point: json.point ?? null }
          : null
      );
    } catch (error) {
      if (id !== latest.current) return;
      lastLookup.current = "";
      setEstimate({ status: "error", message: error instanceof Error ? error.message : "Couldn't check this location." });
      onDriveMinutes(0);
      onLocation?.(null);
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }

  // Show the cost shortly after the client stops typing (not per keystroke),
  // and as soon as the site is known if they typed before the page finished loading.
  useEffect(() => {
    if (value.trim().length < 3 || !siteId) return;
    const timer = setTimeout(lookUp, 1200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, siteId]);

  return (
    <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3">
      <label htmlFor="client_location" className="block text-sm font-semibold text-teal-900">
        Where should we come?
      </label>
      <p className="mt-0.5 text-xs text-teal-800">
        We come to you, so we need to know where. Your full address is best; a postal code or
        neighbourhood is enough for now. Required to book.
      </p>
      <input
        id="client_location"
        type="text"
        name="client_location"
        required
        maxLength={200}
        autoComplete="street-address"
        placeholder="e.g. 123 Main St, Vancouver or V6B 1A1"
        className="mt-2 w-full rounded-xl border bg-white p-3"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          if (estimate) setEstimate(null);
        }}
        onBlur={lookUp}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            lookUp();
          }
        }}
      />

      <div className="mt-2 text-sm" aria-live="polite">
        {loading && <p className="text-gray-600">Checking distance…</p>}
        {!loading && estimate?.status === "ok" && !estimate.outOfRange && (
          <p className="text-teal-900">
            About <strong>{estimate.distance} {estimate.unit}</strong> away ·{" "}
            {estimate.fee > 0 ? (
              <>
                Travel fee <strong>{formatMoney(estimate.fee, estimate.currency)}</strong> (estimate)
              </>
            ) : (
              <strong>No travel fee</strong>
            )}
          </p>
        )}
        {!loading && estimate?.status === "ok" && !estimate.outOfRange && estimate.zone && (
          <p className="mt-1 font-medium text-teal-900">
            📍 We&apos;re in {estimate.zone.names.join(" & ")} on {daysText(estimate.zone.days)}.
          </p>
        )}
        {!loading && estimate?.status === "ok" && estimate.outOfRange && (
          <p className="text-red-700">
            Sorry, that&apos;s about {estimate.distance} {estimate.unit} away, outside the service area
            {estimate.maxDistance ? ` (up to ${estimate.maxDistance} ${estimate.unit})` : ""}.
          </p>
        )}
        {!loading && estimate?.status === "not_found" && (
          <p className="text-amber-800">
            We couldn&apos;t find that. Try adding your city, or use your postal code.
          </p>
        )}
        {!loading && estimate?.status === "unknown" && (
          <p className="text-gray-600">We couldn't work out the distance for this address. The business will confirm any travel fee with you.</p>
        )}
        {!loading && estimate?.status === "error" && <p className="text-amber-800">{estimate.message}</p>}
      </div>
      <p className="mt-1 text-[11px] text-gray-500">
        Location search © OpenStreetMap contributors
      </p>
    </div>
  );
}
