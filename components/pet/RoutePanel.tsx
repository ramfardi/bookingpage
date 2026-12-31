"use client";
import { useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerLocale, ownerTime, type OwnerLanguage } from "@/app/lib/i18n/owner";

import "leaflet/dist/leaflet.css";

import { useCallback, useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";

import OwnerVerify from "./OwnerVerify";
import NotifyButtons from "./NotifyButtons";
import TextButtons from "./TextButtons";
import ReportPanel from "./ReportPanel";
import RouteOptimizer from "./RouteOptimizer";
import CancelAppointment from "./CancelAppointment";
import PetCareBadges from "./PetCareBadges";
import BringItems from "./BringItems";
import type { ShopLine } from "@/app/lib/shop";
import type { PetCare } from "@/app/lib/petCare";
import { mapTarget } from "@/app/lib/mobileService";
import { driveMinutesForKm, googleMapsRouteUrl, routeKm, toUnit } from "@/app/lib/routePlan";
import { PET_TYPE_ICON, PET_TYPE_LABEL, type PetType } from "@/app/lib/petType";

/*
 * Route map in the website editor (mobile groomers): one day's
 * appointments on a map around the groomer's base. 🐶 / 🐱 markers are
 * numbered in time order; clicking one shows the appointment.
 * Data: /api/site/{siteId}/route-day (edit token + owner session).
 * Map: Leaflet + OpenStreetMap tiles.
 */

type Stop = {
  eventUID: string;
  start: string;
  time: string;
  endTime: string;
  durationMinutes: number;
  service: string;
  clientName: string | null;
  clientEmail: string;
  phone: string | null;
  petName: string | null;
  vaccineAlert?: { level: "expired" | "soon"; text: string } | null;
  petType: PetType;
  petTypeGuessed: boolean;
  mobile: boolean;
  location: string | null;
  lat: number | null;
  lon: number | null;
  distance: number | null;
  unit: string | null;
  driveMinutes: number | null;
  fee: number | null;
  currency: string | null;
  status: string;
  note: string | null;
  depositPaid: boolean;
  cancelRequested?: boolean;
  petCare?: PetCare | null;
  shopItems?: ShopLine[];
};

type Day = {
  date: string;
  timeZone: string | null;
  base: { lat: number; lon: number; label: string } | null;
  stops: Stop[];
  groomers?: { id: string; name: string; color: string }[]; // team (app/lib/staff.ts)
  staffId?: string | null;
};

const secondary =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50";

/* "14:00" -> "2:00 PM" */
/* The groomer's language for the date and time helpers (set by RoutePanel on each render). */
let LANG: OwnerLanguage = "en";
function displayTime(time: string) {
  const [h, m] = time.split(":").map(Number);
  if (!Number.isFinite(h)) return time;
  return ownerTime(time, LANG);
}

function shiftDate(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function longDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString(ownerLocale(LANG), {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

const money = (n: number, c: string | null) => `${c || "$"}${Number.isInteger(n) ? n : n.toFixed(2)}`;
const onMap = (s: Stop) => s.lat !== null && s.lon !== null;

const STATUS_LABEL: Record<string, string> = { done: "Done", no_show: "No-show" };

function pinHtml(stop: Stop, n: number, selected: boolean) {
  const faded = stop.status === "done" || stop.status === "no_show";
  return `<div style="position:relative;width:40px;height:40px;border-radius:50%;background:#fff;
    border:3px solid ${selected ? "#0f766e" : faded ? "#9ca3af" : "#14b8a6"};
    box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;
    font-size:22px;line-height:1;opacity:${faded ? 0.6 : 1};${selected ? "transform:scale(1.2);" : ""}">
    ${PET_TYPE_ICON[stop.petType]}
    <span style="position:absolute;top:-8px;right:-8px;min-width:20px;height:20px;padding:0 4px;
      border-radius:10px;background:#0f766e;color:#fff;font:700 12px/20px system-ui,sans-serif;
      text-align:center;">${n}</span></div>`;
}

const BASE_HTML = `<div style="width:34px;height:34px;border-radius:8px;background:#111827;color:#fff;
  box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;
  font-size:18px;">🏠</div>`;

export default function RoutePanel({
  siteId,
  editToken,
  onClose,
  onOpenClient,
  businessName = "Your groomer",
  startOptimizing = false,
}: {
  siteId: string;
  editToken: string;
  onClose: () => void;
  onOpenClient?: (email: string) => void;
  businessName?: string;
  /* Open straight into "Optimize my route" on the first day it allows. */
  startOptimizing?: boolean;
}) {
  const t = useT();
  const lang = useOwnerLanguage();
  LANG = lang;
  const [date, setDate] = useState<string | null>(null);
  const [day, setDay] = useState<Day | null>(null);
  const [today, setToday] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [needsVerify, setNeedsVerify] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [optimizeOpen, setOptimizeOpen] = useState(false);
  const [previewOrder, setPreviewOrder] = useState<string[] | null>(null);
  const startedRef = useRef(false);
  // Team: whose route (null = everyone on the map; the optimizer uses one groomer).
  const staffRef = useRef<string | null>(null);
  const [staff, setStaffState] = useState<string | null>(null);

  const mapBox = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);
  const leafletRef = useRef<typeof Leaflet | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const load = useCallback(
    async (wanted: string | null) => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(
          `/api/site/${encodeURIComponent(siteId)}/route-day?${new URLSearchParams({
            ...(wanted ? { date: wanted } : {}),
            ...(staffRef.current ? { staff: staffRef.current } : {}),
          })}`,
          { headers: { "x-edit-token": editToken }, cache: "no-store" }
        );
        const json = await res.json().catch(() => null);
        if (json?.code === "OWNER_VERIFICATION_REQUIRED") {
          setNeedsVerify(true);
          return;
        }
        if (!res.ok) throw new Error(json?.error || "Couldn't load this day.");
        setNeedsVerify(false);
        setDay(json as Day);
        setDate(json.date);
        if (!wanted) setToday(json.date);
        setSelected(null);
        // From the editor's "Optimize my route" button: jump to the first day it allows.
        if (!wanted && startOptimizing && !startedRef.current) {
          startedRef.current = true;
          setOptimizeOpen(true);
          load(shiftDate(json.date, 3));
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't load this day.");
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [siteId, editToken]
  );

  useEffect(() => {
    load(null);
  }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selected) setSelected(null);
        else if (optimizeOpen) setOptimizeOpen(false);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, selected, optimizeOpen]);

  /* Create the map once its box is on screen (after verification). */
  useEffect(() => {
    if (needsVerify || !mapBox.current || mapRef.current) return;
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !mapBox.current || mapRef.current) return;
      leafletRef.current = L;
      const map = L.map(mapBox.current, { zoomControl: true }).setView([49.25, -123.1], 11);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        /*
         * OpenStreetMap blocks tile requests without a Referer ("Access
         * blocked" tiles). The editor page sends no Referer at all
         * (next.config.mjs) so its token URL never leaks; "origin" sends
         * only https://simplebookme.com/ for the tiles: no path, no token.
         */
        referrerPolicy: "origin",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setMapReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [needsVerify, day]);

  useEffect(
    () => () => {
      mapRef.current?.remove();
      mapRef.current = null;
    },
    []
  );

  const numbered = (day?.stops ?? []).map((s, i) => ({ stop: s, n: i + 1 }));

  /* Draw markers whenever the day or the selection changes. */
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!mapReady || !L || !map || !layer || !day) return;

    layer.clearLayers();
    const points: Leaflet.LatLngExpression[] = [];

    if (day.base) {
      const p: Leaflet.LatLngExpression = [day.base.lat, day.base.lon];
      L.marker(p, { icon: L.divIcon({ html: BASE_HTML, className: "", iconSize: [34, 34], iconAnchor: [17, 17] }) })
        .bindTooltip(t("Your base"))
        .addTo(layer);
      points.push(p);
    }

    const route: Leaflet.LatLngExpression[] = day.base ? [[day.base.lat, day.base.lon]] : [];
    for (const { stop, n } of numbered) {
      if (!onMap(stop)) continue;
      const p: Leaflet.LatLngExpression = [stop.lat!, stop.lon!];
      route.push(p);
      points.push(p);
      L.marker(p, {
        icon: L.divIcon({
          html: pinHtml(stop, n, stop.eventUID === selected),
          className: "",
          iconSize: [40, 40],
          iconAnchor: [20, 20],
        }),
        zIndexOffset: stop.eventUID === selected ? 1000 : 0,
        keyboard: true,
        title: `${displayTime(stop.time)} ${stop.petName ?? stop.clientName ?? ""}`,
      })
        .bindTooltip(`${n}. ${displayTime(stop.time)} · ${stop.petName || stop.clientName || stop.service}`)
        .on("click", () => setSelected(stop.eventUID))
        .addTo(layer);
    }
    if (route.length > 1) {
      L.polyline(route, { color: "#0f766e", weight: 3, opacity: previewOrder ? 0.35 : 0.6, dashArray: "6 8" }).addTo(layer);
    }
    // "Optimize my route": the suggested order, solid orange.
    if (previewOrder?.length) {
      const byId = new Map(day.stops.map((s) => [s.eventUID, s]));
      const line: Leaflet.LatLngExpression[] = day.base ? [[day.base.lat, day.base.lon]] : [];
      for (const id of previewOrder) {
        const s = byId.get(id);
        if (s && onMap(s)) line.push([s.lat!, s.lon!]);
      }
      if (day.base) line.push([day.base.lat, day.base.lon]);
      if (line.length > 1) L.polyline(line, { color: "#f97316", weight: 5, opacity: 0.85 }).addTo(layer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, day, selected, previewOrder]);

  /* Fit the day in view when it loads. */
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map || !day) return;
    const pts: [number, number][] = [
      ...(day.base ? [[day.base.lat, day.base.lon] as [number, number]] : []),
      ...day.stops.filter(onMap).map((s) => [s.lat!, s.lon!] as [number, number]),
    ];
    if (pts.length === 1) map.setView(pts[0], 13);
    else if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: 14 });
    setTimeout(() => map.invalidateSize(), 50);
  }, [mapReady, day]);

  function focus(stop: Stop) {
    setSelected(stop.eventUID);
    if (onMap(stop)) mapRef.current?.flyTo([stop.lat!, stop.lon!], Math.max(mapRef.current.getZoom(), 13), { duration: 0.6 });
  }

  const current = numbered.find((x) => x.stop.eventUID === selected);
  const mappedCount = day?.stops.filter(onMap).length ?? 0;

  /* The day's drive: base -> mobile stops (time order) -> base. */
  const routeStops = numbered.filter(({ stop }) => onMap(stop) && stop.status !== "no_show");
  const points = routeStops.map(({ stop }) => ({ lat: stop.lat!, lon: stop.lon! }));
  const unit: "km" | "mi" = routeStops.find(({ stop }) => stop.unit === "mi") ? "mi" : "km";
  const dayKm = routeKm(day?.base ?? null, points);
  const mapsUrl = googleMapsRouteUrl(routeStops.map(({ stop }) => stop), day?.base ?? null);
  const isToday = Boolean(date && today && date === today);

  return (
    <div className="fixed inset-0 z-[10000] flex flex-col bg-gray-50" role="dialog" aria-modal="true" aria-label={t("Route map")}>
      {(day?.groomers?.length ?? 0) > 1 && !needsVerify && (
        <div className="flex flex-wrap items-center gap-1.5 border-b bg-white px-4 py-2 text-sm" role="group" aria-label={t("Whose route")}>
          {[{ id: null as string | null, name: t("Everyone"), color: "" }, ...day!.groomers!].map((g) => (
            <button
              key={g.id ?? "all"}
              type="button"
              aria-pressed={staff === g.id}
              onClick={() => {
                staffRef.current = g.id;
                setStaffState(g.id);
                setPreviewOrder(null);
                load(date);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 ${staff === g.id ? "border-slate-900 bg-slate-900 text-white" : "bg-white"}`}
            >
              {g.color && <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: g.color }} />}
              {g.name}
            </button>
          ))}
        </div>
      )}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-2 text-lg font-semibold">{t("Route")}</h2>
          {date && !needsVerify && (
            <>
              <button type="button" className={secondary} aria-label={t("Previous day")} onClick={() => load(shiftDate(date, -1))}>
                ◀
              </button>
              <input
                type="date"
                className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
                value={date}
                onChange={(e) => e.target.value && load(e.target.value)}
              />
              <button type="button" className={secondary} aria-label={t("Next day")} onClick={() => load(shiftDate(date, 1))}>
                ▶
              </button>
              {today && date !== today && (
                <button type="button" className={secondary} onClick={() => load(today)}>
                  {t("Today")}
                </button>
              )}
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!needsVerify && (
            <button type="button" onClick={() => setReportOpen(true)} className={secondary}>
              {t("Monthly report")}
            </button>
          )}
          <button type="button" onClick={onClose} className={secondary}>
            {t("Close")}
          </button>
        </div>
      </header>

      {reportOpen && <ReportPanel siteId={siteId} editToken={editToken} onClose={() => setReportOpen(false)} />}

      {needsVerify ? (
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-xl p-5">
            <OwnerVerify siteId={siteId} onVerified={() => load(date)} />
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Map */}
          <div className="relative h-[55vh] shrink-0 md:order-2 md:h-auto md:flex-1">
            <div ref={mapBox} className="absolute inset-0 z-0" />
            {day && mappedCount === 0 && !loading && (
              <div className="pointer-events-none absolute inset-x-0 top-3 z-[500] mx-auto w-fit rounded-full bg-white/95 px-4 py-2 text-sm text-gray-600 shadow">
                {day.stops.length ? t("No mapped locations this day") : t("No appointments this day")}
              </div>
            )}

            {optimizeOpen && date && (
              <RouteOptimizer
                siteId={siteId}
                editToken={editToken}
                staffId={(day?.groomers?.length ?? 0) > 1 ? staff ?? day!.groomers![0].id : null}
                staffName={(day?.groomers?.length ?? 0) > 1 ? day!.groomers!.find((g) => g.id === (staff ?? day!.groomers![0].id))?.name ?? null : null}
                date={date}
                onDateChange={(d) => load(d)}
                onClose={() => setOptimizeOpen(false)}
                onPreviewOrder={setPreviewOrder}
                onChanged={() => load(date)}
              />
            )}

            {current && !optimizeOpen && (
              <StopCard
                stop={current.stop}
                n={current.n}
                onClose={() => setSelected(null)}
                onOpenClient={onOpenClient}
                businessName={businessName}
                manage={
                  current.stop.status === "done" || current.stop.status === "no_show" || new Date(current.stop.start).getTime() <= Date.now()
                    ? null
                    : { siteId, editToken, onCancelled: () => load(date) }
                }
                notify={
                  isToday && current.stop.mobile && current.stop.status !== "done" && current.stop.status !== "no_show"
                    ? { siteId, editToken }
                    : null
                }
              />
            )}
          </div>

          {/* Day list */}
          <aside className="min-h-0 flex-1 overflow-y-auto border-t bg-white md:order-1 md:w-80 md:flex-none md:border-r md:border-t-0">
            <div className="p-4">
              {date && <p className="font-semibold text-gray-900">{longDate(date)}</p>}
              {day && (
                <p className="text-sm text-gray-500">
                  {t(day.stops.length === 1 ? "1 appointment" : "{n} appointments", { n: day.stops.length })}
                  {day.timeZone ? ` · ${day.timeZone}` : ""}
                </p>
              )}
              {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{t(error)}</p>}
              {loading && <p className="mt-3 text-sm text-gray-500">{t("Loading…")}</p>}
              {routeStops.length > 0 && (
                <div className="mt-3 rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">
                  <p>
                    🚐 {isToday ? t("Driving today") : t("Driving")}: <strong>{t("about {d} {unit}", { d: toUnit(dayKm, unit), unit })}</strong> · ~
                    {driveMinutesForKm(dayKm)} min{day?.base ? ` ${t("(from your base and back)")}` : ""}
                  </p>
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block rounded-lg bg-teal-700 px-3 py-1.5 font-semibold text-white hover:bg-teal-800"
                    >
                      {t("Open full route in Google Maps")}
                    </a>
                  )}
                </div>
              )}

              {/* Optimize my route: dedicated, always visible */}
              {day && (
                <div className="mt-3 rounded-xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(null);
                      setOptimizeOpen(true);
                    }}
                    className="w-full rounded-lg bg-violet-600 px-3 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-violet-700"
                  >
                    {t("✨ Optimize my route")}
                  </button>
                  <p className="mt-2 text-xs leading-5 text-violet-900">
                    {t("Driving back and forth? We'll find a shorter order and new times. You review it first, then clients accept or keep their time with one tap.")}
                  </p>
                </div>
              )}

              {day && !day.base && (
                <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                  {t("Add where you drive from in Pet grooming tools → Mobile services to see your base on the map.")}
                </p>
              )}

              <ol className="mt-3 space-y-2">
                {numbered.map(({ stop, n }) => (
                  <li key={stop.eventUID}>
                    <button
                      type="button"
                      onClick={() => focus(stop)}
                      className={`w-full rounded-xl border p-3 text-left transition hover:border-teal-500 ${
                        stop.eventUID === selected ? "border-teal-600 bg-teal-50" : "bg-white"
                      } ${stop.status === "done" || stop.status === "no_show" ? "opacity-60" : ""}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="relative mt-0.5 text-2xl leading-none">
                          {PET_TYPE_ICON[stop.petType]}
                          <span className="absolute -right-2 -top-2 rounded-full bg-teal-700 px-1.5 text-[11px] font-bold text-white">
                            {n}
                          </span>
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-gray-900">
                            {displayTime(stop.time)} – {displayTime(stop.endTime)}
                            {STATUS_LABEL[stop.status] && (
                              <span className="ml-2 text-xs font-medium text-gray-500">{t(STATUS_LABEL[stop.status])}</span>
                            )}
                            {stop.cancelRequested && (
                              <span className="ml-2 rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                                {t("Asked to cancel")}
                              </span>
                            )}
                          </p>
                          <p className="truncate text-sm text-gray-700">
                            {stop.petName ? `${stop.petName} · ` : ""}
                            {stop.service}
                          </p>
                          <PetCareBadges care={stop.petCare} compact />
                          <BringItems items={stop.shopItems} currency={stop.currency ?? "$"} />
                          {stop.vaccineAlert && (
                                <p className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${stop.vaccineAlert.level === "expired" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                                  💉 {stop.vaccineAlert.text}
                                </p>
                              )}
                          <p className="truncate text-xs text-gray-500">
                            {stop.mobile
                              ? onMap(stop)
                                ? stop.location
                                : `${stop.location ?? t("No address")} ${t("(not on map)")}` : t("At your location")}
                          </p>
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function StopCard({
  stop,
  n,
  onClose,
  onOpenClient,
  notify,
  businessName,
  manage = null,
}: {
  /* Future visits: cancel from the map. */
  manage?: { siteId: string; editToken: string; onCancelled: () => void } | null;
  businessName: string;
  stop: Stop;
  n: number;
  onClose: () => void;
  onOpenClient?: (email: string) => void;
  /* Today's mobile stops: "On my way" / "Running late" emails. */
  notify?: { siteId: string; editToken: string } | null;
}) {
  const t = useT();
  const destination = stop.location ? mapTarget(stop.location) : onMap(stop) ? `${stop.lat},${stop.lon}` : null;
  const directions = destination
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`
    : null;
  const action =
    "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold";

  const rows: [string, string | null][] = [
    [t("Client"), stop.clientName || stop.clientEmail],
    [t("Pet"), stop.petName ? `${stop.petName} (${t(PET_TYPE_LABEL[stop.petType])}${stop.petTypeGuessed ? "?" : ""})` : t(PET_TYPE_LABEL[stop.petType])],
    [t("Service"), `${stop.service} · ${stop.durationMinutes} min`],
    [t("Address"), stop.mobile ? stop.location ?? t("Not given") : t("At your location")],
    [
      t("Drive"),
      stop.distance !== null
        ? t("About {d} {unit} away", { d: stop.distance, unit: stop.unit ?? "km" }) + (stop.driveMinutes ? ` · ${t("{n} min from base", { n: stop.driveMinutes })}` : "")
        : null,
    ],
    [t("Travel fee"), stop.fee !== null ? (stop.fee > 0 ? money(stop.fee, stop.currency) : t("None")) : null],
    [t("Deposit"), stop.depositPaid ? t("Paid") : null],
    [t("Status"), STATUS_LABEL[stop.status] ? t(STATUS_LABEL[stop.status]) : null],
  ];

  return (
    <div className="absolute inset-x-3 bottom-3 z-[1000] max-h-[80%] overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl md:left-auto md:right-4 md:top-4 md:bottom-auto md:w-96">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">{t("Stop {n}", { n })}</p>
          <p className="text-lg font-semibold text-gray-900">
            {PET_TYPE_ICON[stop.petType]} {displayTime(stop.time)} – {displayTime(stop.endTime)}
          </p>
        </div>
        <button type="button" aria-label={t("Close details")} onClick={onClose} className="text-xl leading-none text-gray-400 hover:text-gray-700">
          ×
        </button>
      </div>

      <dl className="mt-3 space-y-1 text-sm">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <dt className="w-20 shrink-0 text-gray-500">{k}</dt>
              <dd className="text-gray-900">{v}</dd>
            </div>
          ))}
      </dl>
      <PetCareBadges care={stop.petCare} />
      <BringItems items={stop.shopItems} currency={stop.currency ?? "$"} />
      {stop.note && <p className="mt-2 whitespace-pre-line rounded-lg bg-gray-50 p-2 text-sm text-gray-700">{stop.note}</p>}

      <TextButtons
        phone={stop.phone}
        business={businessName}
        clientName={stop.clientName}
        petName={stop.petName}
        time={stop.time}
        defaultMinutes={stop.driveMinutes}
      />

      {notify && (
        <div className="mt-4">
          <NotifyButtons
            siteId={notify.siteId}
            editToken={notify.editToken}
            eventUID={stop.eventUID}
            defaultMinutes={stop.driveMinutes}
          />
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {directions && stop.mobile && (
          <a className={`${action} bg-teal-700 text-white hover:bg-teal-800`} href={directions} target="_blank" rel="noreferrer">
            {t("Directions")}
          </a>
        )}
        {stop.phone && (
          <a className={`${action} border border-gray-300 text-gray-800 hover:bg-gray-50`} href={`tel:${stop.phone.replace(/[^\d+]/g, "")}`}>
            {t("Call")}
          </a>
        )}
        <a className={`${action} border border-gray-300 text-gray-800 hover:bg-gray-50`} href={`mailto:${stop.clientEmail}`}>
          {t("Email")}
        </a>
        {onOpenClient && (
          <button
            type="button"
            className={`${action} border border-gray-300 text-gray-800 hover:bg-gray-50`}
            onClick={() => onOpenClient(stop.clientEmail)}
          >
            {t("Client profile")}
          </button>
        )}
      </div>

      {manage && (
        <CancelAppointment
          siteId={manage.siteId}
          editToken={manage.editToken}
          eventUID={stop.eventUID}
          what={`${stop.service}${stop.petName ? ` ${t("for")} ${stop.petName}` : ""}, ${displayTime(stop.time)}`}
          cancelRequest={stop.cancelRequested ? { note: null } : null}
          onCancelled={() => {
            onClose();
            manage.onCancelled();
          }}
        />
      )}
    </div>
  );
}
