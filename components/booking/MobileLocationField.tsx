"use client";

import { useEffect, useRef, useState } from "react";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { clientLanguage, pick } from "@/app/lib/i18n";
import { booking, daysListText } from "@/app/lib/i18n/text/booking";

import ServiceAreaMap, { hasServiceArea } from "./ServiceAreaMap";
import LocationMapPicker from "./LocationMapPicker";
import {
  allServicesMobile,
  daysText,
  feeSummary,
  formatMoney,
  isMobileService,
  mobileEnabled,
  pinnedPoint,
  visitOptions,
  type ZoneMatch,
} from "@/app/lib/mobileService";

/* What the booking form learns from the client's address. */
export type ClientLocation = { zone: ZoneMatch | null; point: { lat: number; lon: number } | null };

/*
 * Top of the booking form: tells clients the business comes to them.
 * Only when the chosen service(s) can be done at the client's place
 * (home only, or home or salon). Salon-only services: nothing.
 */
export function MobileBanner({ customer, service }: { customer: CustomerConfig; service?: string | null }) {
  if (!mobileEnabled(customer)) return null;
  if (service?.trim() && !visitOptions(customer, service).mobile) return null;
  const all = allServicesMobile(customer);
  const tx = pick(booking, customer);
  return (
    <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">
      <p className="font-semibold">{tx.weComeToYou}</p>
      <p className="mt-1">
        {all
          ? tx.allMobile
          : tx.someMobile}{" "}
        {feeSummary(customer, clientLanguage(customer) === "en" ? undefined : tx)}
      </p>
      {/* Optional: approximate area + zone days on a map (mobile.showArea). */}
      {hasServiceArea(customer) && <ServiceAreaMap customer={customer} />}
    </div>
  );
}

/* Service name in the dropdown, flagged when only some services are mobile. */
export function serviceOptionLabel(customer: CustomerConfig, service: string): string {
  if (!mobileEnabled(customer) || allServicesMobile(customer)) return service;
  return isMobileService(customer, service) ? pick(booking, customer).serviceMobile(service) : service;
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
  const tx = pick(booking, customer);
  const lang = clientLanguage(customer);
  const [value, setValue] = useState("");
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [loading, setLoading] = useState(false);
  const lastLookup = useRef("");
  const [mapOpen, setMapOpen] = useState(false);

  // Reset drive time if the field goes away.
  useEffect(() => () => onDriveMinutes(0), [onDriveMinutes]);

  const latest = useRef(0);

  async function lookUp(raw: string = value) {
    const location = raw.replace(/\s+/g, " ").trim();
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
      if (!res.ok) throw new Error((lang === "en" && json?.error) || tx.checkFailed);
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
      setEstimate({ status: "error", message: error instanceof Error ? error.message : tx.checkFailed });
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
        {tx.whereCome}
      </label>
      <p className="mt-0.5 text-xs text-teal-800">
        {tx.whereComeHint}
      </p>
      <input
        id="client_location"
        type="text"
        name="client_location"
        required
        maxLength={200}
        autoComplete="street-address"
        placeholder={tx.addressPlaceholder}
        className="mt-2 w-full rounded-xl border bg-white p-3"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          if (estimate) setEstimate(null);
        }}
        onBlur={() => lookUp()}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            lookUp();
          }
        }}
      />
      {/* Or point to it: map with "Use my current location". */}
      <button
        type="button"
        onClick={() => setMapOpen(true)}
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-white px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" />
          <circle cx="12" cy="9" r="2.5" />
        </svg>
        {tx.mapPick}
      </button>
      {pinnedPoint(value) && <p className="mt-1 text-xs text-teal-800">{tx.mapTip}</p>}
      {mapOpen && (
        <LocationMapPicker
          customer={customer}
          current={value}
          onClose={() => setMapOpen(false)}
          onPick={(text) => {
            setMapOpen(false);
            setValue(text);
            setEstimate(null);
            lookUp(text);
          }}
        />
      )}

      <div className="mt-2 text-sm" aria-live="polite">
        {loading && <p className="text-gray-600">{tx.checkingDistance}</p>}
        {!loading && estimate?.status === "ok" && !estimate.outOfRange && (
          <p className="text-teal-900">
            {tx.about} <strong>{estimate.distance} {estimate.unit}</strong> {tx.away} ·{" "}
            {estimate.fee > 0 ? (
              <>
                {tx.travelFee} <strong>{formatMoney(estimate.fee, estimate.currency)}</strong> {tx.estimate}
              </>
            ) : (
              <strong>{tx.noTravelFee}</strong>
            )}
          </p>
        )}
        {!loading && estimate?.status === "ok" && !estimate.outOfRange && estimate.zone && (
          <p className="mt-1 font-medium text-teal-900">
            {lang === "en"
              ? `📍 We're in ${estimate.zone.names.join(" & ")} on ${daysText(estimate.zone.days)}.`
              : tx.weAreIn(estimate.zone.names.join(" & "), daysListText(estimate.zone.days, lang))}
          </p>
        )}
        {!loading && estimate?.status === "ok" && estimate.outOfRange && (
          <p className="text-red-700">
            {tx.outOfRange(`${estimate.distance} ${estimate.unit}`, estimate.maxDistance ? `${estimate.maxDistance} ${estimate.unit}` : "")}
          </p>
        )}
        {!loading && estimate?.status === "not_found" && (
          <p className="text-amber-800">
            {tx.notFound}
          </p>
        )}
        {!loading && estimate?.status === "unknown" && (
          <p className="text-gray-600">{tx.unknownDistance}</p>
        )}
        {!loading && estimate?.status === "error" && <p className="text-amber-800">{estimate.message}</p>}
      </div>
      <p className="mt-1 text-[11px] text-gray-500">
        {tx.osm}
      </p>
    </div>
  );
}
