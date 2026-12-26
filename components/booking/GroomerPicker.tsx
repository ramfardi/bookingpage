"use client";

import { pick, type ClientLanguage } from "@/app/lib/i18n";
import { booking } from "@/app/lib/i18n/text/booking";
import type { Groomer } from "@/app/lib/staff";

/*
 * Booking form, teams only (app/lib/staff.ts): "Choose your groomer" with
 * "Anyone available" first. Groomers who don't do the chosen service are
 * shown but can't be picked. The form sends the choice as staff_id.
 */
export default function GroomerPicker({
  groomers,
  available,
  value,
  onChange,
  lang = "en",
}: {
  groomers: Groomer[];
  available: Set<string>; // ids of groomers who do the chosen service
  value: string | null; // null = anyone available
  onChange: (id: string | null) => void;
  lang?: ClientLanguage;
}) {
  const tx = pick(booking, lang);
  const option = (id: string | null, label: string, note: string | null, avatar: React.ReactNode, disabled = false) => {
    const active = value === id;
    return (
      <button
        key={id ?? "any"}
        type="button"
        role="radio"
        aria-checked={active}
        disabled={disabled}
        onClick={() => onChange(id)}
        className={`flex items-center gap-3 rounded-xl border p-3 text-start transition ${
          active
            ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600"
            : disabled
              ? "cursor-not-allowed border-gray-200 bg-gray-50 opacity-60"
              : "border-gray-300 hover:border-indigo-400"
        }`}
      >
        {avatar}
        <span className="min-w-0">
          <span className="block truncate font-medium text-gray-900">{label}</span>
          {note && <span className="block text-xs text-gray-500">{note}</span>}
        </span>
      </button>
    );
  };

  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 font-medium text-gray-900">{tx.chooseGroomer}</legend>
      <div role="radiogroup" aria-label={tx.chooseGroomer} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {option(
          null,
          tx.anyGroomer,
          tx.anyGroomerNote,
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-lg">
            ✨
          </span>
        )}
        {groomers.filter((g) => g.takesBookings).map((g) => {
          const can = available.has(g.id);
          return option(
            g.id,
            g.name,
            can ? null : tx.groomerNoService,
            g.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={g.photo} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold text-white"
                style={{ backgroundColor: g.color }}
              >
                {g.name.trim().charAt(0).toUpperCase() || "?"}
              </span>
            ),
            !can
          );
        })}
      </div>
    </fieldset>
  );
}
