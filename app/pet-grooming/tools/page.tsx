import type { Metadata } from "next";
import Link from "next/link";

import JsonLd from "@/components/JsonLd";
import { INDUSTRIES, setupHref } from "@/app/lib/industries";
import { CREATE_NOTE } from "@/app/lib/petFeaturePages";
import { breadcrumbSchema } from "@/app/lib/petSchema";
import { GROOMER_GUIDES, GROOMING_TOOLS, MARKETING_TOOLS, type PetTool } from "@/app/lib/petTools";

/*
 * /pet-grooming/tools: free tools and guides for dog groomers. The
 * menu's "Tools" link points here for pet grooming visitors
 * (components/navbar/SalesNavbar.tsx). List: app/lib/petTools.ts.
 */

const URL = "https://simplebookme.com/pet-grooming/tools";
const TITLE = "Free Tools for Dog Groomers | SimpleBookMe";
const DESCRIPTION =
  "Free tools for dog groomers: Google review QR codes, Instagram booking links, promo flyers, business cards, availability calendars and a price calculator, plus guides to pricing and finding clients.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    siteName: "SimpleBookMe",
    type: "website",
    images: [{ url: "https://simplebookme.com/images/pet/og-pet-grooming.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

const industry = INDUSTRIES["pet-grooming"];

function ToolCard({ tool, cta }: { tool: PetTool; cta: string }) {
  return (
    <Link
      href={tool.href}
      className="group flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-2xl" aria-hidden="true">
          {tool.emoji}
        </span>
        {tool.badge && (
          <span className="rounded-full bg-violet-600 px-2.5 py-1 text-xs font-bold uppercase text-white">{tool.badge}</span>
        )}
      </div>
      <h3 className="mt-4 text-xl font-bold tracking-tight text-slate-900">{tool.title}</h3>
      <p className="mt-2 flex-1 text-slate-600">{tool.description}</p>
      <span className="mt-4 font-semibold text-teal-700 group-hover:text-teal-900">
        {cta} <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
}

function Section({ title, intro, tools, cta }: { title: string; intro: string; tools: PetTool[]; cta: string }) {
  if (!tools.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      <h2 className="text-3xl font-bold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-3xl text-lg text-slate-600">{intro}</p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <ToolCard key={tool.href} tool={tool} cta={cta} />
        ))}
      </div>
    </section>
  );
}

export default function PetGroomingToolsPage() {
  const all = [...GROOMING_TOOLS, ...MARKETING_TOOLS];
  return (
    <div className="bg-stone-50 text-slate-900 text-[17px] leading-relaxed">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Dog grooming software", path: "/pet-grooming" },
          { name: "Free tools for groomers", path: "/pet-grooming/tools" },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Free tools for dog groomers",
          url: URL,
          itemListElement: all.map((tool, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: tool.title,
            url: `https://simplebookme.com${tool.href}`,
          })),
        }}
      />

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pb-4 pt-12 md:pt-16">
        <Link href="/pet-grooming" className="text-sm font-semibold text-teal-700 hover:underline">
          ← Dog grooming software
        </Link>
        <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-teal-700">Free for every groomer</p>
        <h1 className="mt-2 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-balance md:text-5xl">
          Free tools for dog groomers
        </h1>
        <p className="mt-4 max-w-3xl text-xl text-slate-700 text-pretty">
          Get more reviews, fill slow weeks and price your grooms with confidence. Every tool is free, with no sign-up.
        </p>
      </section>

      <Section
        title="Grooming tools"
        intro="Made for the way groomers price and plan their work."
        tools={GROOMING_TOOLS}
        cta="Open tool"
      />
      <Section
        title="Marketing tools for your grooming business"
        intro="Win new clients and keep your calendar full, on Instagram, Google and in the real world."
        tools={MARKETING_TOOLS}
        cta="Open tool"
      />
      <Section
        title="Guides for groomers"
        intro="Short, practical guides for running and growing a small grooming business."
        tools={GROOMER_GUIDES}
        cta="Read the guide"
      />

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-8">
        <div className="flex flex-col items-start gap-4 rounded-3xl bg-teal-800 p-8 text-white md:flex-row md:items-center md:justify-between md:p-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Let clients book you while you groom</h2>
            <p className="mt-2 max-w-2xl text-teal-50">
              Your own grooming website with online booking, rebook reminders, route optimization and invoices.
            </p>
            <p className="mt-2 text-sm text-teal-100">{CREATE_NOTE}</p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Link
              href={setupHref(industry)}
              className="rounded-xl bg-white px-6 py-4 text-center font-semibold text-teal-900 transition hover:bg-teal-50"
            >
              Create your free booking page
            </Link>
            <Link
              href="/pet-grooming"
              className="rounded-xl border border-white/40 px-6 py-4 text-center font-semibold text-white transition hover:bg-white/10"
            >
              See the features
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
