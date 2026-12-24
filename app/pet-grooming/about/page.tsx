import type { Metadata } from "next";
import Image from "next/image";
import { pageLanguages } from "@/app/lib/marketing";
import Link from "next/link";

import JsonLd from "@/components/JsonLd";
import { breadcrumbSchema } from "@/app/lib/petSchema";
import { INDUSTRIES, pricingHref, setupHref } from "@/app/lib/industries";
import { CREATE_NOTE } from "@/app/lib/petFeaturePages";
import { FREE_BOOKINGS, PET_PLANS, formatPlanPrice } from "@/app/lib/petPlans";

/*
 * /pet-grooming/about: who SimpleBookMe for groomers is for, what it
 * believes and who builds it. The menu's About link comes here from the
 * pet grooming pages (Industry.aboutPage).
 */

const PAGE_URL = "https://simplebookme.com/pet-grooming/about";
const TITLE = "About SimpleBookMe for Pet Groomers | Made in Vancouver";
const DESCRIPTION =
  "Grooming software built for solo, mobile and home-based groomers: fair prices, no commission, route planning and offline mode. Made in Vancouver, BC.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL, languages: pageLanguages("about") },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: "SimpleBookMe",
    type: "website",
    images: [{ url: "https://simplebookme.com/images/pet/og-pet-grooming.jpg", width: 1200, height: 630, alt: "SimpleBookMe for pet groomers" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["https://simplebookme.com/images/pet/og-pet-grooming.jpg"] },
  robots: { index: true, follow: true },
};

const industry = INDUSTRIES["pet-grooming"];

const VALUES = [
  {
    icon: "💸",
    title: "Fair, simple prices",
    text: `Plans from ${formatPlanPrice(PET_PLANS.basic)} a month, no commission on your bookings, no contract. Your first ${FREE_BOOKINGS} grooms are free, with no card and no login.`,
  },
  {
    icon: "🚐",
    title: "Built for the van, too",
    text: "Route planning, travel fees by distance, zone days and your day saved on your phone for places with no signal. Salons get everything else.",
  },
  {
    icon: "🔒",
    title: "Your clients stay yours",
    text: "Client and pet details are private to you, never shown on public pages. The day saved for offline use is encrypted with your own PIN.",
  },
  {
    icon: "🤝",
    title: "Real people, quick answers",
    text: "Write to support and you hear back from the person who builds SimpleBookMe, not a ticket bot.",
  },
];

const FACTS = [
  { value: `${FREE_BOOKINGS}`, label: "grooms free to start" },
  { value: formatPlanPrice(PET_PLANS.basic), label: "a month, from" },
  { value: "0%", label: "commission on bookings" },
  { value: "1", label: "link for your bio, texts and QR code" },
];

export default function PetGroomingAboutPage() {
  return (
    <div className="bg-white text-slate-900">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Dog grooming software", path: "/pet-grooming" },
          { name: "About", path: "/pet-grooming/about" },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: TITLE,
          description: DESCRIPTION,
          url: PAGE_URL,
          about: { "@type": "Organization", name: "SimpleBookMe", url: "https://simplebookme.com", email: "support@simplebookme.com", address: { "@type": "PostalAddress", addressLocality: "Vancouver", addressRegion: "BC", addressCountry: "CA" } },
        }}
      />

      {/* ============ HERO ============ */}
      <section className="mx-auto flex max-w-6xl flex-col-reverse items-center gap-12 px-6 pb-20 pt-12 md:flex-row md:pt-16">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">About us</span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-balance md:text-5xl">
            Grooming software that works the way groomers do
          </h1>
          <p className="max-w-xl text-xl text-slate-700 text-pretty">
            SimpleBookMe gives independent groomers a booking website, a calendar that knows how long each groom takes, and
            everything after the booking: reminders, pet history, payments and, for mobile groomers, the route.
          </p>
          <p className="max-w-xl text-lg text-slate-600 text-pretty">
            It&apos;s made for the people doing the grooming: solo groomers, home studios, small salons and vans on the road.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link href={setupHref(industry)} className="rounded-xl bg-teal-700 px-6 py-4 font-semibold text-white transition hover:bg-teal-800">
              Start free: {FREE_BOOKINGS} grooms on us
            </Link>
            <Link
              href={industry.path}
              className="rounded-xl border border-slate-300 bg-white px-5 py-4 font-semibold text-slate-900 transition hover:border-slate-400"
            >
              See the features
            </Link>
          </div>
        </div>

        <div className="relative w-full max-w-sm shrink-0 md:max-w-md">
          <div aria-hidden="true" className="absolute -inset-4 -z-0 rotate-3 rounded-[2.5rem] bg-teal-100" />
          <Image
            src="/images/pet/about-groomer.webp"
            alt="A groomer trims a fluffy white puppy's face with scissors"
            width={1000}
            height={1500}
            priority
            sizes="(min-width: 768px) 28rem, 90vw"
            className="relative aspect-[4/5] w-full rounded-[2rem] object-cover object-[50%_35%] shadow-[0_30px_60px_-30px_rgba(15,23,42,0.55)]"
          />
          <div className="absolute -bottom-5 -left-4 rounded-2xl bg-white px-4 py-3 shadow-lg ring-1 ring-slate-200 md:-left-8">
            <p className="text-sm font-bold text-slate-900">🐾 Made for groomers</p>
            <p className="text-xs text-slate-600">Built in Vancouver, BC</p>
          </div>
        </div>
      </section>

      {/* ============ WHY ============ */}
      <section className="border-t border-slate-200 bg-stone-50">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[1fr_1.4fr]">
          <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">Why we built it</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-slate-700">
            <p>
              A lot of grooming software is made for big salons with a front desk. If you groom on your own, you end up paying
              for staff seats and features you&apos;ll never open, while the things you need on a busy day are buried three
              menus deep.
            </p>
            <p>
              We started from the other end: one groomer, a full day, a phone in an apron pocket. Clients should book real open
              times for services you actually take. Reminders should go out without you thinking about them. And if you drive,
              your day should be in a sensible order, with travel fees that cover the trip.
            </p>
            <p>
              Everything else is kept simple on purpose: one plan to start, one link to share, and a price a one-person
              business doesn&apos;t have to think twice about.
            </p>
          </div>
        </div>
      </section>

      {/* ============ VALUES ============ */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="flex max-w-2xl flex-col gap-3">
          <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">What we believe</span>
          <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">Four promises to every groomer</h2>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {VALUES.map((v) => (
            <div key={v.title} className="flex gap-4 rounded-3xl border border-slate-200 bg-white p-6">
              <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-2xl">
                {v.icon}
              </span>
              <div>
                <h3 className="text-lg font-semibold">{v.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-slate-600">{v.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============ FACTS ============ */}
      <section className="bg-teal-900 text-white">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-6 py-14 md:grid-cols-4">
          {FACTS.map((f) => (
            <div key={f.label} className="flex flex-col gap-1">
              <dt className="order-2 text-sm text-teal-100">{f.label}</dt>
              <dd className="order-1 text-4xl font-extrabold tracking-tight">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ============ WHO ============ */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-10 rounded-3xl border border-slate-200 bg-stone-50 p-8 md:grid-cols-[auto_1fr] md:p-12">
          <span aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white text-4xl shadow-sm ring-1 ring-slate-200">
            👋
          </span>
          <div className="flex flex-col gap-4">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Who&apos;s behind SimpleBookMe</h2>
            <p className="text-lg leading-relaxed text-slate-700">
              SimpleBookMe is built in Vancouver, British Columbia, by a software engineer with more than 15 years of
              experience. It&apos;s built to be worth its price to the groomers who use it, and nothing else.
            </p>
            <p className="text-lg leading-relaxed text-slate-700">
              Have an idea, a question, or something that annoys you on a busy day? Email{" "}
              <a href="mailto:support@simplebookme.com" className="font-semibold text-teal-700 underline hover:text-teal-900">
                support@simplebookme.com
              </a>
              . Every message is read.
            </p>
          </div>
        </div>
      </section>

      {/* ============ CTA ============ */}
      <section className="border-t border-slate-200 bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-6 py-16 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-white">Try it on your next {FREE_BOOKINGS} grooms</h2>
            <p className="mt-2 text-slate-300">{CREATE_NOTE}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href={setupHref(industry)} className="rounded-xl bg-white px-6 py-4 font-semibold text-slate-900 transition hover:bg-slate-100">
              Create your booking page
            </Link>
            <Link href={pricingHref(industry)} className="rounded-xl border border-slate-600 px-5 py-4 font-semibold text-white transition hover:border-slate-400">
              See pricing
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
