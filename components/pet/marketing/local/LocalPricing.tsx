import Link from "next/link";

import JsonLd from "@/components/JsonLd";
import CanadaFlag from "@/components/CanadaFlag";
import FeatureGroupList from "@/components/pet/FeatureGroupList";
import { PET_PLANS, formatPlanPrice } from "@/app/lib/petPlans";
import { staffOffered } from "@/app/lib/staff";
import { localPetFeatures, localPlanKeys, siteHome, siteSetup, type MarketingSite } from "@/app/lib/marketing";

/*
 * Pricing page of a translated pet grooming site (/fr/toilettage/tarifs,
 * /es/estetica-canina/precios). Same plans and prices as /pet-grooming/pricing.
 */
export default function LocalPricing({ site }: { site: MarketingSite }) {
  const t = site.ui;
  const features = localPetFeatures(site);
  const setup = siteSetup(site);
  const keys = localPlanKeys(site);

  return (
    <div lang={site.htmlLang} dir={site.dir} className="bg-stone-50 text-slate-900 text-[17px] leading-relaxed">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          inLanguage: site.htmlLang,
          mainEntity: site.pricingFaq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />

      <section className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-6 pb-12 pt-12 text-center md:pt-16">
        <h1 className="text-4xl font-extrabold tracking-tight text-balance md:text-5xl">{t.pricingH1}</h1>
        <p className="max-w-xl text-lg text-slate-700">{t.pricingIntro}</p>
        <p className="text-[15px] font-medium text-slate-700">✓ {t.createNote}</p>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-20">
        <div className={`grid gap-5 ${keys.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          {keys.map((key) => {
            const plan = PET_PLANS[key];
            const pro = key === "pro";
            const plus = key === "proplus";
            return (
              <div
                key={key}
                className={`relative flex flex-col rounded-3xl border bg-white p-7 ${
                  pro ? "border-teal-600 shadow-[0_24px_48px_-24px_rgba(15,118,110,0.45)] ring-1 ring-teal-600" : "border-slate-200"
                }`}
              >
                {pro && (
                  <span className="absolute -top-3 start-6 rounded-full bg-teal-700 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                    {t.mostPopular}
                  </span>
                )}
                <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold text-slate-900">
                  {plan.name}
                  {plus && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700 ring-1 ring-red-200">
                      <CanadaFlag className="h-2.5 w-5 rounded-[2px] ring-1 ring-red-200" /> {t.proPlusCanada}
                    </span>
                  )}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{t.planTaglines[key]}</p>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <bdi dir="ltr" className="text-5xl font-extrabold tracking-tight text-slate-900">{formatPlanPrice(plan)}</bdi>
                  <span className="text-slate-600">{t.perMonth}</span>
                </div>
                {site.localApprox && <p className="mt-1 text-sm font-medium text-slate-700">{site.localApprox(plan.monthlyPrice)}</p>}
                <p className="mt-1 text-xs text-slate-500">{t.currency}</p>
                {plus && (
                  <p className="mt-2 w-fit rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-800 ring-1 ring-indigo-200">
                    {t.proPlusTexts}
                  </p>
                )}
                <Link
                  href={plus ? `${setup}&plan=proplus` : setup}
                  className={`mt-5 block rounded-xl px-6 py-4 text-center font-semibold transition ${
                    pro ? "bg-teal-700 text-white hover:bg-teal-800" : "border border-teal-700 text-teal-700 hover:bg-teal-50"
                  }`}
                >
                  {plus ? t.proPlusButton : t.startFreeButton}
                </Link>
                {plus && (
                  <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-900">
                    <CanadaFlag className="me-1 h-2.5 w-5 rounded-[2px] ring-1 ring-red-200" /> {t.proPlusNote}
                  </p>
                )}
                {pro && <p className="mt-5 text-sm font-semibold text-slate-900">{t.everythingInBasic}</p>}
                {plus && <p className="mt-5 text-sm font-semibold text-slate-900">{t.everythingInPro}</p>}
                <div className={pro || plus ? "mt-2" : "mt-5"}>
                  <FeatureGroupList features={features.filter((f) => f.plan === key && (plus || f.audience === "all"))} groupText={site.groups} toggleText={t.groupToggle} />
                </div>
                {key === "basic" && <p className="mt-2 text-xs text-slate-500">{t.tapHint}</p>}
                {pro && (
                  <>
                    <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <span aria-hidden="true">🚐</span> {t.forMobile}
                    </p>
                    <div className="mt-2">
                      <FeatureGroupList features={features.filter((f) => f.audience === "mobile" && f.plan === "pro")} groupText={site.groups} toggleText={t.groupToggle} />
                    </div>
                  </>
                )}
                {(pro || plus) && staffOffered() && (
                  <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
                    <p className="text-sm font-semibold text-slate-900">{t.teamBox.title}</p>
                    <ul className="mt-1.5 space-y-1 text-[13px] text-slate-700">
                      {t.teamBox.items.map((item) => (
                        <li key={item}>✓ {item}</li>
                      ))}
                      {plus && <li>✓ {t.teamBox.plusTexts}</li>}
                    </ul>
                    <p className="mt-1.5 text-xs text-slate-500">{t.teamBox.note}</p>
                  </div>
                )}
                {pro && <p className="mt-5 rounded-xl bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900">{t.proFreeNote}</p>}
              </div>
            );
          })}
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">
          {t.pricingFooter}{" "}
          <Link href={siteHome(site)} className="underline text-teal-700 hover:text-teal-900">
            {t.howItWorks}
          </Link>
        </p>
      </section>

      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-20">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">{t.faqH2}</h2>
          {site.pricingFaq.map((item, i) => (
            <div key={item.q} className={`flex flex-col gap-1.5 ${i < site.pricingFaq.length - 1 ? "border-b border-slate-200 pb-5" : ""}`}>
              <h3 className="text-lg font-semibold">{item.q}</h3>
              <p className="text-base text-slate-600">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-6 py-20 text-center">
          <h2 className="max-w-[18ch] text-3xl font-bold leading-tight tracking-tight text-balance md:text-5xl">{site.landing.cta}</h2>
          <Link href={setup} className="rounded-xl bg-white px-6 py-4 font-semibold text-slate-900 transition hover:bg-slate-100">
            {t.createPage}
          </Link>
          <span className="text-[15px] text-slate-300">{t.createNote}</span>
        </div>
      </section>
    </div>
  );
}
