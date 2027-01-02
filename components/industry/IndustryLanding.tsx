import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import LandingBeforeAfter from "@/components/LandingBeforeAfter";
import PetFeatureColumns from "@/components/industry/PetFeatureColumns";
import PetComparison from "@/components/pet/marketing/PetComparison";
import { COMPARE_PAGES, COMPARISON_EN, COMPARISON_ES, COMPARISON_FR } from "@/app/lib/comparisons";
import PetFeatureCards from "@/components/pet/marketing/PetFeatureCards";
import { CREATE_NOTE } from "@/app/lib/petFeaturePages";
import { sitePricing, siteSetup, type MarketingSite } from "@/app/lib/marketing";
import { petBreadcrumb, petSoftwareSchema } from "@/app/lib/petSchema";
import {
  freeOffer,
  planSummary,
  pricingHref,
  setupHref,
  type Industry,
  type IndustryAccent,
} from "@/app/lib/industries";
import type {
  IndustryLandingContent,
  MockupVisual,
  SpotlightPreview,
} from "@/app/lib/industryLandingContent";

/*
 * Shared layout for the industry landing pages (/detailing,
 * /pet-grooming, /photographers). Server component: the whole page is
 * in the HTML. The site navbar and footer come from app/layout.tsx.
 */

const CONTAINER = "mx-auto max-w-6xl px-6";

export default function IndustryLanding({
  industry,
  content,
  site,
}: {
  industry: Industry;
  content: IndustryLandingContent;
  site?: MarketingSite; // a translated pet grooming site (app/lib/marketing)
}) {
  const { accent, plan } = industry;
  const setup = site ? siteSetup(site) : setupHref(industry);
  const pricing = site ? sitePricing(site) : pricingHref(industry);
  const trialChip = freeOffer(plan);
  const isPet = industry.slug === "pet-grooming";
  const createNote = site ? site.ui.createNote : CREATE_NOTE;
  // "How we compare" table (English and Spanish pet sites); it replaces the spotlight row there.
  const comparison = isPet ? (!site ? COMPARISON_EN : site.id === "es-MX" ? COMPARISON_ES : site.id === "fr-CA" ? COMPARISON_FR : null) : null;
  const compareHref = COMPARE_PAGES[comparison?.lang ?? "en"];

  const faqItems = [
    ...content.faq.items,
    site
      ? { q: site.ui.costQ, a: site.ui.costA }
      : {
          q: "What does it cost?",
          a: `${planSummary(plan)}. No contract, cancel anytime.`,
        },
  ];

  return (
    <div className="bg-stone-50 text-slate-900 text-[17px] leading-relaxed">
      {isPet && !site && <JsonLd data={petSoftwareSchema()} />}
      {isPet && !site && <JsonLd data={petBreadcrumb()} />}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqItems.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }}
      />

      {/* ================= HERO ================= */}
      <section
        className={`${CONTAINER} flex flex-wrap items-center gap-14 pb-20 pt-12 md:pt-16`}
      >
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-5">
          {isPet && (
            <span className="w-fit rounded-full bg-amber-100 px-4 py-1.5 text-sm font-bold text-amber-900 ring-1 ring-amber-300">
              {site ? site.ui.freeBadge : `🎉 ${trialChip} · no card, no login`}
            </span>
          )}
          <span
            className={`text-sm font-semibold uppercase tracking-widest ${accent.text}`}
          >
            {content.eyebrow}
          </span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-balance md:text-6xl md:leading-[1.04]">
            {content.h1}
          </h1>
          <p className="max-w-[34ch] text-xl text-slate-700 text-pretty">
            {content.intro}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href={setup}
              className={`rounded-xl px-6 py-4 font-semibold text-white transition ${accent.bg} ${accent.bgHover}`}
            >
              {site ? site.ui.startFree : isPet ? "Start free: 100 grooms on us" : "Create your free booking page"}
            </Link>
            <a
              href={isPet ? "#top-features" : "#how"}
              className="rounded-xl border border-slate-300 bg-white px-5 py-4 font-semibold text-slate-900 transition hover:border-slate-400"
            >
              {site ? site.ui.seeFeatures : isPet ? "See the features" : "How it works"}
            </a>
          </div>
          {isPet && <p className="-mt-1 text-[15px] font-medium text-slate-700">✓ {createNote}</p>}
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-slate-600">
            {!isPet && <span>{trialChip}</span>}
            {content.chips.map((chip) => (
              <span key={chip}>{chip}</span>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-[1_1_400px] justify-center">
          {content.heroBeforeAfter ? (
            <figure className="flex w-full max-w-[320px] flex-col gap-3 lg:max-w-[400px]">
              <LandingBeforeAfter
                beforeImage={content.heroBeforeAfter.before}
                afterImage={content.heroBeforeAfter.after}
                beforeAlt={content.heroBeforeAfter.beforeAlt}
                afterAlt={content.heroBeforeAfter.afterAlt}
                beforeLabel={content.heroBeforeAfter.labels?.before}
                afterLabel={content.heroBeforeAfter.labels?.after}
                aspectClass="aspect-[2/3]"
                priority
                hint
              />
              {content.heroBeforeAfter.caption && (
                <figcaption className="text-center text-sm text-slate-500">
                  {content.heroBeforeAfter.caption}
                </figcaption>
              )}
            </figure>
          ) : (
            content.mockup && (
              <BookingMockup accent={accent} mockup={content.mockup} />
            )
          )}
        </div>
      </section>

      {/* Pet grooming: six headline features, each with its own page */}
      {isPet && <PetFeatureCards site={site} />}

      {/* ================= INDUSTRY-ONLY FEATURES ================= */}
      {/* English and Spanish pet grooming pages: replaced by the comparison table below. */}
      {content.spotlight && !comparison && (
        <Spotlight accent={accent} spotlight={content.spotlight} site={site} />
      )}

      {/* Pet grooming: all features, mobile vs every groomer (app/lib/petPlans.ts) */}
      {industry.slug === "pet-grooming" && <PetFeatureColumns pricingHref={pricing} site={site} />}

      {/* SimpleBookMe Pro vs MoeGo, DaySmart Pet and Gingr (English) / AgendaPro, EasyWeek and Gespet (Spanish) */}
      {comparison && <PetComparison data={comparison} pricingHref={pricing} setupHref={setup} fullPageHref={compareHref} />}

      {/* ================= WHY ================= */}
      <section className="border-y border-slate-200 bg-white">
        <div className={`${CONTAINER} flex flex-col gap-10 py-20`}>
          <div className="flex max-w-2xl flex-col gap-3">
            <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
              {content.why.h2}
            </h2>
            <p className="text-lg text-slate-700">{content.why.intro}</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {content.why.cards.map((card) => (
              <div
                key={card.title}
                className="flex flex-col gap-2 rounded-2xl border border-slate-200 p-6"
              >
                <h3 className="text-lg font-semibold">{card.title}</h3>
                <p className="text-base text-slate-600">{card.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= HOW ================= */}
      <section
        id="how"
        className={`${CONTAINER} flex scroll-mt-20 flex-col gap-10 py-20`}
      >
        <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
          {content.how.h2}
        </h2>
        <div className="grid gap-7 md:grid-cols-3">
          {content.how.steps.map((step, i) => (
            <div key={step.title} className="flex flex-col gap-2.5">
              <span
                className={`text-5xl font-extrabold leading-none ${accent.text}`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="text-xl font-semibold">{step.title}</h3>
              <p className="text-base text-slate-600">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= BEFORE / AFTER ================= */}
      <section className={`${CONTAINER} pb-20`}>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-3.5 rounded-2xl bg-stone-200/70 p-8">
            <h3 className="text-xl font-bold">{content.compare.before.title}</h3>
            <p className="text-base text-slate-700">
              {content.compare.before.text}
            </p>
          </div>
          <div
            className={`flex flex-col gap-3.5 rounded-2xl p-8 text-white ${accent.dark}`}
          >
            <h3 className="text-xl font-bold">{content.compare.after.title}</h3>
            <p className={`text-base ${accent.darkText}`}>
              {content.compare.after.text}
            </p>
          </div>
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-20">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            {content.faq.h2}
          </h2>
          {faqItems.map((item, i) => (
            <div
              key={item.q}
              className={`flex flex-col gap-1.5 ${
                i < faqItems.length - 1 ? "border-b border-slate-200 pb-5" : ""
              }`}
            >
              <h3 className="text-lg font-semibold">{item.q}</h3>
              <p className="text-base text-slate-600">
                {item.a}
                {i === faqItems.length - 1 && (
                  <>
                    {" "}
                    {site ? site.ui.seePricingBefore : "See"}{" "}
                    <Link
                      href={pricing}
                      className={`underline ${accent.text} ${accent.textHover}`}
                    >
                      {site ? site.ui.seePricingLink : "pricing"}
                    </Link>{" "}
                    {site ? site.ui.seePricingAfter : <>for what&apos;s included.</>}
                  </>
                )}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="bg-slate-900 text-white">
        <div
          className={`${CONTAINER} flex flex-col items-center gap-5 py-20 text-center`}
        >
          <h2 className="max-w-[18ch] text-3xl font-bold leading-tight tracking-tight text-balance md:text-5xl">
            {content.cta}
          </h2>
          <Link
            href={setup}
            className="rounded-xl bg-white px-6 py-4 font-semibold text-slate-900 transition hover:bg-slate-100"
          >
            {site ? site.ui.createPage : "Create your free booking page"}
          </Link>
          <span className="text-[15px] text-slate-300">
            {isPet ? createNote : `${trialChip} · Set up in minutes`}
          </span>
        </div>
      </section>
    </div>
  );
}

/* ---------------- industry-only features ---------------- */

function Spotlight({
  accent,
  spotlight,
  site,
}: {
  accent: IndustryAccent;
  spotlight: NonNullable<IndustryLandingContent["spotlight"]>;
  site?: MarketingSite;
}) {
  return (
    <section className="border-t border-slate-200 bg-white">
      <div className={`${CONTAINER} flex flex-col gap-10 py-20`}>
        <div className="flex max-w-2xl flex-col gap-3">
          <span
            className={`text-sm font-semibold uppercase tracking-widest ${accent.text}`}
          >
            {spotlight.eyebrow}
          </span>
          <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
            {spotlight.h2}
          </h2>
          <p className="text-lg text-slate-700">{spotlight.intro}</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {spotlight.items.map((item) => (
            <div
              key={item.title}
              className="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-stone-50 p-7"
            >
              <div className="flex flex-col gap-2">
                <h3 className="text-2xl font-bold tracking-tight">{item.title}</h3>
                <p className="text-base text-slate-600">{item.text}</p>
              </div>
              <ul className="flex flex-col gap-2 text-[15px]">
                {item.points.map((point) => (
                  <li key={point} className="flex gap-2.5">
                    <span aria-hidden="true" className={`font-bold ${accent.text}`}>
                      ✓
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <SpotlightPreviewCard accent={accent} preview={item.preview} site={site} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SpotlightPreviewCard({
  accent,
  preview,
  site,
}: {
  accent: IndustryAccent;
  preview: SpotlightPreview;
  site?: MarketingSite;
}) {
  if (preview.kind === "email") {
    return (
      <div
        aria-hidden="true"
        className="mt-auto overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="border-b border-slate-100 px-5 py-3 text-sm">
          <span className="text-slate-500">{site ? site.ui.subject : "Subject: "}</span>
          <span className="font-semibold">{preview.subject}</span>
        </div>
        <div className="flex flex-col gap-2 px-5 py-4 text-sm text-slate-700">
          {preview.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <span
            className={`mt-2 w-fit rounded-lg px-4 py-2 font-semibold text-white ${accent.bg}`}
          >
            {preview.button}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="mt-auto overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex flex-col gap-1.5 px-5 py-4 text-sm text-slate-700">
        {preview.rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <span>{label}</span>
            <span>{value}</span>
          </div>
        ))}
      </div>
      <div className={`flex items-center justify-between px-5 py-3 ${accent.soft}`}>
        <span className={`text-sm font-semibold ${accent.softText}`}>
          {site ? site.ui.estimatedPrice : "Estimated price"}
        </span>
        <span className={`text-2xl font-extrabold ${accent.softText}`}>
          {preview.total}
        </span>
      </div>
      <p className="px-5 py-2 text-xs text-slate-500">{preview.note}</p>
    </div>
  );
}

/* ---------------- hero preview of a booking page ---------------- */

function BookingMockup({
  accent,
  mockup,
}: {
  accent: IndustryAccent;
  mockup: NonNullable<IndustryLandingContent["mockup"]>;
}) {
  const selectedTime = mockup.times[mockup.selected];

  return (
    <div
      aria-hidden="true"
      className="w-full max-w-[420px] overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-[0_24px_48px_-24px_rgba(17,24,39,0.25)]"
    >
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
        <div
          className={`flex h-11 w-11 items-center justify-center font-bold text-white ${
            mockup.roundLogo ? "rounded-full" : "rounded-xl"
          } ${accent.bg}`}
        >
          {mockup.initials}
        </div>
        <div className="flex flex-col leading-snug">
          <span className="font-semibold">{mockup.name}</span>
          <span className="text-[13px] text-slate-600">{mockup.tagline}</span>
        </div>
      </div>

      <MockupVisualBlock accent={accent} visual={mockup.visual} />

      <div className="flex flex-col gap-2.5 px-5 py-4">
        {mockup.services.map((service) => (
          <div
            key={service.name}
            className={`flex justify-between gap-3 text-[15px] ${
              service.highlight
                ? `-mx-2.5 rounded-lg px-2.5 py-1.5 font-semibold ${accent.soft}`
                : ""
            }`}
          >
            <span>{service.name}</span>
            {service.price ? (
              <span className="font-semibold">{service.price}</span>
            ) : (
              <span className={`font-semibold ${accent.text}`}>Get a quote</span>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 px-5 pb-5 pt-1">
        <span className="text-[13px] font-semibold text-slate-600">
          {mockup.day} · open times
        </span>
        <div className="grid grid-cols-3 gap-2">
          {mockup.times.map((time, i) => (
            <SlotPill key={time} accent={accent} selected={i === mockup.selected}>
              {time}
            </SlotPill>
          ))}
        </div>
        <div
          className={`rounded-[10px] py-3 text-center font-semibold text-white ${accent.bg}`}
        >
          Book {selectedTime}
        </div>
      </div>
    </div>
  );
}

function SlotPill({
  accent,
  selected,
  children,
}: {
  accent: IndustryAccent;
  selected: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`rounded-lg py-2 text-center text-sm ${
        selected
          ? `border-2 font-semibold ${accent.border} ${accent.text}`
          : "border border-slate-300"
      }`}
    >
      {children}
    </span>
  );
}

function MockupVisualBlock({
  accent,
  visual,
}: {
  accent: IndustryAccent;
  visual: MockupVisual;
}) {
  if (visual.kind === "beforeAfter") {
    return (
      <div className="relative flex h-[150px]">
        <div className="flex flex-1 items-end bg-slate-400 p-2.5">
          <span className="rounded-md bg-slate-900/60 px-2 py-0.5 text-xs font-semibold text-white">
            Before
          </span>
        </div>
        <div className={`flex flex-1 items-end justify-end p-2.5 ${accent.dark}`}>
          <span
            className={`rounded-md bg-white px-2 py-0.5 text-xs font-semibold ${accent.softText}`}
          >
            After
          </span>
        </div>
        <div className="absolute inset-y-0 left-1/2 -ml-px w-[3px] bg-white" />
        <div className="absolute left-1/2 top-1/2 -ml-4 -mt-4 h-8 w-8 rounded-full bg-white shadow-md" />
      </div>
    );
  }

  if (visual.kind === "sizePicker") {
    return (
      <div className="flex flex-col gap-2.5 px-5 pb-1.5 pt-4">
        <span className="text-[13px] font-semibold text-slate-600">
          {visual.label}
        </span>
        <div className="grid grid-cols-3 gap-2">
          {visual.options.map((option, i) => (
            <SlotPill key={option} accent={accent} selected={i === visual.selected}>
              {option}
            </SlotPill>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-[3px]">
      {visual.colors.map((color) => (
        <div
          key={color}
          className="aspect-square"
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  );
}
