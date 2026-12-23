import Link from "next/link";

import FeatureIcon from "@/components/pet/marketing/FeatureIcon";
import { PET_FEATURE_PAGES, featureHref, type PetFeaturePage } from "@/app/lib/petFeaturePages";

/*
 * /pet-grooming: the six headline features as cards, then "For mobile
 * groomers" (route optimization, offline mode), each with a "Learn more"
 * link to its own page.
 */

const MAIN = PET_FEATURE_PAGES.filter((f) => !f.group);
const MOBILE = PET_FEATURE_PAGES.filter((f) => f.group === "mobile");

export function FeatureCard({ f, compact = false }: { f: PetFeaturePage; compact?: boolean }) {
  return (
    <Link
      href={featureHref(f.slug)}
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
    >
      {f.isNew && (
        <span className="absolute right-0 top-0 rounded-bl-2xl bg-violet-600 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
          New
        </span>
      )}
      <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-lg ${f.color}`}>
        <FeatureIcon icon={f.icon} />
      </span>
      <span className={`mt-6 w-fit rounded-full px-3 py-1 text-sm font-medium ${f.chipClass}`}>{f.chip}</span>
      <h3 className="mt-3 text-xl font-bold tracking-tight text-slate-900 md:text-2xl">{f.title}</h3>
      {!compact && <p className="mt-3 text-[16px] leading-7 text-slate-600">{f.card}</p>}
      <span className="mt-auto inline-flex items-center gap-1.5 pt-5 font-semibold text-slate-900">
        Learn more
        <span aria-hidden="true" className="transition group-hover:translate-x-1">
          →
        </span>
      </span>
    </Link>
  );
}

export default function PetFeatureCards() {
  return (
    <section id="top-features" className="border-t border-slate-200 bg-gradient-to-b from-white to-stone-50">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">Why groomers switch</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-balance md:text-4xl">
            Everything you need to run your grooming business
          </h2>
          <p className="mt-3 text-lg text-slate-600">
            From the first booking to the last invoice, built for how groomers really work.
          </p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {MAIN.map((f) => (
            <FeatureCard key={f.slug} f={f} />
          ))}
        </div>

        {/* For mobile groomers */}
        <div id="mobile-groomers" className="mt-20 rounded-[2rem] bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 px-6 py-14 text-white sm:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-semibold uppercase tracking-widest text-sky-300">🚐 For mobile groomers</span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-balance md:text-4xl">Less driving, and a day that works without signal</h2>
            <p className="mt-3 text-lg text-slate-300">
              Save fuel with a shorter route, and keep every address, phone number and pet note on your phone, even in dead zones.
            </p>
          </div>
          <div className="mx-auto mt-10 grid max-w-4xl gap-6 sm:grid-cols-2">
            {MOBILE.map((f) => (
              <FeatureCard key={f.slug} f={f} />
            ))}
          </div>
          <p className="mt-8 text-center text-slate-300">
            Also for mobile groomers: zone days, drive time between visits, travel fees by distance and the free{" "}
            <Link href="/pet-grooming/mobile-grooming-travel-fee-calculator" className="font-semibold text-sky-300 underline hover:text-white">
              travel fee calculator
            </Link>
            .
          </p>
        </div>
        <p className="mt-10 text-center text-slate-600">
          Growing your business? Try our{" "}
          <Link href="/pet-grooming/tools" className="font-semibold text-teal-700 underline hover:text-teal-900">
            free tools for groomers
          </Link>
          : review QR codes, Instagram booking links, flyers and more.
        </p>
      </div>
    </section>
  );
}
