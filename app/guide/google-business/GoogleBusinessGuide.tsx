import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import JsonLd from "@/components/JsonLd";

/*
 * Server component: the whole guide is in the HTML and ships no JS.
 * Targets the Search Console queries for this page ("add my business
 * to google maps", "how to get my business on google maps", ...).
 * When you change the content, update UPDATED and the FAQ list
 * (it feeds both the page and the FAQPage structured data).
 */

const UPDATED_ISO = "2026-11-28";
const UPDATED_LABEL = "November 2026";
const PAGE_URL = "https://simplebookme.com/guide/google-business";
const OG_IMAGE = "https://simplebookme.com/images/guide/google/og-google-maps.jpg";

const TOC = [
  { id: "quick-answer", label: "Quick answer" },
  { id: "before-you-start", label: "What you need before you start" },
  { id: "steps", label: "Step-by-step: add your business" },
  { id: "phone", label: "Add your business from your phone" },
  { id: "claim", label: "Already on Google Maps? Claim it" },
  { id: "verification", label: "Verification options" },
  { id: "rank", label: "How to show up higher on Google Maps" },
  { id: "problems", label: "Common problems and fixes" },
  { id: "faq", label: "FAQ" },
];

const CHECKLIST = [
  "A Google account (a free Gmail address works)",
  "Your business name exactly as customers see it",
  "Your main business category, e.g. “House cleaning service”",
  "Your address, or the areas you travel to",
  "A phone number or a website (Google asks for at least one)",
  "A few photos of your work, and about 15 minutes",
];

const VERIFICATION = [
  {
    method: "Phone or text",
    how: "Google calls or texts a code to your business phone.",
    time: "Minutes",
  },
  {
    method: "Email",
    how: "A code is sent to your business email address.",
    time: "Minutes",
  },
  {
    method: "Video recording",
    how: "You record a short, continuous video showing your location or tools, signage and proof you manage the business.",
    time: "Usually a few business days for review",
  },
  {
    method: "Live video call",
    how: "You show the same proof to a Google support agent on a call.",
    time: "During the call",
  },
  {
    method: "Postcard",
    how: "A postcard with a code is mailed to your business address.",
    time: "Often up to about 2 weeks",
  },
];

const PROBLEMS = [
  {
    q: "My business doesn't show on Google Maps after I created it",
    a: "Your profile only appears publicly after verification is complete. If you are verified, give it a few days, then search your exact business name on Google Maps. Also check that you are not hiding all location details by mistake.",
  },
  {
    q: "I work from home and don't want my address public",
    a: "Set yourself up as a service-area business: add the cities or areas you serve and leave the address hidden. Google still needs your address for verification, but customers won't see it.",
  },
  {
    q: "Verification failed or my profile was suspended",
    a: "The most common causes are extra keywords in the business name (e.g. “Anna's Nails Best Manicure Vancouver”), using a PO box or virtual office as your address, or video that doesn't clearly show your business. Fix the issue, then request a review from your Business Profile.",
  },
  {
    q: "There is already a listing for my business that I didn't create",
    a: "Search for it on Google Maps, open it and choose the option to claim or manage it (“Own this business?”). If someone else controls it, Google lets you request access from the current owner.",
  },
  {
    q: "The pin is in the wrong place on the map",
    a: "Edit your profile's location and drag the pin to your exact entrance. Changes can take a few days to show.",
  },
];

const FAQ = [
  {
    q: "Is it free to add my business to Google Maps?",
    a: "Yes. A Google Business Profile, which is how businesses appear on Google Maps and Search, is completely free. You never need to pay Google to be listed. Be careful of companies that call and say they charge to “verify” or “rank” your listing.",
  },
  {
    q: "How long does it take for my business to show on Google Maps?",
    a: "Creating the profile takes about 15 minutes. It appears publicly after verification, which takes minutes for phone, text or email, usually a few business days for video, and up to about two weeks for a postcard.",
  },
  {
    q: "Can I put my business on Google Maps without a physical address?",
    a: "Yes. If you travel to customers, such as a mobile hairdresser, cleaner or handyman, choose service areas instead of a storefront address. Your home address stays hidden from customers.",
  },
  {
    q: "Do I need a website to add my business to Google Maps?",
    a: "No. Google asks for either a phone number or a website, so a phone number is enough. A website or booking page does help customers decide, and you can add one later. You can create a free booking website with SimpleBookMe and use it as your website link.",
  },
  {
    q: "Can I add my business to Google Maps from my phone?",
    a: "Yes. In the Google Maps app, tap your profile picture and choose the option to add your business, or open business.google.com in your phone's browser. The steps are the same as on a computer.",
  },
  {
    q: "How do I get my business to show higher on Google Maps?",
    a: "Google ranks local results by relevance, distance and prominence. Choose the most accurate category, complete every section of your profile, add real photos, keep your hours correct, and collect and reply to Google reviews regularly.",
  },
];

function Step({
  n,
  id,
  title,
  children,
  image,
}: {
  n: number;
  id: string;
  title: string;
  children: ReactNode;
  image?: { src: string; alt: string; width: number; height: number; caption: string };
}) {
  return (
    <li id={id} className="scroll-mt-24 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white"
        >
          {n}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-xl font-semibold text-gray-900">
            <span className="sr-only">Step {n}: </span>
            {title}
          </h3>
          <div className="mt-3 space-y-3 leading-relaxed text-gray-700">{children}</div>
        </div>
      </div>
      {image && (
        <figure className="mt-6">
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            sizes="(max-width: 896px) 100vw, 832px"
            className="w-full rounded-xl border border-gray-200"
          />
          <figcaption className="mt-2 text-center text-xs text-gray-500">{image.caption}</figcaption>
        </figure>
      )}
    </li>
  );
}

function Tip({ tone = "tip", children }: { tone?: "tip" | "warn"; children: ReactNode }) {
  const styles =
    tone === "warn"
      ? "border-amber-200 bg-amber-50 text-amber-900"
      : "border-indigo-100 bg-indigo-50 text-indigo-900";
  return (
    <p className={`rounded-xl border px-4 py-3 text-sm leading-6 ${styles}`}>
      <strong>{tone === "warn" ? "Avoid this: " : "Tip: "}</strong>
      {children}
    </p>
  );
}

const linkClass = "font-medium text-indigo-600 underline-offset-2 hover:underline";

export default function GoogleBusinessGuide() {
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: "How to Add Your Business to Google Maps (Free Step-by-Step Guide)",
      description:
        "Add your business to Google Maps for free with a Google Business Profile: create the profile, choose a category, set your address or service area, verify, and rank higher.",
      image: OG_IMAGE,
      datePublished: "2026-02-10",
      dateModified: UPDATED_ISO,
      author: { "@type": "Organization", name: "SimpleBookMe", url: "https://simplebookme.com" },
      publisher: { "@type": "Organization", name: "SimpleBookMe", url: "https://simplebookme.com" },
      mainEntityOfPage: PAGE_URL,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://simplebookme.com" },
        { "@type": "ListItem", position: 2, name: "Business guides", item: "https://simplebookme.com/guide" },
        { "@type": "ListItem", position: 3, name: "Add your business to Google Maps", item: PAGE_URL },
      ],
    },
  ];

  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={schema} />

      {/* HERO */}
      <header className="bg-gradient-to-b from-indigo-50 to-white px-6 pb-12 pt-16 sm:pt-20">
        <div className="mx-auto max-w-4xl">
          <nav aria-label="Breadcrumb" className="text-sm text-gray-500">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/guide" className="text-indigo-600 hover:underline">
                  Business guides
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">Google Maps</li>
            </ol>
          </nav>

          <h1 className="mt-6 text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">
            How to Add Your Business to Google Maps
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-gray-600">
            A free, step-by-step guide for hairdressers, cleaners, nail techs,
            massage therapists, handymen and every other small service business.
            Get on Google Maps, get verified, and start showing up when people
            search for services near them.
          </p>
          <p className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
            <span>
              Updated <time dateTime={UPDATED_ISO}>{UPDATED_LABEL}</time>
            </span>
            <span aria-hidden="true">·</span>
            <span>8 min read</span>
            <span aria-hidden="true">·</span>
            <span>Cost: free</span>
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 pb-24">
        {/* QUICK ANSWER */}
        <section
          id="quick-answer"
          aria-labelledby="quick-answer-title"
          className="scroll-mt-24 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-6 sm:p-8"
        >
          <h2 id="quick-answer-title" className="text-xl font-semibold text-gray-900">
            Quick answer
          </h2>
          <p className="mt-3 leading-relaxed text-gray-700">
            To add your business to Google Maps, create a free{" "}
            <strong>Google Business Profile</strong> at business.google.com and
            verify it. Your business appears on Google Maps and Search once
            verification is complete.
          </p>
          <ol className="mt-4 list-decimal space-y-1.5 pl-6 text-gray-700">
            <li>Go to business.google.com and sign in with a Google account.</li>
            <li>Enter your business name and choose a category.</li>
            <li>Add your address, or the areas you serve.</li>
            <li>Add your phone number and website.</li>
            <li>Verify your business (phone, email, video or postcard).</li>
            <li>Complete your profile with hours, photos and services.</li>
          </ol>
        </section>

        {/* TABLE OF CONTENTS */}
        <nav aria-labelledby="toc-title" className="mt-10 rounded-2xl border border-gray-200 p-6">
          <h2 id="toc-title" className="text-sm font-semibold uppercase tracking-wider text-gray-500">
            In this guide
          </h2>
          <ol className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            {TOC.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className={linkClass}>
                  {item.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* WHY */}
        <section className="mt-14">
          <h2 className="text-2xl font-semibold text-gray-900 md:text-3xl">
            Why getting on Google Maps matters
          </h2>
          <p className="mt-4 leading-relaxed text-gray-700">
            When people search “cleaner near me” or “nail salon in Vancouver”,
            Google shows a map with a short list of businesses at the top. Most
            customers call or book one of those, often without visiting a single
            website. If you are not on Google Maps, you are not on that list.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              ["Be found locally", "Show up in Google Maps and the map results in Search."],
              ["Build trust fast", "Reviews, photos and hours tell customers you're real."],
              ["Get calls and bookings", "Customers can call, message or open your booking link."],
              ["It costs nothing", "A Google Business Profile is free, with no ads required."],
            ].map(([title, text]) => (
              <li key={title} className="rounded-xl border border-gray-200 p-4">
                <p className="font-semibold text-gray-900">{title}</p>
                <p className="mt-1 text-sm text-gray-600">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* CHECKLIST */}
        <section id="before-you-start" className="mt-14 scroll-mt-24">
          <h2 className="text-2xl font-semibold text-gray-900 md:text-3xl">
            What you need before you start
          </h2>
          <ul className="mt-6 space-y-3">
            {CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-3 text-gray-700">
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-emerald-600">
                  <path d="m4 10 4 4 8-8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {item}
              </li>
            ))}
          </ul>
        </section>

        {/* STEPS */}
        <section id="steps" className="mt-14 scroll-mt-24">
          <h2 className="text-2xl font-semibold text-gray-900 md:text-3xl">
            Step-by-step: how to add your business to Google Maps
          </h2>
          <p className="mt-4 leading-relaxed text-gray-700">
            These are the real screens you will see. Google sometimes changes
            the wording slightly, but the order stays the same.
          </p>

          <ol className="mt-8 space-y-6">
            <Step
              n={1}
              id="step-1"
              title="Go to Google Business Profile"
              image={{
                src: "/images/guide/google/step1.webp",
                alt: "Google Business Profile home page with the Start now button",
                width: 1200,
                height: 341,
                caption: "business.google.com: click “Start now” (or “Sign in” if you have an account).",
              }}
            >
              <p>
                Open <strong>business.google.com</strong> and click{" "}
                <strong>Start now</strong>. Sign in with the Google account you
                want to manage the business with. A free Gmail account is fine.
                Use an account you will keep long term, because it will own your
                listing and your reviews.
              </p>
            </Step>

            <Step
              n={2}
              id="step-2"
              title="Choose to create a new profile"
              image={{
                src: "/images/guide/google/step2.webp",
                alt: "Confirm your business screen listing an existing profile and the link This profile is for another business",
                width: 1150,
                height: 760,
                caption: "If an existing profile is shown, pick “This profile is for another business” to add a new one.",
              }}
            >
              <p>
                If your account already manages a profile, Google may show it and
                ask you to confirm. To add a different business, choose{" "}
                <strong>This profile is for another business</strong>. If this
                is your first profile, you go straight to the next step.
              </p>
            </Step>

            <Step
              n={3}
              id="step-3"
              title="Enter your business name and category"
              image={{
                src: "/images/guide/google/step3.webp",
                alt: "Start building your Business Profile form with Business name and Business category fields",
                width: 1200,
                height: 800,
                caption: "Business name and category. You can add more categories later.",
              }}
            >
              <p>
                Type your business name <strong>exactly as customers see it</strong>{" "}
                on your sign, card or Instagram. Then pick the category that best
                describes what you do, for example <em>Hair salon</em>,{" "}
                <em>House cleaning service</em>, <em>Nail salon</em> or{" "}
                <em>Massage therapist</em>.
              </p>
              <Tip tone="warn">
                adding keywords or a city to your name (“Maria&apos;s Cleaning
                Best Cleaners Toronto”). It breaks Google&apos;s rules and is a
                common reason profiles get suspended.
              </Tip>
            </Step>

            <Step
              n={4}
              id="step-4"
              title="Add your location or service area"
              image={{
                src: "/images/guide/google/step4.webp",
                alt: "Where do you serve your customers screen with a search box for service areas",
                width: 1200,
                height: 785,
                caption: "Service areas: add the cities or neighbourhoods you travel to.",
              }}
            >
              <p>
                <strong>Customers come to you</strong> (salon, studio, shop):
                add your full street address so you get a pin on the map.
              </p>
              <p>
                <strong>You go to customers</strong> (mobile hairdresser,
                cleaner, handyman): add the cities or areas you serve. Your home
                address stays hidden from the public.
              </p>
              <Tip>
                PO boxes and virtual offices are not allowed as an address.
                Use a real location where you work, or service areas.
              </Tip>
            </Step>

            <Step
              n={5}
              id="step-5"
              title="Add your phone number and website"
              image={{
                src: "/images/guide/google/step5.webp",
                alt: "Contact details screen with Phone number and Website fields and optional chat",
                width: 1200,
                height: 822,
                caption: "Google needs at least a phone number or a website.",
              }}
            >
              <p>
                Google requires <strong>either a phone number or a website</strong>.
                Add both if you can. A website lets customers see your services
                and prices before they call, and a booking link lets them book
                without calling at all.
              </p>
              <p className="rounded-xl bg-gray-50 p-4 text-sm leading-6">
                No website yet? You can{" "}
                <Link href="/setup" className={linkClass}>
                  create a free booking website
                </Link>{" "}
                in a few minutes and paste its link here. Clients can see your
                services, prices and schedule and send booking requests.
              </p>
            </Step>

            <Step n={6} id="step-6" title="Verify your business">
              <p>
                Google now asks you to prove the business is yours. The options
                you see depend on your business type and country (see{" "}
                <a href="#verification" className={linkClass}>
                  verification options
                </a>{" "}
                below). Your business is not shown on Google Maps until
                verification is complete.
              </p>
            </Step>

            <Step n={7} id="step-7" title="Complete your profile">
              <p>Fill in every section. Complete profiles get more views and calls:</p>
              <ul className="list-disc space-y-1.5 pl-6">
                <li><strong>Hours</strong>, including holiday hours</li>
                <li><strong>Photos</strong>: your logo, your work, your space or van, and you</li>
                <li><strong>Description</strong>: what you do and where, in plain words</li>
                <li><strong>Services and prices</strong></li>
                <li>
                  <strong>Booking link</strong>, so customers can book straight from Google
                </li>
              </ul>
            </Step>

            <Step n={8} id="step-8" title="Get your first Google reviews">
              <p>
                Reviews are one of the biggest factors in who shows up first.
                Ask every happy customer, right after the appointment, while
                they still remember you. Make it easy with a{" "}
                <Link href="/google_review_qr" className={linkClass}>
                  free Google review QR code
                </Link>{" "}
                they can scan, and reply to every review, good or bad.
              </p>
            </Step>
          </ol>
        </section>

        {/* PHONE */}
        <section id="phone" className="mt-14 scroll-mt-24">
          <h2 className="text-2xl font-semibold text-gray-900 md:text-3xl">
            How to add your business to Google Maps from your phone
          </h2>
          <ol className="mt-4 list-decimal space-y-2 pl-6 leading-relaxed text-gray-700">
            <li>Open the Google Maps app and sign in.</li>
            <li>Tap your profile picture in the top corner.</li>
            <li>Choose the option to add your business (or “Your Business Profiles”).</li>
            <li>Follow the same steps as above: name, category, location, contact details, verification.</li>
          </ol>
          <p className="mt-4 leading-relaxed text-gray-700">
            You can also open business.google.com in your phone&apos;s browser.
            Everything works the same way.
          </p>
        </section>

        {/* CLAIM */}
        <section id="claim" className="mt-14 scroll-mt-24">
          <h2 className="text-2xl font-semibold text-gray-900 md:text-3xl">
            Already on Google Maps? Claim your listing
          </h2>
          <p className="mt-4 leading-relaxed text-gray-700">
            Sometimes a business already appears on Google Maps because a
            customer added it. Don&apos;t create a second listing. Search your
            business name on Google Maps, open the listing and choose{" "}
            <strong>Own this business?</strong> or <strong>Claim this business</strong>,
            then verify. Duplicate listings split your reviews and can get
            both removed.
          </p>
        </section>

        {/* VERIFICATION */}
        <section id="verification" className="mt-14 scroll-mt-24">
          <h2 className="text-2xl font-semibold text-gray-900 md:text-3xl">
            Google Business verification options
          </h2>
          <p className="mt-4 leading-relaxed text-gray-700">
            Google chooses which methods to offer you. You may see one or several.
          </p>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-gray-200">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-900">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Method</th>
                  <th scope="col" className="px-4 py-3 font-semibold">How it works</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Typical time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 text-gray-700">
                {VERIFICATION.map((row) => (
                  <tr key={row.method}>
                    <th scope="row" className="px-4 py-3 font-medium text-gray-900">{row.method}</th>
                    <td className="px-4 py-3">{row.how}</td>
                    <td className="px-4 py-3">{row.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            <Tip>
              for video verification, film in one continuous take: your street
              or van, your signage or branded equipment, and something only the
              owner can access (like your tools, cash register or workspace).
            </Tip>
          </div>
        </section>

        {/* RANK */}
        <section id="rank" className="mt-14 scroll-mt-24">
          <h2 className="text-2xl font-semibold text-gray-900 md:text-3xl">
            How to show up higher on Google Maps
          </h2>
          <p className="mt-4 leading-relaxed text-gray-700">
            Google ranks local results on three things: <strong>relevance</strong>{" "}
            (does your profile match the search), <strong>distance</strong> (how
            close you are) and <strong>prominence</strong> (how well known and
            well reviewed you are). You can&apos;t change distance, but you can
            improve the other two:
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              ["Pick precise categories", "Your primary category matters most. Add secondary ones for other services."],
              ["Complete every field", "Hours, services, description, attributes and booking link."],
              ["Add real photos often", "New photos of your work show the profile is active."],
              ["Collect reviews steadily", "A few new reviews every month beats a burst once a year."],
              ["Reply to every review", "It shows customers, and Google, that you're engaged."],
              ["Link a real website", "A website with your services and city backs up your profile."],
            ].map(([title, text]) => (
              <li key={title} className="rounded-xl border border-gray-200 p-4">
                <p className="font-semibold text-gray-900">{title}</p>
                <p className="mt-1 text-sm text-gray-600">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* PROBLEMS */}
        <section id="problems" className="mt-14 scroll-mt-24">
          <h2 className="text-2xl font-semibold text-gray-900 md:text-3xl">
            Common problems and how to fix them
          </h2>
          <div className="mt-6 space-y-3">
            {PROBLEMS.map((item) => (
              <details key={item.q} className="group rounded-xl border border-gray-200 p-4 open:bg-gray-50">
                <summary className="cursor-pointer list-none font-semibold text-gray-900 marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {item.q}
                    <span aria-hidden="true" className="text-indigo-600 transition group-open:rotate-45">+</span>
                  </span>
                </summary>
                <p className="mt-3 leading-relaxed text-gray-700">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mt-16 rounded-3xl bg-gradient-to-br from-indigo-700 to-indigo-500 p-8 text-center text-white sm:p-12">
          <h2 className="text-2xl font-bold md:text-3xl">
            Got customers finding you on Google? Let them book.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-indigo-100">
            Add a booking link to your Google profile so customers can see your
            services, prices and schedule and request a time, without calling.
            SimpleBookMe booking websites are free.
          </p>
          <Link
            href="/setup"
            className="mt-8 inline-block rounded-xl bg-white px-8 py-3 font-semibold text-indigo-700 transition hover:bg-indigo-50"
          >
            Create your free booking website
          </Link>
        </section>

        {/* FAQ */}
        <section id="faq" className="mt-16 scroll-mt-24">
          <h2 className="text-2xl font-semibold text-gray-900 md:text-3xl">
            Frequently asked questions
          </h2>
          <dl className="mt-6 divide-y divide-gray-200 border-y border-gray-200">
            {FAQ.map((item) => (
              <div key={item.q} className="py-5">
                <dt className="font-semibold text-gray-900">{item.q}</dt>
                <dd className="mt-2 leading-relaxed text-gray-700">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* RELATED */}
        <section className="mt-16">
          <h2 className="text-xl font-semibold text-gray-900">Keep setting up your business</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-3">
            {[
              ["/guide/business-email", "Create a business email", "Look professional with an email at your own name."],
              ["/guide/getting-first-clients", "Get your first clients", "Simple ways to land your first bookings."],
              ["/google_review_qr", "Google review QR code", "Free QR code that opens your review page."],
            ].map(([href, title, text]) => (
              <li key={href}>
                <Link
                  href={href}
                  className="block h-full rounded-xl border border-gray-200 p-5 transition hover:border-indigo-300 hover:shadow-sm"
                >
                  <p className="font-semibold text-gray-900">{title}</p>
                  <p className="mt-1 text-sm text-gray-600">{text}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
