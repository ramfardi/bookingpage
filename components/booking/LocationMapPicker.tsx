"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useRef, useState } from "react";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { clientLanguage, langDir, pick } from "@/app/lib/i18n";
import { booking } from "@/app/lib/i18n/text/booking";
import { activeZones, pinnedPoint, pinnedText } from "@/app/lib/mobileService";

/*
 * Booking form, mobile services: "Choose on map". A pin stays in the
 * middle and the client moves the map under it (or taps "Use my current
 * location"), like ride-hailing apps; works well with a thumb. Confirming
 * turns the point into "Al Wasl Rd, Dubai (25.20481, 55.27082)" for the
 * location field (app/lib/mobileService.ts pinnedText). OpenStreetMap
 * tiles via Leaflet.
 */

type Point = { lat: number; lon: number };

/* Where the map opens: the last pin, else around the business. */
function startView(customer: CustomerConfig, current: string): { at: Point; zoom: number } | null {
  const pin = pinnedPoint(current);
  if (pin) return { at: pin, zoom: 17 };
  const m = customer.mobile;
  if (typeof m?.areaLat === "number" && typeof m?.areaLon === "number") return { at: { lat: m.areaLat, lon: m.areaLon }, zoom: 12 };
  if (typeof m?.mapLat === "number" && typeof m?.mapLon === "number") return { at: { lat: m.mapLat, lon: m.mapLon }, zoom: 12 };
  const z = activeZones(customer)[0];
  if (z) return { at: { lat: z.lat!, lon: z.lon! }, zoom: 12 };
  return null;
}

export default function LocationMapPicker({
  customer,
  current,
  onPick,
  onClose,
}: {
  customer: CustomerConfig;
  /* What's in the field now (reopens on an earlier pin). */
  current: string;
  onPick: (text: string) => void;
  onClose: () => void;
}) {
  const tx = pick(booking, customer);
  const lang = clientLanguage(customer);
  const box = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const start = startView(customer, current);

    import("leaflet").then((L) => {
      if (cancelled || !box.current) return;
      const map = L.map(box.current, { zoomControl: true, attributionControl: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        referrerPolicy: "origin",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      map.setView(start ? [start.at.lat, start.at.lon] : [20, 0], start ? start.zoom : 2);
      // A tap moves that spot under the pin.
      map.on("click", (e) => map.panTo(e.latlng));
      mapRef.current = map;
      setReady(true);
      // The dialog may get its final size after the first paint.
      setTimeout(() => !cancelled && map.invalidateSize(), 200);
      if (!start) locateMe();
    });

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // Opened once per dialog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function locateMe() {
    if (!navigator.geolocation) {
      setGeoError(true);
      return;
    }
    setLocating(true);
    setGeoError(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        mapRef.current?.setView([pos.coords.latitude, pos.coords.longitude], 18);
      },
      () => {
        setLocating(false);
        setGeoError(true);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  }

  async function confirm() {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    const lat = c.lat;
    const lon = ((c.lng + 540) % 360) - 180; // the map can wrap around the world
    setSaving(true);
    let label: string | null = null;
    try {
      const res = await fetch("/api/booking/reverse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat, lon, lang }),
      });
      const json = await res.json().catch(() => null);
      if (typeof json?.label === "string" && json.label.trim()) label = json.label.trim();
    } catch {
      // No address: the pin alone is enough.
    }
    setSaving(false);
    onPick(pinnedText(label ?? tx.mapPinned, lat, lon));
  }

  const button = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-60";

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-picker-title"
      dir={langDir(lang)}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:h-[80vh] sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 border-b p-4">
          <div>
            <h2 id="map-picker-title" className="text-base font-bold text-gray-900">{tx.mapTitle}</h2>
            <p className="mt-0.5 text-xs text-gray-600">{tx.mapHint}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-xl leading-none text-gray-500 hover:bg-gray-100" aria-label={tx.mapCancel}>
            ×
          </button>
        </div>

        <div className="relative flex-1" dir="ltr">
          <div ref={box} className="absolute inset-0 z-0" />
          {/* The pin: its tip is the map's centre. */}
          {ready && (
            <svg
              className="pointer-events-none absolute left-1/2 top-1/2 z-[500] h-11 w-11 -translate-x-1/2 -translate-y-full drop-shadow-md"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7z" fill="#0f766e" stroke="#fff" strokeWidth="1.5" />
              <circle cx="12" cy="9" r="2.6" fill="#fff" />
            </svg>
          )}
          <button
            type="button"
            onClick={locateMe}
            disabled={locating || !ready}
            className="absolute bottom-3 left-1/2 z-[500] -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-teal-800 shadow-md ring-1 ring-teal-200 hover:bg-teal-50 disabled:opacity-70"
          >
            {locating ? tx.mapLocating : `◎ ${tx.mapUseCurrent}`}
          </button>
        </div>

        <div className="border-t p-4">
          {geoError && <p className="mb-2 text-sm text-amber-800">{tx.mapNoGeo}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={`${button} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
              {tx.mapCancel}
            </button>
            <button type="button" onClick={confirm} disabled={!ready || saving} className={`${button} flex-1 bg-teal-700 text-white hover:bg-teal-800`}>
              {saving ? tx.mapAddress : tx.mapConfirm}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
