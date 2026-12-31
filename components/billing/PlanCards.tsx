import type { ReactNode } from "react";

import CanadaFlag from "@/components/CanadaFlag";
import FeatureGroupList from "@/components/pet/FeatureGroupList";
import { PET_FEATURES, PET_PLANS, FREE_BOOKINGS, PRO_PLUS_TEXTS, formatPlanPrice, shownPlanKeys, type PetFeature, type PetPlanKey } from "@/app/lib/petPlans";
import { TRIAL_STAFF_SEATS, staffOffered, staffPriceText, staffReplyPriceText } from "@/app/lib/staff";
import { ownerText, type OwnerLanguage } from "@/app/lib/i18n/owner";
import type { MarketingSite } from "@/app/lib/marketing/types";

/*
 * Basic / Pro (/ Pro Plus, when offered) cards with what each includes. Used on /pet-grooming/pricing
 * and in the editor's Subscription panel; the caller supplies each card's button.
 * The Team add-on (app/lib/staff.ts) is shown here when it's offered.
 *
 * In the editor, a groomer who reads French or Spanish (lang) gets the
 * cards in that language: the feature texts come from the translated
 * marketing site (local, loaded by the caller), the rest from app/lib/i18n/owner.
 */
export default function PlanCards({
  action,
  current,
  compact = false,
  lang = "en",
  local = null,
}: {
  action: (plan: PetPlanKey) => ReactNode;
  current?: PetPlanKey | null;
  compact?: boolean;
  lang?: OwnerLanguage;
  local?: MarketingSite | null;
}) {
  const keys = shownPlanKeys(current);
  const t = (en: string, vars?: Record<string, string | number>) => ownerText(lang, en, vars);
  const m = lang === "en" ? null : local;
  const feats = (list: PetFeature[]) =>
    m ? list.map((f) => (m.petFeatures[f.title] ? { ...f, title: m.petFeatures[f.title].title, text: m.petFeatures[f.title].text } : f)) : list;
  const featureTitle = (title: string) => m?.petFeatures[title]?.title ?? title;
  const groupText = m?.groups;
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
                {m?.ui.mostPopular || t("Most popular")}
              </span>
            )}
            {current === key && (
              <span className="absolute -top-3 right-6 rounded-full bg-slate-900 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                {t("Your plan")}
              </span>
            )}
            <h3 className="flex flex-wrap items-center gap-2 text-lg font-semibold text-slate-900">
              {plan.name}
              {plus && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700 ring-1 ring-red-200">
                  <CanadaFlag className="h-2.5 w-5 rounded-[2px] ring-1 ring-red-200" /> {m?.ui.proPlusCanada || t("Canada only")}
                </span>
              )}
            </h3>
            <p className="mt-1 text-sm text-slate-600">{m?.ui.planTaglines[key] || t(plan.tagline)}</p>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className={`${compact ? "text-4xl" : "text-5xl"} font-extrabold tracking-tight text-slate-900`}>
                {formatPlanPrice(plan)}
              </span>
              <span className="text-slate-600">{t("/ month")}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">{t("USD or CAD, plus applicable tax")}</p>
            {plus && (
              <p className="mt-2 w-fit rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-800 ring-1 ring-indigo-200">
                {m?.ui.proPlusTexts || `💬 ${t("{n} texts / month · two-way", { n: PRO_PLUS_TEXTS })}`}
              </p>
            )}
            <div className="mt-5">{action(key)}</div>
            {plus && (
              <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-900">
                <CanadaFlag className="mr-1 h-2.5 w-5 rounded-[2px] ring-1 ring-red-200" />{" "}
                {m?.ui.proPlusNote ||
                  t("For grooming businesses in Canada. Texts go to Canadian mobile numbers only. Not included in the {n} free grooms.", { n: FREE_BOOKINGS })}
              </p>
            )}
            {pro && <p className="mt-5 text-sm font-semibold text-slate-900">{m?.ui.everythingInBasic || t("Everything in Basic, plus:")}</p>}
            {plus && <p className="mt-5 text-sm font-semibold text-slate-900">{m?.ui.everythingInPro || t("Everything in Pro, plus:")}</p>}
            {!plus && (
              <div className={pro ? "mt-2" : "mt-5"}>
                <FeatureGroupList features={feats(PET_FEATURES.filter((f) => f.audience === "all" && f.plan === key))} groupText={groupText} />
              </div>
            )}
            {!pro && !plus && <p className="mt-2 text-xs text-slate-500">{m?.ui.tapHint || t("Tap ? to see what's inside each one.")}</p>}
            {plus && (
            <ul className="mt-2 flex flex-col gap-2.5">
              {plan.features.map((f) => (
                <li key={f} className="flex gap-2.5 text-[15px] text-slate-700">
                  <span aria-hidden="true" className="font-bold text-teal-700">
                    ✓
                  </span>
                  <span>
                    {featureTitle(f)}
                  </span>
                </li>
              ))}
            </ul>
            )}
            {pro && (
              <>
                <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <span aria-hidden="true">🚐</span> {m?.ui.forMobile || t("For mobile groomers")}
                </p>
                <div className="mt-2">
                  <FeatureGroupList features={feats(PET_FEATURES.filter((f) => f.audience === "mobile" && f.plan === "pro"))} groupText={groupText} />
                </div>
              </>
            )}
            {(pro || plus) && staffOffered() && (
              <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
                <p className="text-sm font-semibold text-slate-900">
                  {m?.ui.teamBox.title || `👥 ${t("Team: +{price}/month per groomer", { price: staffPriceText() })}`}
                </p>
                <ul className="mt-1.5 space-y-1 text-[13px] text-slate-700">
                  {(m?.ui.teamBox.items.length
                    ? m.ui.teamBox.items
                    : ["Each groomer has their own hours and calendar", "Clients choose a groomer, or “anyone available”", "Day view with a column per groomer"].map((x) => t(x))
                  ).map((x) => (
                    <li key={x}>✓ {x}</li>
                  ))}
                  {plus && m?.ui.teamBox.plusTexts ? (
                    <li>✓ {m.ui.teamBox.plusTexts}</li>
                  ) : (
                    <>
                      {plus && <li>✓ {t("Clients' text replies go to their groomer's phone")}</li>}
                      {plus && (
                        <li>
                          ✓ {t("Optional: groomers reply from their own phone, {reply}/month per groomer instead of {price}", { reply: staffReplyPriceText(), price: staffPriceText() })}
                        </li>
                      )}
                      {plus && <li>✓ {t("More texts each month for every groomer you add")}</li>}
                    </>
                  )}
                </ul>
                <p className="mt-1.5 text-xs text-slate-500">
                  {m?.ui.teamBox.note || t("Working solo? You pay nothing extra. Up to {n} groomers free during the free start.", { n: TRIAL_STAFF_SEATS })}
                </p>
              </div>
            )}
            {pro && (
              <p className="mt-5 rounded-xl bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900">
                {m?.ui.proFreeNote || t("Your first {n} grooms are free, with everything in Pro.", { n: FREE_BOOKINGS })}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
