import type { Metadata } from "next";
import Link from "next/link";

import JsonLd from "@/components/JsonLd";
import PetComparison from "@/components/pet/marketing/PetComparison";
import { COMPARISON_ES, compareLanguages } from "@/app/lib/comparisons";
import { breadcrumbSchema } from "@/app/lib/petSchema";
import { esMX } from "@/app/lib/marketing/esMX";
import { siteFeature, siteHome, sitePricing, siteSetup } from "@/app/lib/marketing";
import { FREE_BOOKINGS, PET_PLANS, formatPlanPrice } from "@/app/lib/petPlans";

/*
 * /es/estetica-canina/comparar: SimpleBookMe Pro vs AgendaPro, EasyWeek y
 * Gespet (the Spanish site's table, app/lib/comparisons.ts), with its own
 * title, description and FAQ for searches like "alternativa a AgendaPro".
 * Spanish only (the English page compares other tools).
 */

const PAGE_URL = "https://simplebookme.com/es/estetica-canina/comparar";
const TITLE = "SimpleBookMe vs AgendaPro, EasyWeek y Gespet | Estética canina";
const DESCRIPTION =
  "Compara software para estética canina: precio, prueba gratis, WhatsApp, rutas a domicilio, comisiones, IVA y contabilidad. SimpleBookMe vs AgendaPro, EasyWeek y Gespet.";
const OG = "https://simplebookme.com/images/pet/og-pet-grooming-es.jpg";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "alternativa a AgendaPro",
    "alternativa a EasyWeek",
    "alternativa a Gespet",
    "comparativa software peluquería canina",
    "mejor software para estética canina",
    "software estética canina barato",
    "programa para peluquería canina",
  ],
  alternates: { canonical: PAGE_URL, languages: compareLanguages() },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: "SimpleBookMe",
    type: "website",
    locale: "es_MX",
    images: [{ url: OG, width: 1200, height: 630, alt: "SimpleBookMe comparado con otros programas para estética canina" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [OG] },
  robots: { index: true, follow: true },
};

const pro = formatPlanPrice(PET_PLANS.pro);

const FAQ = [
  {
    q: "¿SimpleBookMe es más barato que AgendaPro, EasyWeek o Gespet?",
    a: `Pro cuesta ${pro} USD al mes, sin comisión por cita, y tus primeros ${FREE_BOOKINGS} servicios son gratis, sin tarjeta. EasyWeek tiene un plan gratis y el plan individual de AgendaPro tiene un precio parecido, pero AgendaPro sube con cada profesional y Gespet cobra por módulo.`,
  },
  {
    q: "¿Qué tienen los otros que SimpleBookMe no tiene?",
    a: "Recordatorios automáticos por WhatsApp (en SimpleBookMe mandas el WhatsApp con un toque desde tu celular y los recordatorios automáticos van por correo), una app nativa para el celular (SimpleBookMe funciona en el navegador y se agrega a la pantalla de inicio) y módulos de guardería y hotel de mascotas.",
  },
  {
    q: "¿Qué hace SimpleBookMe que los otros no muestran?",
    a: "Rutas optimizadas para groomers a domicilio, con clientes que aceptan el nuevo horario con un toque; comisiones donde un cambio de tarifa no cambia los pagos pasados; gastos y utilidad real con cuánto apartar para impuestos; estimación de IVA para México, América Latina y España, y un paquete de fin de año para tu contador.",
  },
  {
    q: "¿Para quién es mejor SimpleBookMe?",
    a: "Para groomers independientes, a domicilio y estéticas pequeñas que quieren citas en línea, recordatorios y su propia página web sin pagar por una plataforma grande. Si tienes guardería u hotel de mascotas, una herramienta como Gespet te queda mejor.",
  },
  {
    q: "¿Qué tan actualizada está esta comparación?",
    a: `Se basa en el sitio web, los precios y las reseñas públicas de cada empresa en ${COMPARISON_ES.comparedOn}. Los precios y las funciones cambian: si algo está desactualizado, escríbenos a support@simplebookme.com y lo corregimos.`,
  },
];

export default function Page() {
  return (
    <main lang="es" className="bg-stone-50 text-slate-900">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Inicio", path: "/" },
          { name: "Software para estética canina", path: siteHome(esMX) },
          { name: "Comparar", path: "/es/estetica-canina/comparar" },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          inLanguage: "es",
          mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />

      <section className="mx-auto max-w-3xl px-6 pb-4 pt-12 text-center md:pt-16">
        <Link href={siteHome(esMX)} className="text-sm font-semibold text-teal-700 hover:underline">
          ← Software para estética canina
        </Link>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-balance md:text-5xl">Software para estética canina, comparado con honestidad</h1>
        <p className="mt-4 text-lg text-slate-700">
          ¿Buscas una alternativa a AgendaPro, EasyWeek o Gespet? Esto es lo que incluye cada uno, lo que cuesta más y lo que los otros hacen mejor.
        </p>
      </section>

      <PetComparison data={COMPARISON_ES} pricingHref={sitePricing(esMX)} setupHref={siteSetup(esMX)} />

      <section className="border-t border-slate-200 bg-stone-50">
        <div className="mx-auto max-w-3xl px-6 py-16">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Preguntas sobre el cambio</h2>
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
            Mira todas las funciones en la{" "}
            <Link href={sitePricing(esMX)} className="font-semibold text-teal-700 underline">
              página de precios
            </Link>{" "}
            o conoce las{" "}
            <Link href={siteFeature(esMX, "rutas")} className="font-semibold text-teal-700 underline">
              rutas optimizadas
            </Link>{" "}
            y la{" "}
            <Link href={siteFeature(esMX, "contabilidad")} className="font-semibold text-teal-700 underline">
              contabilidad
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
