import Link from "next/link";

import { PET_PLANS, formatPlanPrice, visibleFeatures, type FeatureAudience } from "@/app/lib/petPlans";

/*
 * /pet-grooming landing page: every feature, split into "for mobile
 * groomers" and "for every groomer", each marked Pro where it applies.
 * Reads the same catalogue as the pricing page and emails (app/lib/petPlans.ts).
 */

const COLUMNS: { audience: FeatureAudience; icon: string; title: string; intro: string }[] = [
  {
    audience: "mobile",
    icon: "🚐",
    title: "For mobile groomers",
    intro: "Spend less time driving and more time grooming. On by default; turn it off if you have a salon.",
  },
  {
    audience: "all",
    icon: "🏠",
    title: "For every groomer, salon or mobile",
    intro: "Everything you need to take bookings, keep clients coming back and get paid on time.",
  },
];

export default function PetFeatureColumns({ pricingHref }: { pricingHref: string }) {
  return (
    <section id="features" className="border-t border-slate-200 bg-stone-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-20">
        <div className="flex max-w-2xl flex-col gap-3">
          <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">Everything included</span>
          <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
            Built for mobile groomers. Great for salons too.
          </h2>
          <p className="text-lg text-slate-700">
            Pick what fits your business. Features marked <ProBadge /> are in Pro ({formatPlanPrice(PET_PLANS.pro)}
            /month); everything else is in Basic ({formatPlanPrice(PET_PLANS.basic)}/month). Your first 100 grooms
            are free, with all of it.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {COLUMNS.map((col) => (
            <div
              key={col.audience}
              className={`flex flex-col gap-5 rounded-3xl border bg-white p-7 ${
                col.audience === "mobile" ? "border-teal-600 ring-1 ring-teal-600" : "border-slate-200"
              }`}
            >
              <div>
                <h3 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                  <span aria-hidden="true">{col.icon}</span> {col.title}
                </h3>
                <p className="mt-1 text-base text-slate-600">{col.intro}</p>
              </div>
              <ul className="flex flex-col gap-4">
                {visibleFeatures().filter((f) => f.audience === col.audience).map((f) => (
                  <li key={f.title} className="flex gap-3">
                    <span aria-hidden="true" className="mt-0.5 font-bold text-teal-700">
                      ✓
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">
                        {f.title}
                        {f.plan === "pro" && <ProBadge />}
                        {f.plan === "proplus" && <ProBadge label="Pro Plus" />}
                        {f.isNew && (
                          <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 align-middle text-[11px] font-bold uppercase tracking-wide text-amber-800">
                            New
                          </span>
                        )}
                      </p>
                      <p className="text-[15px] text-slate-600">{f.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="text-center text-sm text-slate-600">
          <Link href={pricingHref} className="font-semibold text-teal-700 underline hover:text-teal-900">
            Compare Basic and Pro
          </Link>
        </p>
      </div>
    </section>
  );
}

function ProBadge({ label = "Pro" }: { label?: string }) {
  return (
    <span className="ml-1.5 rounded-full bg-teal-700 px-2 py-0.5 align-middle text-[11px] font-bold uppercase tracking-wide text-white">
      {label}
    </span>
  );
}
