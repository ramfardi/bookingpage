import type { ReactNode } from "react";

import CanadaFlag from "@/components/CanadaFlag";
import FeatureGroupList from "@/components/pet/FeatureGroupList";
import { PET_FEATURES, PET_PLANS, FREE_BOOKINGS, PRO_PLUS_TEXTS, formatPlanPrice, shownPlanKeys, type PetPlanKey } from "@/app/lib/petPlans";
import { TRIAL_STAFF_SEATS, staffOffered, staffPriceText, staffReplyPriceText } from "@/app/lib/staff";

/*
 * Basic / Pro (/ Pro Plus, when offered) cards with what each includes. Used on /pet-grooming/pricing
 * and in the editor's Billing panel; the caller supplies each card's button.
 * English only (the translated sites have their own cards), so the Team
 * add-on (app/lib/staff.ts) is shown here when it's offered.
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
            {!plus && (
              <div className={pro ? "mt-2" : "mt-5"}>
                <FeatureGroupList features={PET_FEATURES.filter((f) => f.audience === "all" && f.plan === key)} />
              </div>
            )}
            {!pro && !plus && <p className="mt-2 text-xs text-slate-500">Tap ? to see what&apos;s inside each one.</p>}
            {plus && (
            <ul className="mt-2 flex flex-col gap-2.5">
              {plan.features.map((f) => (
                <li key={f} className="flex gap-2.5 text-[15px] text-slate-700">
                  <span aria-hidden="true" className="font-bold text-teal-700">
                    ✓
                  </span>
                  <span>
                    {f}
                  </span>
                </li>
              ))}
            </ul>
            )}
            {pro && (
              <>
                <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <span aria-hidden="true">🚐</span> For mobile groomers
                </p>
                <div className="mt-2">
                  <FeatureGroupList features={PET_FEATURES.filter((f) => f.audience === "mobile" && f.plan === "pro")} />
                </div>
              </>
            )}
            {(pro || plus) && staffOffered() && (
              <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
                <p className="text-sm font-semibold text-slate-900">
                  👥 Team: +{staffPriceText()}/month per groomer
                </p>
                <ul className="mt-1.5 space-y-1 text-[13px] text-slate-700">
                  <li>✓ Each groomer has their own hours and calendar</li>
                  <li>✓ Clients choose a groomer, or &ldquo;anyone available&rdquo;</li>
                  <li>✓ Day view with a column per groomer</li>
                  {plus && <li>✓ Clients&apos; text replies go to their groomer&apos;s phone</li>}
                  {plus && (
                    <li>
                      ✓ Optional: groomers reply from their own phone, {staffReplyPriceText()}/month per groomer instead of {staffPriceText()}
                    </li>
                  )}
                  {plus && <li>✓ More texts each month for every groomer you add</li>}
                </ul>
                <p className="mt-1.5 text-xs text-slate-500">Working solo? You pay nothing extra. Up to {TRIAL_STAFF_SEATS} groomers free during the free start.</p>
              </div>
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
