import Link from "next/link";
import type { ReactNode } from "react";

import JsonLd from "@/components/JsonLd";
import { INDUSTRIES, setupHref } from "@/app/lib/industries";
import { CREATE_NOTE } from "@/app/lib/petFeaturePages";
import { breadcrumbSchema } from "@/app/lib/petSchema";
import { GROOMING_TOOLS } from "@/app/lib/petTools";

/*
 * Shared layout for the free pet grooming tools (/pet-grooming/...):
 * breadcrumb, heading, the tool itself, a short guide, FAQ (with FAQPage
 * JSON-LD), other tools and the SimpleBookMe call to action.
 */

export type ToolFaq = { q: string; a: string };

export default function ToolPage({
  path,
  name,
  h1,
  intro,
  children,
  guide,
  faq,
  cta,
}: {
  path: string;
  name: string; // short name, e.g. "Dog grooming price calculator"
  h1: string;
  intro: string;
  children: ReactNode; // the interactive tool
  guide?: ReactNode; // a few paragraphs under the tool
  faq: ToolFaq[];
  cta: { title: string; text: string };
}) {
  const url = `https://simplebookme.com${path}`;
  const others = GROOMING_TOOLS.filter((t) => t.href !== path);
  return (
    <div className="bg-stone-50 text-slate-900 text-[17px] leading-relaxed">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Dog grooming software", path: "/pet-grooming" },
          { name: "Free tools for groomers", path: "/pet-grooming/tools" },
          { name, path },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name,
          url,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          publisher: { "@id": "https://simplebookme.com/#organization" },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />

      <section className="mx-auto max-w-5xl px-6 pb-6 pt-12 md:pt-16">
        <Link href="/pet-grooming/tools" className="text-sm font-semibold text-teal-700 hover:underline">
          ← Free tools for groomers
        </Link>
        <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-teal-700">Free tool · no sign-up</p>
        <h1 className="mt-2 text-4xl font-extrabold leading-tight tracking-tight text-balance md:text-5xl">{h1}</h1>
        <p className="mt-4 max-w-3xl text-xl text-slate-700 text-pretty">{intro}</p>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-12">{children}</section>

      {guide && (
        <section className="mx-auto max-w-3xl px-6 pb-12">
          <div className="space-y-4 text-slate-700 [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-slate-900">
            {guide}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-3xl px-6 pb-12">
        <h2 className="text-2xl font-bold tracking-tight">Questions groomers ask</h2>
        <div className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {faq.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="cursor-pointer list-none font-semibold text-slate-900 marker:hidden">
                <span className="mr-2 inline-block text-teal-700 transition group-open:rotate-90">›</span>
                {f.q}
              </summary>
              <p className="mt-2 text-slate-700">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-12">
        <div className="flex flex-col items-start gap-4 rounded-3xl bg-teal-800 p-8 text-white md:flex-row md:items-center md:justify-between md:p-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{cta.title}</h2>
            <p className="mt-2 max-w-2xl text-teal-50">{cta.text}</p>
            <p className="mt-2 text-sm text-teal-100">{CREATE_NOTE}</p>
          </div>
          <Link
            href={setupHref(INDUSTRIES["pet-grooming"])}
            className="shrink-0 rounded-xl bg-white px-6 py-4 text-center font-semibold text-teal-900 transition hover:bg-teal-50"
          >
            Create your free booking page
          </Link>
        </div>
      </section>

      {others.length > 0 && (
        <section className="mx-auto max-w-5xl px-6 pb-20">
          <h2 className="text-xl font-bold tracking-tight">More free tools for groomers</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {others.map((t) => (
              <Link key={t.href} href={t.href} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-teal-300">
                <span className="text-2xl" aria-hidden="true">{t.emoji}</span>
                <span>
                  <span className="font-semibold text-slate-900">{t.title}</span>
                  <span className="mt-0.5 block text-sm text-slate-600">{t.description}</span>
                </span>
              </Link>
            ))}
            <Link href="/pet-grooming/tools" className="flex items-center justify-center rounded-2xl border border-dashed border-slate-300 p-4 font-semibold text-teal-700 hover:border-teal-300">
              All free tools for groomers →
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}