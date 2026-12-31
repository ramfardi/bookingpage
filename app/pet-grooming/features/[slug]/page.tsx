import { existsSync } from "node:fs";
import path from "node:path";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import JsonLd from "@/components/JsonLd";
import FeatureIcon from "@/components/pet/marketing/FeatureIcon";
import { featureBreadcrumb } from "@/app/lib/petSchema";
import { pageLanguages } from "@/app/lib/marketing";
import FeatureShot from "@/components/pet/marketing/FeatureShot";
import { FeatureCard } from "@/components/pet/marketing/PetFeatureCards";
import { INDUSTRIES, pricingHref, setupHref } from "@/app/lib/industries";
import { CREATE_NOTE, PET_FEATURE_PAGES, featureHref, featurePage } from "@/app/lib/petFeaturePages";

/*
 * /pet-grooming/features/{slug}: one headline feature explained, with
 * screenshots from the demo site (app/lib/petFeaturePages.ts).
 */

export const dynamicParams = false;
// Built once (the photo check reads public/ at build time).
export const dynamic = "force-static";

export function generateStaticParams() {
  return PET_FEATURE_PAGES.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const f = featurePage((await params).slug);
  if (!f) return {};
  const url = `https://simplebookme.com${featureHref(f.slug)}`;
  // Its own share image if there is one, else the pet grooming one.
  const og = existsSync(path.join(process.cwd(), "public", "images", "pet", `og-${f.slug}.jpg`))
    ? `https://simplebookme.com/images/pet/og-${f.slug}.jpg`
    : "https://simplebookme.com/images/pet/og-pet-grooming.jpg";
  return {
    title: f.meta.title,
    description: f.meta.description,
    alternates: { canonical: url, languages: pageLanguages({ feature: f.slug }) },
    openGraph: {
      title: f.meta.title,
      description: f.meta.description,
      url,
      siteName: "SimpleBookMe",
      type: "website",
      images: [{ url: og, width: 1200, height: 630, alt: f.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: f.meta.title,
      description: f.meta.description,
      images: [og],
    },
    robots: { index: true, follow: true },
  };
}

const industry = INDUSTRIES["pet-grooming"];

/*
 * Only screenshots that are really in public/images/pet/features/ are
 * shown (checked when the page is built), so a page never shows an
 * empty photo box. Photos still to make: FEATURE_PHOTOS_TODO.md.
 */
const hasShot = (file?: string) =>
  Boolean(file) && existsSync(path.join(process.cwd(), "public", "images", "pet", "features", file!));

function CreateButton() {
  return (
    <div className="flex flex-col items-start gap-2">
      <Link href={setupHref(industry)} className="rounded-xl bg-teal-700 px-6 py-4 font-semibold text-white transition hover:bg-teal-800">
        Create your free booking page
      </Link>
      <p className="text-sm text-slate-500">{CREATE_NOTE}</p>
    </div>
  );
}

export default async function FeaturePage({ params }: { params: Promise<{ slug: string }> }) {
  const f = featurePage((await params).slug);
  if (!f) notFound();
  const others = PET_FEATURE_PAGES.filter((o) => o.slug !== f.slug);

  return (
    <div className="bg-stone-50 text-slate-900 text-[17px] leading-relaxed">
      <JsonLd data={featureBreadcrumb(f.slug, f.title)} />
      {/* Hero */}
      <section className="mx-auto flex max-w-6xl flex-wrap items-center gap-12 px-6 pb-16 pt-12 md:pt-16">
        <div className={`flex min-w-0 flex-[1_1_440px] flex-col gap-5 ${hasShot(`${f.slug}-hero.webp`) ? "" : "max-w-3xl"}`}>
          <Link href="/pet-grooming" className="text-sm font-semibold text-teal-700 hover:underline">
            ← Pet grooming software
          </Link>
          <div className="flex items-center gap-3">
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-lg ${f.color}`}>
              <FeatureIcon icon={f.icon} className="h-6 w-6" />
            </span>
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${f.chipClass}`}>{f.chip}</span>
          </div>
          <p className="text-sm font-semibold uppercase tracking-widest text-slate-500">{f.title}</p>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-balance md:text-5xl">{f.h1}</h1>
          <p className="max-w-[46ch] text-xl text-slate-700 text-pretty">{f.intro}</p>
          <CreateButton />
        </div>
        {hasShot(`${f.slug}-hero.webp`) && (
          <div className="min-w-0 flex-[1_1_420px]">
            <FeatureShot file={`${f.slug}-hero.webp`} alt={f.title} priority />
          </div>
        )}
      </section>

      {/* How it works, step by step */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-20 px-6 py-20">
          {f.sections.map((s, i) => {
            // Two screenshots: text on top, the screenshots side by side (not stacked in a narrow column).
            const shot = s.shot && hasShot(s.shot.file) ? s.shot : null;
            const extra = shot && s.extra && hasShot(s.extra.file) ? s.extra : null;
            return (
            <div key={s.title} className={extra ? "flex flex-col gap-10" : `flex flex-wrap items-center gap-12 ${i % 2 && shot ? "flex-row-reverse" : ""}`}>
              <div className={`min-w-0 ${extra ? "max-w-3xl" : `flex-[1_1_400px] ${shot ? "" : "max-w-3xl"}`}`}>
                <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">Step {i + 1}</span>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-balance">{s.title}</h2>
                <p className="mt-3 text-lg text-slate-700">{s.text}</p>
                <ul className="mt-5 flex flex-col gap-2.5">
                  {s.bullets.map((b) => (
                    <li key={b} className="flex gap-3">
                      <span aria-hidden="true" className="mt-0.5 font-bold text-teal-700">
                        ✓
                      </span>
                      <span className="text-slate-800">{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {extra ? (
                <div className="grid items-center gap-8 sm:grid-cols-2">
                  <FeatureShot file={shot!.file} alt={shot!.alt} />
                  <FeatureShot file={extra.file} alt={extra.alt} />
                </div>
              ) : (
                shot && (
                  <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-6">
                    <FeatureShot file={shot.file} alt={shot.alt} />
                  </div>
                )
              )}
            </div>
            );
          })}
        </div>
      </section>

      {/* What's included, by plan */}
      <section className="border-t border-slate-200">
        <div className="mx-auto max-w-4xl px-6 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight">What&apos;s included</h2>
          <p className="mt-2 text-center text-slate-600">
            Your first 100 grooms are free, with everything included.{" "}
            <Link href={pricingHref(industry)} className="font-semibold text-teal-700 underline hover:text-teal-900">
              Compare Basic and Pro
            </Link>
          </p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {f.included.map((item) => (
              <li key={item.text} className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <span className="flex gap-3">
                  <span aria-hidden="true" className="font-bold text-teal-700">
                    ✓
                  </span>
                  <span className="text-slate-800">{item.text}</span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                    item.plan === "pro" ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {item.plan === "pro" ? "Pro" : "Basic"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* The other features */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight">More for your grooming business</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o) => (
              <FeatureCard key={o.slug} f={o} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 px-6 py-20 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">Try it with your own business</h2>
          <p className="max-w-xl text-lg text-slate-300">
            Answer a few questions and your grooming website is live, with booking, reminders and everything above.
          </p>
          <div className="flex flex-col items-center gap-2">
            <Link href={setupHref(industry)} className="rounded-xl bg-white px-6 py-4 font-semibold text-slate-900 transition hover:bg-slate-100">
              Create your free booking page
            </Link>
            <p className="text-sm text-slate-300">{CREATE_NOTE}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
