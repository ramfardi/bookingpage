import type { Metadata } from "next";
import Link from "next/link";

import JsonLd from "@/components/JsonLd";
import { breadcrumbSchema } from "@/app/lib/petSchema";
import { FREE_BOOKINGS, PET_PLANS, TRIAL_DAYS, formatPlanPrice } from "@/app/lib/petPlans";

/*
 * /pet-grooming/es/precios: Spanish pricing (Basic / Pro, USD) for the
 * Spanish landing page test. Features are grouped like the English
 * pricing page; each group opens with a "?" (native <details>, no JS).
 * Pro Plus (texts, Canada only) is left out. Linked to
 * /pet-grooming/pricing with hreflang.
 */

const BASE = "https://simplebookme.com";
const PATH = "/pet-grooming/es/precios";
const PAGE_URL = `${BASE}${PATH}`;
const SETUP = "/setup?industry=pet-grooming&src=es";
const TITLE = "Precios: Software para Groomers desde $4.99 | SimpleBookMe";
const DESCRIPTION = `Basic ${formatPlanPrice(PET_PLANS.basic)} y Pro ${formatPlanPrice(PET_PLANS.pro)} al mes (USD). Tus primeros ${FREE_BOOKINGS} grooms gratis, sin tarjeta, sin contrato y sin comisión por cita.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: PAGE_URL,
    languages: { en: `${BASE}/pet-grooming/pricing`, es: PAGE_URL, "x-default": `${BASE}/pet-grooming/pricing` },
  },
  openGraph: { title: TITLE, description: DESCRIPTION, url: PAGE_URL, siteName: "SimpleBookMe", type: "website", locale: "es_US" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

type Group = { icon: string; label: string; items: string[] };

const BASIC: Group[] = [
  {
    icon: "📅",
    label: "Agenda y reservas inteligentes",
    items: [
      "Tu propia página de reservas y link",
      "Calendario según la duración de cada servicio y tu horario, sin citas dobles",
      "Varios servicios en una sola cita",
      "Paquetes de servicios a tu precio",
      "Preguntas para mascotas nuevas que deciden quién puede reservar cada servicio",
      "El cliente pide cancelar y tú apruebas con un toque",
      "Precio estimado al instante y mensajes para preguntarte",
    ],
  },
  {
    icon: "🔔",
    label: "Recordatorios",
    items: ["Confirmación con invitación de calendario y recordatorio un día antes", "Aviso para volver a reservar cuando a cada mascota le toca"],
  },
  {
    icon: "💳",
    label: "Pagos",
    items: ["Depósitos con tu propio link de Stripe, Square o PayPal", "Tú eliges cómo te pagan: efectivo, terminal, transferencia o en línea"],
  },
  {
    icon: "🐾",
    label: "Clientes y mascotas",
    items: [
      "Acuerdo digital: el cliente acepta tus políticas al reservar",
      "Ficha de la mascota compartida con el dueño",
      "Sabes quién reserva: cliente nuevo, frecuente o el que más gasta",
    ],
  },
  {
    icon: "🌐",
    label: "Tu página web",
    items: ["Galería, antes y después, y tu foto", "“Sobre nosotros”, botones de llamar y mensaje, horario y servicios", "Tu dirección de casa se queda privada"],
  },
  {
    icon: "📣",
    label: "Marketing",
    items: ["Pedido de reseña en Google después de cada visita", "Publicaciones para Instagram: ofertas, espacios libres y lista de precios"],
  },
];

const PRO: Group[] = [
  {
    icon: "🐾",
    label: "Clientes y mascotas",
    items: [
      "Fichas de clientes con notas e historial completo",
      "Vacunas con alerta de vencimiento",
      "Importa tus clientes desde otro programa o una hoja de cálculo",
      "Dificultad, tiempo de grooming y notas de salud en cada cita",
      "Etiquetas: frecuente, antiguo, el que más gasta, no se presenta",
    ],
  },
  {
    icon: "📅",
    label: "Agenda",
    items: [
      "Próximas citas con lo que vas a ganar",
      "Citas recurrentes: “cada 6 semanas” con un clic",
      "Lista de espera que llena las cancelaciones",
      "Cancela una cita con un toque y el cliente recibe aviso",
      "Maneja tu día completo desde el celular",
    ],
  },
  {
    icon: "💳",
    label: "Pagos",
    items: [
      "Facturas que revisas y envías después de cada visita",
      "Pagos con tarjeta y propina, por link o código QR",
      "Tarjeta guardada y cargo por no presentarse",
      "Tus impuestos agregados a cada factura",
    ],
  },
  { icon: "🔔", label: "Mensajes", items: ["Textos al cliente con un toque, desde tu propio celular", "Reporte de grooming con fotos después de cada visita"] },
  { icon: "🌐", label: "Tu página web", items: ["Una foto en cada servicio", "Descripciones debajo de tus fotos", "Sin la marca SimpleBookMe en tu página ni en tus correos"] },
  { icon: "📣", label: "Ventas", items: ["Precios de oferta en cualquier servicio o paquete", "Tienda: vende productos y llévalos a la cita"] },
];

const PRO_MOBILE: Group[] = [
  {
    icon: "🗺️",
    label: "Rutas",
    items: [
      "Mapa de tu día con todas las paradas",
      "Optimiza tu ruta: los clientes aceptan el nuevo horario con un toque",
      "Kilómetros o millas del día y navegación con Google Maps",
      "Reporte mensual de distancia y cargos (CSV)",
    ],
  },
  {
    icon: "🚗",
    label: "Distancia y zonas",
    items: [
      "Dirección del cliente, cargo por distancia y distancia máxima",
      "Tiempo de manejo bloqueado entre citas",
      "Días por zona: cada área en sus días",
      "Horarios “estamos cerca” que mantienen tu ruta corta",
      "“Dónde trabajamos” en tu página, con cálculo del cargo",
    ],
  },
  {
    icon: "📶",
    label: "Tu día en la calle",
    items: [
      "Tu día guardado en el celular, aunque no tengas señal (protegido con PIN)",
      "Correo cada mañana con tu día completo",
      "Aviso de “hora de salir” antes de cada cita",
      "Correos de “voy en camino” y “llego tarde” con un toque",
    ],
  },
];

const FAQ = [
  {
    q: "¿Cómo funcionan los 100 grooms gratis?",
    a: `Creas tu página sin tarjeta y sin crear cuenta. Tus primeros ${FREE_BOOKINGS} grooms son gratis con todas las funciones Pro, durante un máximo de ${TRIAL_DAYS} días. Las citas canceladas no cuentan. Después eliges Basic o Pro; si no eliges, tu página sigue en línea pero las reservas en línea se pausan.`,
  },
  { q: "¿Hay contrato o comisión?", a: "No. Pagas mes a mes, cancelas cuando quieras y no cobramos comisión por cita." },
  {
    q: "¿El programa está en español?",
    a: "Sí. Tu panel, la agenda, los correos que recibes y la página para tus clientes están en español.",
  },
  { q: "¿Los precios incluyen impuestos?", a: "Los precios están en dólares (USD), más impuestos aplicables." },
];

function GroupList({ groups }: { groups: Group[] }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {groups.map((g) => (
        <li key={g.label}>
          <details className="group">
            <summary className="flex cursor-pointer list-none items-start gap-2.5 rounded-lg py-1 text-[15px] text-slate-700 marker:hidden">
              <span aria-hidden="true" className="font-bold text-teal-700">
                ✓
              </span>
              <span className="flex-1">
                {g.label}
                <span className="text-slate-400"> · {g.items.length}</span>
              </span>
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-400 text-xs font-bold text-slate-500 group-open:border-teal-700 group-open:bg-teal-700 group-open:text-white"
              >
                ?
              </span>
            </summary>
            <ul className="mb-2 ml-6 mt-1 flex flex-col gap-1.5 border-l-2 border-teal-100 pl-3">
              {g.items.map((i) => (
                <li key={i} className="text-sm text-slate-700">
                  {i}
                </li>
              ))}
            </ul>
          </details>
        </li>
      ))}
    </ul>
  );
}

export default function SpanishPricing() {
  return (
    <div lang="es" className="bg-white text-slate-900">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Inicio", path: "/" },
          { name: "Peluquería canina", path: "/pet-grooming/es/peluqueria-canina" },
          { name: "Precios", path: PATH },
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

      <section className="mx-auto flex max-w-4xl flex-col gap-4 px-6 pb-12 pt-12 text-center md:pt-16">
        <Link href="/pet-grooming/es/peluqueria-canina" className="text-sm font-semibold text-teal-700 hover:underline">
          ← SimpleBookMe para groomers
        </Link>
        <h1 className="text-4xl font-extrabold tracking-tight text-balance md:text-5xl">Planes simples. Sin comisión.</h1>
        <p className="mx-auto max-w-xl text-lg text-slate-700">
          Tus primeros {FREE_BOOKINGS} grooms son gratis, con todas las funciones Pro. Sin tarjeta y sin crear cuenta. Después eliges el plan
          que te conviene.
        </p>
      </section>

      <section className="mx-auto max-w-4xl px-6 pb-16">
        <div className="grid gap-5 md:grid-cols-2">
          {/* Basic */}
          <div className="flex flex-col rounded-3xl border border-slate-200 bg-white p-7">
            <h2 className="text-lg font-semibold">Basic</h2>
            <p className="mt-1 text-sm text-slate-600">Todo para recibir reservas en línea.</p>
            <p className="mt-4">
              <span className="text-5xl font-extrabold tracking-tight">{formatPlanPrice(PET_PLANS.basic)}</span>
              <span className="text-slate-600"> / mes</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">USD, más impuestos</p>
            <Link href={SETUP} className="mt-5 block rounded-xl border border-teal-700 px-6 py-4 text-center font-semibold text-teal-700 transition hover:bg-teal-50">
              Empezar gratis
            </Link>
            <div className="mt-5">
              <GroupList groups={BASIC} />
            </div>
            <p className="mt-2 text-xs text-slate-500">Toca ? para ver qué incluye cada grupo.</p>
          </div>

          {/* Pro */}
          <div className="relative flex flex-col rounded-3xl border border-teal-600 bg-white p-7 shadow-[0_24px_48px_-24px_rgba(15,118,110,0.45)] ring-1 ring-teal-600">
            <span className="absolute -top-3 left-6 rounded-full bg-teal-700 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">El más elegido</span>
            <h2 className="text-lg font-semibold">Pro</h2>
            <p className="mt-1 text-sm text-slate-600">Para groomers ocupados y móviles.</p>
            <p className="mt-4">
              <span className="text-5xl font-extrabold tracking-tight">{formatPlanPrice(PET_PLANS.pro)}</span>
              <span className="text-slate-600"> / mes</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">USD, más impuestos</p>
            <Link href={SETUP} className="mt-5 block rounded-xl bg-teal-700 px-6 py-4 text-center font-semibold text-white transition hover:bg-teal-800">
              Empezar gratis: {FREE_BOOKINGS} grooms
            </Link>
            <p className="mt-5 text-sm font-semibold text-slate-900">Todo lo de Basic, y además:</p>
            <div className="mt-2">
              <GroupList groups={PRO} />
            </div>
            <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <span aria-hidden="true">🚐</span> Para groomers móviles
            </p>
            <div className="mt-2">
              <GroupList groups={PRO_MOBILE} />
            </div>
            <p className="mt-5 rounded-xl bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900">
              Tus primeros {FREE_BOOKINGS} grooms son gratis, con todo lo de Pro.
            </p>
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">Precios en USD, más impuestos · Cambia o cancela cuando quieras</p>
      </section>

      <section className="border-y border-slate-200 bg-stone-50">
        <div className="mx-auto grid max-w-4xl gap-8 px-6 py-14 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Todo en español</h2>
            <p className="mt-2 text-slate-700">
              Tu panel, la agenda, los recordatorios y la página donde tus clientes reservan están en español.
            </p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <Link href={SETUP} className="block rounded-xl bg-teal-700 px-6 py-4 text-center font-semibold text-white transition hover:bg-teal-800">
              Crear mi página gratis
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-16">
        <h2 className="text-2xl font-bold tracking-tight">Preguntas frecuentes</h2>
        <div className="mt-5 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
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
    </div>
  );
}
