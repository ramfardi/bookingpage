"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/OwnerLanguage";

/*
 * Business time zone picker (setup and editor). A real dropdown: the zones
 * our groomers are usually in first, then every zone the browser knows.
 * Each shows its current UTC offset ("Toronto · UTC−5"). The value stays
 * the IANA name (America/Toronto) that bookings, reminders and calendar
 * invites use. Options are built after mount so server and browser
 * render the same thing.
 */

const COMMON = [
  "America/Vancouver", "America/Edmonton", "America/Regina", "America/Winnipeg", "America/Toronto", "America/Halifax", "America/St_Johns",
  "America/Los_Angeles", "America/Phoenix", "America/Denver", "America/Chicago", "America/New_York", "America/Anchorage", "Pacific/Honolulu", "America/Puerto_Rico",
  "America/Tijuana", "America/Mexico_City", "America/Cancun", "America/Bogota", "America/Sao_Paulo",
  "Europe/London", "Europe/Dublin", "Europe/Lisbon", "Europe/Madrid", "Europe/Paris", "Europe/Brussels", "Europe/Berlin", "Europe/Zurich",
  "Africa/Casablanca", "Africa/Cairo", "Asia/Riyadh", "Asia/Qatar", "Asia/Dubai", "Australia/Sydney",
];

function offset(zone: string): string {
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName")?.value;
    return (part ?? "").replace("GMT", "UTC").replace("-", "−") || "UTC";
  } catch {
    return "";
  }
}

export function timeZoneLabel(zone: string): string {
  const city = zone.split("/").pop()?.replace(/_/g, " ") ?? zone;
  const off = offset(zone);
  return off ? `${city} · ${off}` : city;
}

export default function TimeZoneSelect({ id, value, onChange, className = "w-full border p-3 rounded-md bg-white" }: { id?: string; value: string; onChange: (zone: string) => void; className?: string }) {
  const t = useT();
  const [zones, setZones] = useState<{ common: string[]; all: string[] } | null>(null);

  useEffect(() => {
    let all: string[] = [];
    try {
      all = (Intl as typeof Intl & { supportedValuesOf?: (k: "timeZone") => string[] }).supportedValuesOf?.("timeZone") ?? [];
    } catch {
      // Older browsers: the common list only.
    }
    const valid = (z: string) => {
      try {
        new Intl.DateTimeFormat("en-US", { timeZone: z });
        return true;
      } catch {
        return false;
      }
    };
    const common = COMMON.filter(valid);
    setZones({ common, all: all.filter((z) => !common.includes(z)).sort() });
  }, []);

  // The saved zone is always an option, even if it's not in either list.
  const known = zones ? [...zones.common, ...zones.all] : [];
  const extra = value && !known.includes(value) ? [value] : [];

  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={className}>
      {!value && <option value="">{t("Choose your time zone")}</option>}
      {extra.map((z) => (
        <option key={z} value={z}>
          {zones ? timeZoneLabel(z) : z}
        </option>
      ))}
      {zones && (
        <>
          <optgroup label={t("Common time zones")}>
            {zones.common.map((z) => (
              <option key={z} value={z}>
                {timeZoneLabel(z)}
              </option>
            ))}
          </optgroup>
          {zones.all.length > 0 && (
            <optgroup label={t("All time zones")}>
              {zones.all.map((z) => (
                <option key={z} value={z}>
                  {z.replace(/_/g, " ")} · {offset(z)}
                </option>
              ))}
            </optgroup>
          )}
        </>
      )}
    </select>
  );
}
