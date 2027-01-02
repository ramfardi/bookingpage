import type { Metadata } from "next";
import Link from "next/link";

import JsonLd from "@/components/JsonLd";
import PetComparison, { COMPARED_ON } from "@/components/pet/marketing/PetComparison";
import { compareLanguages } from "@/app/lib/comparisons";
import { breadcrumbSchema } from "@/app/lib/petSchema";
import { INDUSTRIES, pricingHref, setupHref } from "@/app/lib/industries";
import { FREE_BOOKINGS, PET_PLANS, formatPlanPrice } from "@/app/lib/petPlans";

/*
 * /pet-grooming/compare: SimpleBookMe Pro vs MoeGo, DaySmart Pet and Gingr
 * (the same table as on /pet-grooming, components/pet/marketing/PetComparison),
 * with its own title, description and FAQ for searches like "MoeGo
 * alternative". English only.
 */

const PAGE_URL = "https://simplebookme.com/pet-grooming/compare";
const TITLE = "SimpleBookMe vs MoeGo, DaySmart Pet & Gingr | Grooming Software";
const DESCRIPTION =
  "Pet grooming software compared: price, free start, texting, route optimization, commissions and accounting. SimpleBookMe vs MoeGo, DaySmart Pet and Gingr.";
const OG = "https://simplebookme.com/images/pet/og-pet-grooming.jpg";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "moego alternative",
    "daysmart pet alternative",
    "gingr alternative",
    "moego vs daysmart pet",
    "pet grooming software comparison",
    "cheap dog grooming software",
    "affordable grooming software",
    "best dog grooming software for small business",
  ],
  alternates: { canonical: PAGE_URL, languages: compareLanguages() },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: "SimpleBookMe",
    type: "website",
    images: [{ url: OG, width: 1200, height: 630, alt: "SimpleBookMe compared with other grooming software" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [OG] },
  robots: { index: true, follow: true },
};

const industry = INDUSTRIES["pet-grooming"];
const pro = formatPlanPrice(PET_PLANS.pro);
const basic = formatPlanPrice(PET_PLANS.basic);

const FAQ = [
  {
    q: "Is SimpleBookMe cheaper than MoeGo, DaySmart Pet and Gingr?",
    a: `Yes. Pro is ${pro} a month and Basic ${basic}, with no fee per booking, and your first ${FREE_BOOKINGS} bookings are free with no card. The entry plans of the others that fit a grooming business cost several times more.`,
  },
  {
    q: "What do the others have that SimpleBookMe doesn't?",
    a: "A native phone app (SimpleBookMe works in your phone's browser and can be added to your home screen), a built-in card terminal, a QuickBooks connection, daycare and boarding, and text reminders outside Canada (SimpleBookMe texts are Canada only; emails work everywhere).",
  },
  {
    q: "What does SimpleBookMe do that they charge extra for, or don't list?",
    a: "Route optimization where clients accept the new time in one tap, commissions where a new rate never changes past pay, expenses and real profit with a tax set-aside, a sales tax report, and a year-end file for your accountant, all in Pro.",
  },
  {
    q: "Who is SimpleBookMe best for?",
    a: "Solo, mobile and home-based groomers and small salons who want online booking, reminders and their own grooming website without paying for a big platform. If you run daycare or boarding, a tool like Gingr fits better.",
  },
  {
    q: "How up to date is this comparison?",
    a: `It's based on each company's public website, pricing and reviews as of ${COMPARED_ON}. Prices and features change: if something is out of date, email support@simplebookme.com and we'll fix it.`,
  },
];

export default function Page() {
  return (
    <main className="bg-stone-50 text-slate-900">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Dog grooming software", path: "/pet-grooming" },
          { name: "Compare", path: "/pet-grooming/compare" },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />

      <section className="mx-auto max-w-3xl px-6 pb-4 pt-12 text-center md:pt-16">
        <Link href="/pet-grooming" className="text-sm font-semibold text-teal-700 hover:underline">
          ← Pet grooming software
        </Link>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-balance md:text-5xl">Pet grooming software, compared honestly</h1>
        <p className="mt-4 text-lg text-slate-700">
          Looking for a MoeGo, DaySmart Pet or Gingr alternative? Here&apos;s what each one includes, what costs extra, and where the others do more.
        </p>
      </section>

      <PetComparison pricingHref={pricingHref(industry)} setupHref={setupHref(industry)} />

      <section className="border-t border-slate-200 bg-stone-50">
        <div className="mx-auto max-w-3xl px-6 py-16">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Questions about switching</h2>
          <div className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {FAQ.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="cursor-pointer list-none font-semibold text-slate-900 marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {f.q}
                    <span aria-hidden="true" className="text-slate-400 transition group-open:rotate-45">
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-3 text-slate-700">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-center text-slate-600">
            See every feature on the{" "}
            <Link href={pricingHref(industry)} className="font-semibold text-teal-700 underline">
              pricing page
            </Link>{" "}
            or read about{" "}
            <Link href="/pet-grooming/features/route-optimization" className="font-semibold text-teal-700 underline">
              route optimization
            </Link>{" "}
            and{" "}
            <Link href="/pet-grooming/features/accounting" className="font-semibold text-teal-700 underline">
              accounting
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
