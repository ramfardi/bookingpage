import Image from "next/image";
import Link from "next/link";

import { siteHome, sitePricing, siteSetup, type MarketingSite } from "@/app/lib/marketing";

/*
 * About page of a translated pet grooming site (/fr/toilettage/a-propos,
 * /es/estetica-canina/nosotros). Same layout and photo as /pet-grooming/about.
 */
export default function LocalAbout({ site }: { site: MarketingSite }) {
  const a = site.about;
  const setup = siteSetup(site);

  return (
    <div lang={site.htmlLang} dir={site.dir} className="bg-white text-slate-900">
      <section className="mx-auto flex max-w-6xl flex-col-reverse items-center gap-12 px-6 pb-20 pt-12 md:flex-row md:pt-16">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">{a.eyebrow}</span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-balance md:text-5xl">{a.h1}</h1>
          <p className="max-w-xl text-xl text-slate-700 text-pretty">{a.intro}</p>
          <p className="max-w-xl text-lg text-slate-600 text-pretty">{a.intro2}</p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link href={setup} className="rounded-xl bg-teal-700 px-6 py-4 font-semibold text-white transition hover:bg-teal-800">
              {site.ui.startFree}
            </Link>
            <Link href={siteHome(site)} className="rounded-xl border border-slate-300 bg-white px-5 py-4 font-semibold text-slate-900 transition hover:border-slate-400">
              {a.seeFeatures}
            </Link>
          </div>
        </div>
        <div className="relative w-full max-w-sm shrink-0 md:max-w-md">
          <div aria-hidden="true" className="absolute -inset-4 -z-0 rotate-3 rounded-[2.5rem] bg-teal-100" />
          <Image
            src="/images/pet/about-groomer.webp"
            alt={a.photoAlt}
            width={1000}
            height={1500}
            priority
            sizes="(min-width: 768px) 28rem, 90vw"
            className="relative aspect-[4/5] w-full rounded-[2rem] object-cover object-[50%_35%] shadow-[0_30px_60px_-30px_rgba(15,23,42,0.55)]"
          />
          <div className="absolute -bottom-5 -start-4 rounded-2xl bg-white px-4 py-3 shadow-lg ring-1 ring-slate-200 md:-start-8">
            <p className="text-sm font-bold text-slate-900">{a.tagTitle}</p>
            <p className="text-xs text-slate-600">{a.tagText}</p>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-stone-50">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[1fr_1.4fr]">
          <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">{a.whyH2}</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-slate-700">
            {a.why.map((p) => (
              <p key={p.slice(0, 30)}>{p}</p>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="flex max-w-2xl flex-col gap-3">
          <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">{a.valuesEyebrow}</span>
          <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">{a.valuesH2}</h2>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {a.values.map((v) => (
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

      <section className="bg-teal-900 text-white">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-6 py-14 md:grid-cols-4">
          {a.facts.map((f) => (
            <div key={f.label} className="flex flex-col gap-1">
              <dt className="order-2 text-sm text-teal-100">{f.label}</dt>
              <dd className="order-1 text-4xl font-extrabold tracking-tight">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-10 rounded-3xl border border-slate-200 bg-stone-50 p-8 md:grid-cols-[auto_1fr] md:p-12">
          <span aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white text-4xl shadow-sm ring-1 ring-slate-200">
            👋
          </span>
          <div className="flex flex-col gap-4">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{a.whoH2}</h2>
            <p className="text-lg leading-relaxed text-slate-700">{a.who}</p>
            <p className="text-lg leading-relaxed text-slate-700">
              {a.contactBefore}{" "}
              <a href="mailto:support@simplebookme.com" className="font-semibold text-teal-700 underline hover:text-teal-900">
                support@simplebookme.com
              </a>
              {a.contactAfter}
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-6 py-16 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-white">{a.ctaH2}</h2>
            <p className="mt-2 text-slate-300">{site.ui.createNote}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href={setup} className="rounded-xl bg-white px-6 py-4 font-semibold text-slate-900 transition hover:bg-slate-100">
              {site.ui.createPage}
            </Link>
            <Link href={sitePricing(site)} className="rounded-xl border border-slate-600 px-5 py-4 font-semibold text-white transition hover:border-slate-400">
              {a.seePricing}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
