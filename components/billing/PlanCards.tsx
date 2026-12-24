import type { ReactNode } from "react";

import CanadaFlag from "@/components/CanadaFlag";
import { PET_FEATURES, PET_PLANS, PRO_MOBILE_FEATURES, FREE_BOOKINGS, PRO_PLUS_TEXTS, formatPlanPrice, shownPlanKeys, type PetPlanKey } from "@/app/lib/petPlans";

/* Features marked new in the catalogue get a small badge. */
const NEW_TITLES = new Set(PET_FEATURES.filter((f) => f.isNew).map((f) => f.title));
const NewBadge = ({ title }: { title: string }) =>
  NEW_TITLES.has(title) ? (
    <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-amber-800">
      New
    </span>
  ) : null;

/*
 * Basic / Pro (/ Pro Plus, when offered) cards with what each includes. Used on /pet-grooming/pricing
 * and in the editor's Billing panel; the caller supplies each card's button.
 */
export default function PlanCards({
  action,
  current,
  compact = false,
}: {
  action: (plan: PetPlanKey) => ReactNode;
  current?: PetPlanKey | null;
  compact?: boolean;
}) {
  const keys = shownPlanKeys(current);
  return (
    <div className={`grid gap-5 ${keys.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
      {keys.map((key) => {
        const plan = PET_PLANS[key];
        const pro = key === "pro";
        const plus = key === "proplus";
        return (
          <div
            key={key}
            className={`relative flex flex-col rounded-3xl border bg-white ${compact ? "p-5" : "p-7"} ${
              pro ? "border-teal-600 shadow-[0_24px_48px_-24px_rgba(15,118,110,0.45)] ring-1 ring-teal-600" : "border-slate-200"
            }`}
          >
            {pro && (
              <span className="absolute -top-3 left-6 rounded-full bg-teal-700 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                Most popular
              </span>
            )}
            {current === key && (
              <span className="absolute -top-3 right-6 rounded-full bg-slate-900 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                Your plan
              </span>
            )}

            <h3 className="flex flex-wrap items-center gap-2 text-lg font-semibold text-slate-900">
              {plan.name}
              {plus && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700 ring-1 ring-red-200">
                  <CanadaFlag className="h-2.5 w-5 rounded-[2px] ring-1 ring-red-200" /> Canada only
                </span>
              )}
            </h3>
            <p className="mt-1 text-sm text-slate-600">{plan.tagline}</p>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className={`${compact ? "text-4xl" : "text-5xl"} font-extrabold tracking-tight text-slate-900`}>
                {formatPlanPrice(plan)}
              </span>
              <span className="text-slate-600">/ month</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">USD or CAD, plus applicable tax</p>
            {plus && (
              <p className="mt-2 w-fit rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-800 ring-1 ring-indigo-200">
                💬 {PRO_PLUS_TEXTS} texts / month · two-way
              </p>
            )}

            <div className="mt-5">{action(key)}</div>
            {plus && (
              <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-900">
                <CanadaFlag className="mr-1 h-2.5 w-5 rounded-[2px] ring-1 ring-red-200" /> For grooming businesses in Canada. Texts go to Canadian mobile numbers only.
                Not included in the {FREE_BOOKINGS} free grooms.
              </p>
            )}

            {pro && <p className="mt-5 text-sm font-semibold text-slate-900">Everything in Basic, plus:</p>}
            {plus && <p className="mt-5 text-sm font-semibold text-slate-900">Everything in Pro, plus:</p>}
            <ul className={`${pro || plus ? "mt-2" : "mt-5"} flex flex-col gap-2.5`}>
              {plan.features.map((f) => (
                <li key={f} className="flex gap-2.5 text-[15px] text-slate-700">
                  <span aria-hidden="true" className="font-bold text-teal-700">
                    ✓
                  </span>
                  <span>
                    {f}
                    <NewBadge title={f} />
                  </span>
                </li>
              ))}
            </ul>
            {pro && (
              <>
                <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <span aria-hidden="true">🚐</span> For mobile groomers
                </p>
                <ul className="mt-2 flex flex-col gap-2.5">
                  {PRO_MOBILE_FEATURES.map((f) => (
                    <li key={f} className="flex gap-2.5 text-[15px] text-slate-700">
                      <span aria-hidden="true" className="font-bold text-teal-700">
                        ✓
                      </span>
                      <span>
                        {f}
                        <NewBadge title={f} />
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {pro && (
              <p className="mt-5 rounded-xl bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900">
                Your first {FREE_BOOKINGS} grooms are free, with everything in Pro.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
