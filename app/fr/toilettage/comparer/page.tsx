import type { Metadata } from "next";
import Link from "next/link";

import JsonLd from "@/components/JsonLd";
import PetComparison from "@/components/pet/marketing/PetComparison";
import { COMPARISON_FR, compareLanguages } from "@/app/lib/comparisons";
import { breadcrumbSchema } from "@/app/lib/petSchema";
import { frCA } from "@/app/lib/marketing/frCA";
import { siteFeature, siteHome, sitePricing, siteSetup } from "@/app/lib/marketing";
import { FREE_BOOKINGS, PET_PLANS, formatPlanPrice } from "@/app/lib/petPlans";

/*
 * /fr/toilettage/comparer : SimpleBookMe Pro vs DogPlanner, Planipets Pro et
 * Woofix (the French site's table, app/lib/comparisons.ts: France and
 * Quebec), with its own title, description and FAQ for searches like
 * "alternative à DogPlanner".
 */

const PAGE_URL = "https://simplebookme.com/fr/toilettage/comparer";
const TITLE = "SimpleBookMe vs DogPlanner, Planipets et Woofix | Toilettage";
const DESCRIPTION =
  "Logiciels de toilettage comparés : prix, essai gratuit, textos, trajets, commissions, taxes et comptabilité. SimpleBookMe vs DogPlanner, Planipets Pro et Woofix.";
const OG = "https://simplebookme.com/images/pet/og-pet-grooming-fr.jpg";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "alternative à DogPlanner",
    "alternative à Planipets",
    "alternative à Woofix",
    "comparatif logiciel toilettage",
    "meilleur logiciel de toilettage",
    "logiciel toiletteur Québec",
    "logiciel toilettage pas cher",
  ],
  alternates: { canonical: PAGE_URL, languages: compareLanguages() },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: "SimpleBookMe",
    type: "website",
    locale: "fr_CA",
    images: [{ url: OG, width: 1200, height: 630, alt: "SimpleBookMe comparé à d’autres logiciels de toilettage" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [OG] },
  robots: { index: true, follow: true },
};

const pro = formatPlanPrice(PET_PLANS.pro);

const FAQ = [
  {
    q: "SimpleBookMe coûte-t-il moins cher que DogPlanner, Planipets Pro ou Woofix?",
    a: `Pro coûte ${pro}/mois, sans commission sur les réservations, et vos ${FREE_BOOKINGS} premiers toilettages sont gratuits, sans carte. DogPlanner a aussi un plan gratuit limité et Woofix est gratuit avec des textos payés à l’unité, mais leurs forfaits complets, comme celui de Planipets Pro après l’essai, coûtent plus cher.`,
  },
  {
    q: "Qu’est-ce que les autres offrent que SimpleBookMe n’a pas?",
    a: "Des rappels par texto hors Canada (les textos de SimpleBookMe sont offerts au Canada seulement; les courriels fonctionnent partout), la gestion du stock de produits et la synchronisation avec Google Agenda chez Planipets Pro.",
  },
  {
    q: "Qu’est-ce que SimpleBookMe fait que les autres n’indiquent pas?",
    a: "L’optimisation des trajets pour les toiletteurs mobiles, avec des clients qui acceptent la nouvelle heure en un geste; des commissions où un nouveau taux ne change jamais la paie passée; les dépenses et le vrai profit avec le montant à mettre de côté pour l’impôt; l’estimation de la TPS/TVQ au Québec et de la TVA en France; et un dossier de fin d’année pour votre comptable.",
  },
  {
    q: "SimpleBookMe convient-il au Québec et à la France?",
    a: "Oui. Votre site, votre page de réservation et les courriels à vos clients sont en français, et l’éditeur aussi. Au Québec, les taxes sont la TPS et la TVQ, avec les rappels par texto de Pro Plus; en France, l’estimation utilise la TVA, avec des taux que vous pouvez modifier.",
  },
  {
    q: "Cette comparaison est-elle à jour?",
    a: `Elle se base sur le site web, les tarifs et les avis publics de chaque entreprise en ${COMPARISON_FR.comparedOn}. Les prix et les fonctionnalités changent : si une information n’est plus à jour, écrivez à support@simplebookme.com et nous la corrigerons.`,
  },
];

export default function Page() {
  return (
    <main lang="fr" className="bg-stone-50 text-slate-900">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Accueil", path: "/" },
          { name: "Logiciel de toilettage", path: siteHome(frCA) },
          { name: "Comparer", path: "/fr/toilettage/comparer" },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          inLanguage: "fr",
          mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />

      <section className="mx-auto max-w-3xl px-6 pb-4 pt-12 text-center md:pt-16">
        <Link href={siteHome(frCA)} className="text-sm font-semibold text-teal-700 hover:underline">
          ← Logiciel de toilettage
        </Link>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-balance md:text-5xl">Logiciels de toilettage, comparés honnêtement</h1>
        <p className="mt-4 text-lg text-slate-700">
          Vous cherchez une alternative à DogPlanner, Planipets Pro ou Woofix? Voici ce que chacun inclut, ce qui coûte plus, et ce que les autres font mieux.
        </p>
      </section>

      <PetComparison data={COMPARISON_FR} pricingHref={sitePricing(frCA)} setupHref={siteSetup(frCA)} />

      <section className="border-t border-slate-200 bg-stone-50">
        <div className="mx-auto max-w-3xl px-6 py-16">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Questions sur le changement</h2>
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
            Voyez toutes les fonctionnalités sur la{" "}
            <Link href={sitePricing(frCA)} className="font-semibold text-teal-700 underline">
              page des tarifs
            </Link>{" "}
            ou découvrez l’{" "}
            <Link href={siteFeature(frCA, "optimisation-des-trajets")} className="font-semibold text-teal-700 underline">
              optimisation des trajets
            </Link>{" "}
            et la{" "}
            <Link href={siteFeature(frCA, "comptabilite")} className="font-semibold text-teal-700 underline">
              comptabilité
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
