import type { Metadata } from "next";
import Link from "next/link";

import JsonLd from "@/components/JsonLd";
import LandingBeforeAfter from "@/components/LandingBeforeAfter";
import { breadcrumbSchema } from "@/app/lib/petSchema";
import { FREE_BOOKINGS, PET_PLANS, formatPlanPrice } from "@/app/lib/petPlans";

/*
 * /pet-grooming/es/peluqueria-canina: Spanish landing page for a Google Ads
 * test with Spanish-speaking groomers in the US. Written for them (not a
 * translation of /pet-grooming); linked to it with hreflang. The software
 * and the clients' booking page are both in Spanish (owner language +
 * client language), and the page says so.
 */

const BASE = "https://simplebookme.com";
const PATH = "/pet-grooming/es/peluqueria-canina";
const PAGE_URL = `${BASE}${PATH}`;
const SETUP = "/setup?industry=pet-grooming&src=es";
const PRICES = "/pet-grooming/es/precios";
const TITLE = "Software para Peluquería Canina y Groomers | SimpleBookMe";
const DESCRIPTION = `Agenda en línea, recordatorios, fichas de mascotas, pagos y rutas para groomers móviles. Tus primeros ${FREE_BOOKINGS} grooms gratis, sin tarjeta. Desde ${formatPlanPrice(PET_PLANS.basic)} al mes.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ["software para peluquería canina", "estética canina", "agenda para groomers", "peluquería de perros", "grooming móvil", "citas en línea para groomers"],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: "SimpleBookMe",
    type: "website",
    locale: "es_US",
    images: [{ url: `${BASE}/images/pet/og-pet-grooming.jpg`, width: 1200, height: 630, alt: "SimpleBookMe para groomers" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [`${BASE}/images/pet/og-pet-grooming.jpg`] },
  // Google Ads landing page: kept out of search so it doesn't compete with
  // the Spanish site (/es/estetica-canina), which has the hreflang. Ads still work.
  robots: { index: false, follow: true },
};

const PAINS = [
  { icon: "📱", title: "Contestas mensajes todo el día", text: "“¿Cuánto cuesta?”, “¿Tienes espacio el sábado?”. Mientras bañas a un perro, tu teléfono no para." },
  { icon: "🙈", title: "Clientes que no llegan", text: "Una cita perdida es dinero perdido, y a veces te enteras cuando ya estás en la puerta." },
  { icon: "🚐", title: "Cruzas la ciudad tres veces", text: "Un cliente al norte, otro al sur y otro otra vez al norte. Gasolina y tiempo que nadie te paga." },
];

const FEATURES = [
  { icon: "📅", title: "Agenda en línea 24/7", text: "Tus clientes eligen servicio y horario. Solo ven las horas que de verdad tienes libres, sin citas dobles." },
  { icon: "🔔", title: "Recordatorios automáticos", text: "Confirmación al reservar y recordatorio un día antes, por correo. Menos clientes que se olvidan." },
  { icon: "🐾", title: "Ficha de cada mascota", text: "Raza, carácter, alergias, el corte que le gusta y todas sus visitas. Vacunas con fecha de vencimiento." },
  { icon: "💳", title: "Cobra como prefieras", text: "Efectivo, terminal de tarjeta, tu link de pago o pago en línea con propina. Depósitos para que no te dejen plantado." },
  { icon: "🌐", title: "Tu propia página web", text: "Tus servicios, precios, fotos de antes y después, y el botón de reservar. Un solo link para Instagram y WhatsApp." },
  { icon: "📣", title: "Más clientes", text: "Pedidos de reseña en Google, recordatorio para volver a reservar y publicaciones para Instagram hechas para ti." },
];

const MOBILE = [
  "Tu ruta del día en el mapa, en el mejor orden, y un toque para abrir Google Maps.",
  "Cargo por distancia automático: el cliente lo ve antes de reservar.",
  "Días por zona: el norte los martes, el sur los jueves.",
  "Tu día guardado en el celular, aunque no tengas señal.",
  "Tiempo de manejo bloqueado entre citas, para que nunca llegues tarde.",
];

const FAQ = [
  {
    q: "¿El programa está en español?",
    a: "Sí. Tu panel, la agenda, los correos que recibes y la página para tus clientes están en español. Al crear tu página eliges español, y puedes cambiar el idioma cuando quieras.",
  },
  {
    q: "¿Cuánto cuesta?",
    a: `Tus primeros ${FREE_BOOKINGS} grooms son gratis, con todas las funciones Pro, sin tarjeta. Después, Basic cuesta ${formatPlanPrice(PET_PLANS.basic)} al mes y Pro ${formatPlanPrice(PET_PLANS.pro)} al mes (USD). Sin contrato y sin comisión por reserva.`,
  },
  {
    q: "¿Sirve si no soy groomer móvil?",
    a: "Sí. Funciona para groomers en casa, salones pequeños y camionetas. Las funciones para móviles (rutas, cargo por distancia, zonas) se pueden apagar.",
  },
  {
    q: "¿Mis clientes tienen que descargar algo?",
    a: "No. Reservan desde tu link en el navegador del celular, en un minuto. Tú tampoco necesitas instalar nada.",
  },
  {
    q: "¿Cobran comisión por cada cita?",
    a: "No. Pagas solo tu plan mensual. Los pagos en línea van directo a tu propia cuenta de Stripe.",
  },
];

export default function SpanishLanding() {
  return (
    <div lang="es" className="bg-white text-slate-900">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Inicio", path: "/" },
          { name: "Dog grooming software", path: "/pet-grooming" },
          { name: "Peluquería canina", path: PATH },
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

      {/* ============ HERO ============ */}
      <section className="mx-auto flex max-w-6xl flex-wrap items-center gap-12 px-6 pb-20 pt-12 md:pt-16">
        <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-5">
          <span className="w-fit rounded-full bg-amber-100 px-4 py-1.5 text-sm font-bold text-amber-900 ring-1 ring-amber-300">
            🎉 Tus primeros {FREE_BOOKINGS} grooms gratis · sin tarjeta
          </span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-balance md:text-6xl md:leading-[1.04]">
            Tu negocio de grooming, organizado desde el celular
          </h1>
          <p className="max-w-xl text-xl text-slate-700 text-pretty">
            Tus clientes reservan solos, les llegan recordatorios y tú ves tu día completo, con la ruta si eres móvil. Hecho para
            groomers independientes, no para grandes cadenas.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link href={SETUP} className="rounded-xl bg-teal-700 px-6 py-4 font-semibold text-white transition hover:bg-teal-800">
              Crear mi página gratis
            </Link>
            <Link href={PRICES} className="rounded-xl border border-slate-300 bg-white px-5 py-4 font-semibold text-slate-900 transition hover:border-slate-400">
              Ver precios
            </Link>
          </div>
          <p className="text-[15px] text-slate-600">✓ Sin tarjeta · ✓ Sin comisión · ✓ Lista en unos minutos</p>
        </div>
        <div className="w-full max-w-md flex-[1_1_340px]">
          <LandingBeforeAfter
            beforeImage="/images/pet/before-after/before-pomeranian-santa.webp"
            afterImage="/images/pet/before-after/after-pomeranian-santa.webp"
            beforeAlt="Antes: un pomerania despeinado con gorro de Santa"
            afterAlt="Después: el mismo pomerania arreglado, con gorro de Santa y moño"
            priority
            hint
          />
          <p className="mt-3 text-center text-sm text-slate-500">Desliza para comparar. Tus fotos de antes y después, junto al botón de reservar.</p>
        </div>
      </section>

      {/* ============ PAINS ============ */}
      <section className="border-t border-slate-200 bg-stone-50">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight text-balance md:text-4xl">¿Te suena familiar?</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {PAINS.map((p) => (
              <div key={p.title} className="rounded-3xl border border-slate-200 bg-white p-6">
                <span aria-hidden="true" className="text-3xl">{p.icon}</span>
                <h3 className="mt-3 text-lg font-semibold">{p.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-slate-600">{p.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-lg font-medium text-slate-800">SimpleBookMe se encarga de eso, para que tú te dediques a lo que sabes hacer.</p>
        </div>
      </section>

      {/* ============ FEATURES ============ */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">Todo en un solo lugar</span>
        <h2 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight text-balance md:text-4xl">Lo que necesitas para llenar tu agenda</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="flex gap-4 rounded-3xl border border-slate-200 bg-white p-6">
              <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-2xl">
                {f.icon}
              </span>
              <div>
                <h3 className="text-lg font-semibold">{f.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-slate-600">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============ MOBILE ============ */}
      <section className="bg-teal-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[1fr_1.2fr]">
          <div>
            <span className="text-sm font-semibold uppercase tracking-widest text-teal-200">🚐 Para groomers móviles</span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-balance md:text-4xl">Menos manejo, más grooms</h2>
            <p className="mt-4 text-lg text-teal-100">
              La mayoría de los programas están hechos para salones. Este está hecho también para la camioneta.
            </p>
          </div>
          <ul className="flex flex-col gap-4">
            {MOBILE.map((m) => (
              <li key={m} className="flex gap-3 text-lg">
                <span aria-hidden="true" className="font-bold text-teal-300">✓</span>
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ============ PRICES ============ */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Precios claros, sin sorpresas</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-700">
          Empieza gratis: tus primeros {FREE_BOOKINGS} grooms no cuestan nada, con todas las funciones Pro. Después eliges tu plan.
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {[
            { plan: PET_PLANS.basic, text: "Página web, agenda en línea, recordatorios, depósitos y reseñas." },
            { plan: PET_PLANS.pro, text: "Todo lo de Basic, más fichas de clientes, facturas, pagos con tarjeta, rutas y todo para móviles." },
          ].map(({ plan, text }) => (
            <div key={plan.key} className={`rounded-3xl border p-7 ${plan.key === "pro" ? "border-teal-600 ring-1 ring-teal-600" : "border-slate-200"}`}>
              <h3 className="text-lg font-semibold">{plan.name}</h3>
              <p className="mt-2">
                <span className="text-4xl font-extrabold tracking-tight">{formatPlanPrice(plan)}</span>
                <span className="text-slate-600"> USD / mes</span>
              </p>
              <p className="mt-3 text-[15px] text-slate-600">{text}</p>
            </div>
          ))}
        </div>
        <p className="mt-5 text-sm text-slate-600">
          Sin contrato · Cancela cuando quieras · Sin comisión por cita ·{" "}
          <Link href={PRICES} className="font-semibold text-teal-700 underline hover:text-teal-900">
            Ver todo lo que incluye cada plan
          </Link>
        </p>
      </section>

      {/* ============ ALL IN SPANISH ============ */}
      <section className="border-y border-slate-200 bg-stone-50">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Todo en español</h2>
            <p className="mt-3 text-lg leading-relaxed text-slate-700">
              Tu panel, la agenda, los recordatorios y la página donde tus clientes reservan están <strong>en español</strong>. Es muy
              visual y fácil de usar, y si te atoras, te ayudamos.
            </p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-lg font-semibold text-slate-900">Crea tu página en unos minutos</p>
            <p className="mt-1 text-slate-600">Tus primeros {FREE_BOOKINGS} grooms son gratis, sin tarjeta.</p>
            <Link href={SETUP} className="mt-4 block rounded-xl bg-teal-700 px-6 py-4 text-center font-semibold text-white transition hover:bg-teal-800">
              Crear mi página gratis
            </Link>
          </div>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section className="mx-auto max-w-3xl px-6 py-20">
        <h2 className="text-3xl font-bold tracking-tight">Preguntas frecuentes</h2>
        <div className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {FAQ.map((f) => (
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

      {/* ============ CTA ============ */}
      <section className="bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-6 py-16 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-white">Prueba con tus próximos {FREE_BOOKINGS} grooms</h2>
            <p className="mt-2 text-slate-300">Gratis, sin tarjeta y sin crear cuenta. Lista en unos minutos.</p>
          </div>
          <Link href={SETUP} className="rounded-xl bg-white px-6 py-4 font-semibold text-slate-900 transition hover:bg-slate-100">
            Crear mi página gratis
          </Link>
        </div>
      </section>
    </div>
  );
}
