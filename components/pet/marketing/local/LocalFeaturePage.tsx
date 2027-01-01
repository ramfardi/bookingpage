import { existsSync } from "node:fs";
import path from "node:path";
import Link from "next/link";

import FeatureIcon from "@/components/pet/marketing/FeatureIcon";
import FeatureShot from "@/components/pet/marketing/FeatureShot";
import { FeatureCard } from "@/components/pet/marketing/PetFeatureCards";
import { siteFeature, siteHome, sitePricing, siteSetup, type LocalFeaturePage as Page, type MarketingSite } from "@/app/lib/marketing";

/*
 * A feature page of a translated pet grooming site
 * (/fr/toilettage/fonctionnalites/{slug}, /es/estetica-canina/funciones/{slug}).
 * Same layout and screenshots as /pet-grooming/features/{slug}.
 */

const hasShot = (file?: string) =>
  Boolean(file) && existsSync(path.join(process.cwd(), "public", "images", "pet", "features", file!));

/* The site's own screenshot (public/images/pet/features/ar/...) when there is one, else the English one. */
const localShot = (site: MarketingSite, file: string) =>
  hasShot(`${site.htmlLang}/${file}`) ? `${site.htmlLang}/${file}` : file;

/* English invoice screenshots: left out of other languages' pages unless that language has its own. */
const ENGLISH_ONLY = new Set(["payments-2.webp", "payments-2_2.webp"]);
const showShot = (site: MarketingSite, file?: string) =>
  Boolean(file) && hasShot(file) && (!ENGLISH_ONLY.has(file!) || hasShot(`${site.htmlLang}/${file}`));

export default function LocalFeaturePage({ site, f }: { site: MarketingSite; f: Page }) {
  const t = site.ui;
  const setup = siteSetup(site);
  const others = site.features.filter((o) => o.slug !== f.slug);
  const hero = localShot(site, `${f.key}-hero.webp`);

  const create = (dark = false) => (
    <div className={`flex flex-col gap-2 ${dark ? "items-center" : "items-start"}`}>
      <Link
        href={setup}
        className={
          dark
            ? "rounded-xl bg-white px-6 py-4 font-semibold text-slate-900 transition hover:bg-slate-100"
            : "rounded-xl bg-teal-700 px-6 py-4 font-semibold text-white transition hover:bg-teal-800"
        }
      >
        {t.createPage}
      </Link>
      <p className={`text-sm ${dark ? "text-slate-300" : "text-slate-500"}`}>{t.createNote}</p>
    </div>
  );

  return (
    <div lang={site.htmlLang} dir={site.dir} className="bg-stone-50 text-slate-900 text-[17px] leading-relaxed">
      {/* These pages are built statically, so the root layout can't read the
          language from middleware.ts: set <html lang> here instead. */}
      <script
        dangerouslySetInnerHTML={{ __html: `document.documentElement.lang=${JSON.stringify(site.htmlLang)};` }}
      />
      <section className="mx-auto flex max-w-6xl flex-wrap items-center gap-12 px-6 pb-16 pt-12 md:pt-16">
        <div className={`flex min-w-0 flex-[1_1_440px] flex-col gap-5 ${hasShot(hero) ? "" : "max-w-3xl"}`}>
          <Link href={siteHome(site)} className="text-sm font-semibold text-teal-700 hover:underline">
            {t.backToSoftware}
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
          {create()}
        </div>
        {hasShot(hero) && (
          <div className="min-w-0 flex-[1_1_420px]">
            <FeatureShot file={hero} alt={f.title} priority />
          </div>
        )}
      </section>

      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-20 px-6 py-20">
          {f.sections.map((s, i) => {
            // Two screenshots: text on top, the screenshots side by side (not stacked in a narrow column).
            const shot = s.shot && showShot(site, s.shot.file) ? s.shot : null;
            const extra = shot && s.extra && showShot(site, s.extra.file) ? s.extra : null;
            return (
            <div key={s.title} className={extra ? "flex flex-col gap-10" : `flex flex-wrap items-center gap-12 ${i % 2 && shot ? "flex-row-reverse" : ""}`}>
              <div className={`min-w-0 ${extra ? "max-w-3xl" : `flex-[1_1_400px] ${shot ? "" : "max-w-3xl"}`}`}>
                <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">{t.step(i + 1)}</span>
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
                  <FeatureShot file={localShot(site, shot!.file)} alt={shot!.alt} />
                  <FeatureShot file={localShot(site, extra.file)} alt={extra.alt} />
                </div>
              ) : (
                shot && (
                  <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-6">
                    <FeatureShot file={localShot(site, shot.file)} alt={shot.alt} />
                  </div>
                )
              )}
            </div>
            );
          })}
        </div>
      </section>

      <section className="border-t border-slate-200">
        <div className="mx-auto max-w-4xl px-6 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight">{t.included}</h2>
          <p className="mt-2 text-center text-slate-600">
            {t.includedIntro}{" "}
            <Link href={sitePricing(site)} className="font-semibold text-teal-700 underline hover:text-teal-900">
              {t.compareBasicPro}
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
                  {item.plan === "pro" ? t.pro : t.basic}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight">{t.moreFeatures}</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o) => (
              <FeatureCard key={o.slug} f={o} href={siteFeature(site, o.slug)} learnMore={t.learnMore} />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 px-6 py-20 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">{t.tryH2}</h2>
          <p className="max-w-xl text-lg text-slate-300">{t.tryText}</p>
          {create(true)}
        </div>
      </section>
    </div>
  );
}
