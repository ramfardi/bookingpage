"use client";

import { useId, useState } from "react";
import { FEATURE_GROUPS, type FeatureGroupKey, type PetFeature } from "@/app/lib/petPlans";

/*
 * Features shown as one line per group (Smart booking, Integrated
 * payments, ...) with a "?" button that opens the features inside it.
 * Pricing cards use the compact look; the landing page the detailed one
 * (blurb under each group, descriptions and plan badges when open).
 */
export default function FeatureGroupList({
  features,
  detailed = false,
  showPlan = false,
  groupText,
  toggleText,
}: {
  features: PetFeature[];
  detailed?: boolean; // landing page: blurbs, descriptions
  showPlan?: boolean; // mark Pro / Pro Plus features
  groupText?: Partial<Record<FeatureGroupKey, { label: string; blurb: string }>>; // translated sites (app/lib/marketing)
  toggleText?: { show: string; hide: string }; // screen-reader label before the group name
}) {
  const groups = FEATURE_GROUPS.map((g) => ({ ...g, ...(groupText?.[g.key] ?? {}), items: features.filter((f) => f.group === g.key) })).filter((g) => g.items.length);
  return (
    <ul className={`flex flex-col ${detailed ? "gap-3" : "gap-1.5"}`}>
      {groups.map((g) => (
        <Group key={g.key} group={g} detailed={detailed} showPlan={showPlan} toggleText={toggleText} />
      ))}
    </ul>
  );
}

function Group({
  group,
  detailed,
  showPlan,
  toggleText,
}: {
  group: (typeof FEATURE_GROUPS)[number] & { items: PetFeature[] };
  detailed: boolean;
  showPlan: boolean;
  toggleText?: { show: string; hide: string };
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const proOnly = showPlan && group.items.every((f) => f.plan !== "basic");

  return (
    <li className={detailed ? `rounded-2xl border ${open ? "border-teal-300 bg-teal-50/40" : "border-slate-200 bg-white"}` : ""}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        className={`group flex w-full items-start gap-2.5 text-start ${detailed ? "p-4" : "rounded-lg py-1"}`}
      >
        <span aria-hidden="true" className={detailed ? "text-2xl leading-none" : "font-bold text-teal-700"}>
          {detailed ? group.icon : "✓"}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`${detailed ? "text-lg font-semibold text-slate-900" : "text-[15px] text-slate-700"}`}>
            {group.label}
            {!detailed && <span className="text-slate-400"> · {group.items.length}</span>}
            {proOnly && <PlanBadge label="Pro" />}
          </span>
          {detailed && <span className="mt-0.5 block text-[15px] text-slate-600">{group.blurb}</span>}
        </span>
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition ${
            open ? "border-teal-700 bg-teal-700 text-white" : "border-slate-400 text-slate-500 group-hover:border-teal-700 group-hover:text-teal-700"
          }`}
        >
          {open ? "×" : "?"}
        </span>
        <span className="sr-only">
          {toggleText ? `${open ? toggleText.hide : toggleText.show} ${group.label}` : <>{open ? "Hide" : "Show"} the features in {group.label}</>}
        </span>
      </button>

      {open && (
        <ul id={id} className={`flex flex-col ${detailed ? "gap-3 px-4 pb-4 ps-12" : "mb-2 ms-6 mt-1 gap-1.5 border-s-2 border-teal-100 ps-3"}`}>
          {group.items.map((f) => (
            <li key={f.title} className="text-sm text-slate-700">
              <span className={detailed ? "font-semibold text-slate-900" : ""}>{f.title}</span>
              {showPlan && f.plan === "pro" && !proOnly && <PlanBadge label="Pro" />}
              {showPlan && f.plan === "proplus" && <PlanBadge label="Pro Plus" />}
              {detailed && <span className="block text-slate-600">{f.text}</span>}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function PlanBadge({ label }: { label: string }) {
  return (
    <span className="ms-1.5 rounded-full bg-teal-700 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-white">
      {label}
    </span>
  );
}
