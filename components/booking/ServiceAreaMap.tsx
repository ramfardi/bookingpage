"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useRef } from "react";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { DEFAULT_ZONE_RADIUS, KM_PER_MILE, activeZones, unitOf } from "@/app/lib/mobileService";
import { clientLanguage, pick, weekdayShort } from "@/app/lib/i18n";
import { area } from "@/app/lib/i18n/text/area";

/*
 * "Where we groom" on the booking page (mobile groomers, optional:
 * mobile.showArea). Shows an approximate service-area circle (centre
 * rounded to about 1 km, never the exact base) and each zone with its
 * days, e.g. "Burnaby · Tue, Thu". OpenStreetMap tiles via Leaflet.
 */

const DEFAULT_AREA_KM = 10;

export function hasServiceArea(customer?: CustomerConfig | null): boolean {
  const m = customer?.mobile;
  if (!m?.showArea) return false;
  return (typeof m.areaLat === "number" && typeof m.areaLon === "number") || activeZones(customer).length > 0;
}

export default function ServiceAreaMap({
  customer,
  mapOnly = false,
}: {
  customer: CustomerConfig;
  /* Homepage: the label and zone list are shown around the map already. */
  mapOnly?: boolean;
}) {
  const box = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || !box.current) return;
      const m = customer.mobile!;
      const toMeters = (d: number) => (unitOf(customer) === "mi" ? d * KM_PER_MILE : d) * 1000;

      map = L.map(box.current, { scrollWheelZoom: false, attributionControl: true, zoomControl: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        referrerPolicy: "origin",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const layers: import("leaflet").Circle[] = [];

      // Leaflet needs a view before circles can be measured for fitBounds.
      const zonesForView = activeZones(customer);
      const start: [number, number] | null =
        typeof m.areaLat === "number" && typeof m.areaLon === "number"
          ? [m.areaLat, m.areaLon]
          : zonesForView[0]
            ? [zonesForView[0].lat!, zonesForView[0].lon!]
            : null;
      if (!start) return;
      map.setView(start, 10);

      if (typeof m.areaLat === "number" && typeof m.areaLon === "number") {
        const radius = Number(m.maxDistance) > 0 ? toMeters(Number(m.maxDistance)) : DEFAULT_AREA_KM * 1000;
        layers.push(
          L.circle([m.areaLat, m.areaLon], {
            radius,
            color: "#0f766e",
            weight: 2,
            fillColor: "#14b8a6",
            fillOpacity: 0.08,
            dashArray: "6 6",
          })
            .bindTooltip(pick(area, customer).serviceArea)
            .addTo(map)
        );
      }

      for (const z of activeZones(customer)) {
        const radius = toMeters(Number(z.radius) > 0 ? Number(z.radius) : DEFAULT_ZONE_RADIUS);
        layers.push(
          L.circle([z.lat!, z.lon!], { radius, color: "#0f766e", weight: 2, fillColor: "#0f766e", fillOpacity: 0.18 })
            .bindTooltip(`${z.name} · ${z.days.map((d) => weekdayShort(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(d), clientLanguage(customer)) || d).join(", ")}`, { permanent: true, direction: "center", className: "sbm-zone-label" })
            .addTo(map)
        );
      }

      if (layers.length) {
        // From each circle's centre and radius (a circle's own getBounds
        // depends on the current zoom, which left the map zoomed out).
        const bounds = L.latLngBounds([]);
        for (const c of layers) bounds.extend(c.getLatLng().toBounds(c.getRadius() * 2));
        map.fitBounds(bounds, { padding: [12, 12] });
        // The box may get its final size after the first paint (lazy
        // sections, fonts): measure again and re-fit.
        const refit = () => {
          if (cancelled || !map) return;
          map.invalidateSize();
          map.fitBounds(bounds, { padding: [12, 12] });
        };
        setTimeout(refit, 300);
        setTimeout(refit, 1200);
      }
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [customer]);

  const m = customer.mobile;
  const zones = activeZones(customer);

  return (
    <div className="mt-3">
      {!mapOnly && m?.areaLabel?.trim() && <p className="mb-2 text-sm font-medium text-teal-900">{m.areaLabel.trim()}</p>}
      <div ref={box} className={`relative z-0 ${mapOnly ? "h-80 sm:h-96" : "h-56"} w-full overflow-hidden rounded-xl border border-teal-200`} aria-label={pick(area, customer).mapAria} />
      {!mapOnly && zones.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2 text-xs text-teal-900">
          {zones.map((z) => (
            <li key={z.id} className="rounded-full bg-white px-2.5 py-1 ring-1 ring-teal-200">
              <strong>{z.name}</strong> · {z.days.join(", ")}
            </li>
          ))}
        </ul>
      )}
      <style>{`.sbm-zone-label{background:rgba(255,255,255,.92);border:1px solid #99f6e4;color:#134e4a;font-weight:600;font-size:11px;box-shadow:none;padding:2px 6px}.sbm-zone-label:before{display:none}`}</style>
    </div>
  );
}
