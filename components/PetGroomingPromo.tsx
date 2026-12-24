import Link from "next/link";

import FeatureIcon from "@/components/pet/marketing/FeatureIcon";
import { PET_FEATURE_PAGES, featureHref } from "@/app/lib/petFeaturePages";
import { FREE_BOOKINGS, PET_PLANS, formatPlanPrice } from "@/app/lib/petPlans";

/*
 * Pet grooming row on the simplebookme.com landing page: a screenshot of a
 * real grooming site next to the six headline features, each linking to its
 * feature page, plus links to /pet-grooming and its pricing.
 */
export default function PetGroomingPromo() {
  return (
    <section className="border-b bg-gradient-to-b from-teal-50/70 to-white py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-[1.05fr_1fr]">
        <div className="min-w-0">
          <span className="inline-flex rounded-full bg-teal-100 px-4 py-1 text-sm font-semibold text-teal-800">
            🐾 For dog groomers
          </span>
          <h2 className="mt-5 text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">
            Pet grooming software, built for groomers
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-gray-600">
            A grooming website with online booking, route planning for mobile groomers, payments, client and pet history,
            and reminders, all in one place. Your first {FREE_BOOKINGS} grooms are free (no card, no login),
            then from {formatPlanPrice(PET_PLANS.basic)}/month.
          </p>

          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {PET_FEATURE_PAGES.map((f) => (
              <li key={f.slug}>
                <Link
                  href={featureHref(f.slug)}
                  className="group flex h-full items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm transition hover:border-teal-300 hover:shadow-md"
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${f.color}`}>
                    <FeatureIcon icon={f.icon} className="h-5 w-5" />
                  </span>
                  <span className="text-sm font-semibold leading-snug text-gray-900 group-hover:text-teal-800">{f.title}</span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/pet-grooming"
              className="rounded-2xl bg-teal-700 px-7 py-3.5 font-semibold text-white shadow-lg transition hover:bg-teal-800"
            >
              See pet grooming software →
            </Link>
            <Link
              href="/pet-grooming/pricing"
              className="rounded-2xl border border-gray-300 bg-white px-7 py-3.5 font-semibold text-gray-900 transition hover:border-teal-300 hover:bg-teal-50"
            >
              Grooming plans &amp; pricing
            </Link>
          </div>
        </div>

        <Link href="/pet-grooming" className="relative block min-w-0">
          <div className="absolute inset-0 rounded-full bg-teal-200 opacity-30 blur-3xl" />
          <div className="relative overflow-hidden rounded-3xl border border-white/60 bg-white shadow-2xl">
            <img
              src="/images/pet/features/grooming-website-hero.webp"
              alt="A mobile dog grooming website made with SimpleBookMe"
              width={1600}
              height={958}
              loading="lazy"
              decoding="async"
              className="w-full object-cover"
            />
          </div>
        </Link>
      </div>
    </section>
  );
}
