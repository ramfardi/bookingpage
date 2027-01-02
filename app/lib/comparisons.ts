import { FREE_BOOKINGS } from "./petPlans";

/*
 * "How we compare" tables (components/pet/marketing/PetComparison.tsx):
 * SimpleBookMe Pro next to three other grooming tools, per marketing site.
 *
 * - English (/pet-grooming): MoeGo, DaySmart Pet, Gingr.
 * - Spanish (/es/estetica-canina): AgendaPro (Latin America), EasyWeek and
 *   Gespet (Spain), the Spanish-language tools groomers use.
 *
 * Facts about other products come only from their public websites, pricing
 * pages and reviews, as of comparedOn. Rows where they're better are
 * included on purpose. If a feature isn't listed publicly, the cell says
 * "not listed" rather than claiming it doesn't exist. No real prices: price
 * levels only ($ to $$$$). Re-check every few months.
 */

export type Mark = "yes" | "paid" | "partial" | "no" | "unlisted";
export type ComparisonCell = { mark: Mark; note?: string; price?: 1 | 2 | 3 | 4 }; // price: $ to $$$$, cheapest to most expensive
export type ComparisonRow = { feature: string; cells: [ComparisonCell, ComparisonCell, ComparisonCell, ComparisonCell] };

export type ComparisonData = {
  lang: "en" | "es" | "fr";
  comparedOn: string;
  columns: [string, string, string, string];
  rows: ComparisonRow[];
  text: {
    eyebrow: string;
    h2: string;
    intro: string;
    caption: string;
    feature: string;
    swipe: string;
    marks: Record<Mark, string>;
    priceLevels: [string, string, string, string]; // least to most expensive
    footnote: string; // before the email
    footnoteAfter: string;
    startFree: string;
    allFeatures: string;
    fullPage: string;
  };
};

export const COMPARISON_EN: ComparisonData = {
  lang: "en",
  comparedOn: "January 2027",
  columns: ["SimpleBookMe Pro", "MoeGo", "DaySmart Pet", "Gingr"],
  rows: [
    {
      feature: "Price per month",
      cells: [
        { mark: "yes", price: 1 },
        { mark: "paid", price: 3, note: "Per van or per location" },
        { mark: "paid", price: 2 },
        { mark: "paid", price: 4, note: "Grooming plan" },
      ],
    },
    {
      feature: "Free to start",
      cells: [
        { mark: "yes", note: `First ${FREE_BOOKINGS} bookings, no card` },
        { mark: "no", note: "No free plan" },
        { mark: "yes", note: "14-day trial" },
        { mark: "unlisted", note: "Demo first" },
      ],
    },
    { feature: "Online booking and automatic reminders", cells: [{ mark: "yes" }, { mark: "yes" }, { mark: "yes" }, { mark: "yes" }] },
    {
      feature: "Text reminders (SMS)",
      cells: [
        { mark: "partial", note: "Canada only (Pro Plus); email everywhere" },
        { mark: "yes", note: "Texts included" },
        { mark: "yes", note: "Texts included" },
        { mark: "paid", note: "Add-on" },
      ],
    },
    {
      feature: "Two-way texting with clients",
      cells: [{ mark: "partial", note: "Canada only (Pro Plus)" }, { mark: "yes" }, { mark: "paid", note: "Higher plan" }, { mark: "paid", note: "Add-on" }],
    },
    {
      feature: "Route optimization for mobile groomers",
      cells: [{ mark: "yes", note: "Shorter order, clients accept in one tap" }, { mark: "yes" }, { mark: "partial", note: "Maps and directions" }, { mark: "unlisted" }],
    },
    { feature: "Earnings reports by week, month and year", cells: [{ mark: "yes" }, { mark: "yes" }, { mark: "yes" }, { mark: "yes" }] },
    {
      feature: "Commissions, tips and hourly pay for your team",
      cells: [
        { mark: "yes", note: "A new rate never changes past pay. Small fee per groomer" },
        { mark: "yes", note: "A new rate recalculates past pay" },
        { mark: "paid", note: "Higher plan" },
        { mark: "partial", note: "Payroll and hours" },
      ],
    },
    {
      feature: "Expenses, real profit and tax set-aside",
      cells: [
        { mark: "yes", note: "Monthly repeats, profit after team pay" },
        { mark: "unlisted", note: "Through QuickBooks" },
        { mark: "paid", note: "Expense tracking on top plan" },
        { mark: "unlisted", note: "Through QuickBooks" },
      ],
    },
    {
      feature: "Sales tax report",
      cells: [
        { mark: "yes", note: "Canada (GST/HST, QST, PST) and VAT/GST estimate" },
        { mark: "partial", note: "Tax synced to QuickBooks" },
        { mark: "yes", note: "Sales tax report" },
        { mark: "partial", note: "In sales receipt report" },
      ],
    },
    {
      feature: "Year-end file for your accountant",
      cells: [{ mark: "yes", note: "One CSV, plus a January summary email" }, { mark: "unlisted" }, { mark: "unlisted" }, { mark: "unlisted" }],
    },
    {
      feature: "QuickBooks connection",
      cells: [
        { mark: "no", note: "CSV exports your accountant can import" },
        { mark: "yes", note: "Automatic sync" },
        { mark: "paid", note: "Add-on on some plans" },
        { mark: "partial", note: "File export via a paid third-party app" },
      ],
    },
    {
      feature: "Native phone app",
      cells: [{ mark: "no", note: "Works in your phone's browser, add to home screen" }, { mark: "yes" }, { mark: "yes" }, { mark: "yes" }],
    },
    {
      feature: "Card terminal / Tap to Pay built in",
      cells: [{ mark: "no", note: "Use your own terminal; online card payments included" }, { mark: "yes" }, { mark: "yes" }, { mark: "yes" }],
    },
    {
      feature: "Daycare and boarding",
      cells: [{ mark: "no", note: "Made for grooming only" }, { mark: "paid", note: "Custom pricing" }, { mark: "paid", note: "Add-on" }, { mark: "yes" }],
    },
  ],
  text: {
    eyebrow: "How we compare",
    h2: "SimpleBookMe Pro vs MoeGo, DaySmart Pet and Gingr",
    intro: "The grooming essentials for a fraction of the price. Here's an honest side-by-side, including where the others do more.",
    caption: "Pet grooming software compared: SimpleBookMe Pro, MoeGo, DaySmart Pet and Gingr",
    feature: "Feature",
    swipe: "Swipe to compare →",
    marks: {
      yes: "Included",
      paid: "Costs more: a higher plan or an add-on",
      partial: "Partly",
      no: "Not available",
      unlisted: "Not listed on their website",
    },
    priceLevels: ["Least expensive", "Less expensive", "More expensive", "Most expensive"],
    footnote:
      "Based on each company's public website, pricing and reviews as of January 2027. Price levels compare each one's entry plan for a grooming business, in US dollars, with SimpleBookMe Pro, and prices can change. MoeGo, DaySmart Pet and Gingr are trademarks of their owners; we're not affiliated with them. Something out of date? Tell us at",
    footnoteAfter: "and we'll fix it.",
    startFree: `Start free: ${FREE_BOOKINGS} grooms on us`,
    allFeatures: "See all Pro features",
    fullPage: "Full comparison and FAQ →",
  },
};

export const COMPARISON_ES: ComparisonData = {
  lang: "es",
  comparedOn: "enero de 2027",
  columns: ["SimpleBookMe Pro", "AgendaPro", "EasyWeek", "Gespet"],
  rows: [
    {
      feature: "Precio al mes",
      cells: [
        { mark: "yes", price: 1, note: "Plan Pro, sin comisión por cita" },
        { mark: "paid", price: 1, note: "Para 1 profesional; sube con cada uno" },
        { mark: "yes", price: 1, note: "Tiene plan gratis" },
        { mark: "paid", price: 2, note: "Por módulo" },
      ],
    },
    {
      feature: "Gratis para empezar",
      cells: [
        { mark: "yes", note: `Tus primeros ${FREE_BOOKINGS} servicios, sin tarjeta` },
        { mark: "yes", note: "Prueba de 14 días" },
        { mark: "yes", note: "Plan gratis" },
        { mark: "unlisted" },
      ],
    },
    {
      feature: "Hecho para estética canina",
      cells: [
        { mark: "yes", note: "Fichas de mascotas, precio por tamaño y pelo" },
        { mark: "partial", note: "Para salones y spas en general" },
        { mark: "partial", note: "Para muchos negocios, con opción para mascotas" },
        { mark: "yes", note: "Fichas detalladas de cada mascota" },
      ],
    },
    { feature: "Citas en línea y recordatorios automáticos", cells: [{ mark: "yes" }, { mark: "yes" }, { mark: "yes" }, { mark: "yes" }] },
    {
      feature: "Recordatorios por WhatsApp",
      cells: [
        { mark: "partial", note: "WhatsApp en un toque desde tu celular; recordatorios automáticos por correo" },
        { mark: "yes" },
        { mark: "yes" },
        { mark: "unlisted" },
      ],
    },
    {
      feature: "Rutas optimizadas para groomers a domicilio",
      cells: [{ mark: "yes", note: "Un orden más corto; el cliente acepta con un toque" }, { mark: "unlisted" }, { mark: "unlisted" }, { mark: "unlisted" }],
    },
    {
      feature: "Comisiones, propinas y pago por hora del equipo",
      cells: [
        { mark: "yes", note: "Un cambio de tarifa no cambia los pagos pasados" },
        { mark: "yes" },
        { mark: "unlisted" },
        { mark: "unlisted" },
      ],
    },
    {
      feature: "Gastos, utilidad real y cuánto apartar para impuestos",
      cells: [{ mark: "yes", note: "Gastos mensuales que se repiten solos" }, { mark: "unlisted" }, { mark: "unlisted" }, { mark: "unlisted" }],
    },
    {
      feature: "Estimación de IVA",
      cells: [
        { mark: "yes", note: "México, América Latina y España, con tasas editables" },
        { mark: "unlisted" },
        { mark: "unlisted" },
        { mark: "partial", note: "Desglose de impuesto en los precios" },
      ],
    },
    {
      feature: "Paquete de fin de año para tu contador",
      cells: [{ mark: "yes", note: "Un CSV y un resumen por correo cada enero" }, { mark: "unlisted" }, { mark: "unlisted" }, { mark: "unlisted" }],
    },
    {
      feature: "App nativa para el celular",
      cells: [
        { mark: "no", note: "Funciona en el navegador del celular; se agrega a la pantalla de inicio" },
        { mark: "yes" },
        { mark: "yes" },
        { mark: "partial", note: "En el navegador, con app de caja" },
      ],
    },
    {
      feature: "Guardería y hotel de mascotas",
      cells: [{ mark: "no", note: "Solo estética canina" }, { mark: "unlisted" }, { mark: "yes" }, { mark: "yes", note: "Módulo de guardería" }],
    },
  ],
  text: {
    eyebrow: "Cómo nos comparamos",
    h2: "SimpleBookMe Pro vs AgendaPro, EasyWeek y Gespet",
    intro: "Lo esencial para tu estética canina, a un precio justo. Una comparación honesta, incluido lo que los otros hacen mejor.",
    caption: "Software para estética canina comparado: SimpleBookMe Pro, AgendaPro, EasyWeek y Gespet",
    feature: "Función",
    swipe: "Desliza para comparar →",
    marks: {
      yes: "Incluido",
      paid: "Cuesta más: un plan superior o un extra",
      partial: "En parte",
      no: "No disponible",
      unlisted: "No aparece en su sitio web",
    },
    priceLevels: ["El más económico", "Económico", "Más caro", "El más caro"],
    footnote:
      "Según el sitio web, los precios y las reseñas públicas de cada empresa en enero de 2027. Los niveles de precio comparan el plan de entrada de cada uno para una estética canina, en dólares estadounidenses, con SimpleBookMe Pro, y los precios pueden cambiar. AgendaPro, EasyWeek y Gespet son marcas de sus dueños; no tenemos relación con ellas. ¿Algo está desactualizado? Escríbenos a",
    footnoteAfter: "y lo corregimos.",
    startFree: `Empieza gratis: ${FREE_BOOKINGS} servicios gratis`,
    allFeatures: "Ver todas las funciones Pro",
    fullPage: "Comparación completa y preguntas →",
  },
};

export const COMPARISON_FR: ComparisonData = {
  lang: "fr",
  comparedOn: "janvier 2027",
  columns: ["SimpleBookMe Pro", "DogPlanner", "Planipets Pro", "Woofix"],
  rows: [
    {
      feature: "Prix par mois",
      cells: [
        { mark: "yes", price: 1, note: "Forfait Pro, sans commission" },
        { mark: "paid", price: 2, note: "Aussi un plan gratuit limité" },
        { mark: "paid", price: 2, note: "Après l’essai gratuit" },
        { mark: "yes", price: 1, note: "Logiciel gratuit, textos payés à l’unité" },
      ],
    },
    {
      feature: "Gratuit pour commencer",
      cells: [
        { mark: "yes", note: `${FREE_BOOKINGS} premiers toilettages, sans carte` },
        { mark: "yes", note: "Plan gratuit ou essai d’un mois" },
        { mark: "yes", note: "3 mois d’essai" },
        { mark: "yes", note: "Gratuit" },
      ],
    },
    { feature: "Conçu pour le toilettage", cells: [{ mark: "yes" }, { mark: "yes" }, { mark: "yes" }, { mark: "yes", note: "Prix selon la race" }] },
    { feature: "Réservation en ligne et rappels automatiques", cells: [{ mark: "yes" }, { mark: "yes" }, { mark: "yes" }, { mark: "yes" }] },
    {
      feature: "Rappels par texto (SMS)",
      cells: [
        { mark: "partial", note: "Canada seulement (Pro Plus); courriel partout" },
        { mark: "yes", note: "Textos inclus, puis à l’unité" },
        { mark: "yes" },
        { mark: "paid", note: "Payés à l’unité" },
      ],
    },
    {
      feature: "Optimisation des trajets pour toiletteurs mobiles",
      cells: [{ mark: "yes", note: "Ordre plus court, clients qui acceptent en un geste" }, { mark: "unlisted" }, { mark: "unlisted" }, { mark: "unlisted" }],
    },
    {
      feature: "Acompte et paiement en ligne",
      cells: [{ mark: "yes" }, { mark: "unlisted" }, { mark: "yes" }, { mark: "unlisted" }],
    },
    {
      feature: "Commissions, pourboires et paie horaire de l’équipe",
      cells: [{ mark: "yes", note: "Un nouveau taux ne change jamais la paie passée" }, { mark: "unlisted" }, { mark: "unlisted" }, { mark: "unlisted" }],
    },
    {
      feature: "Dépenses, vrai profit et montant à mettre de côté pour l’impôt",
      cells: [{ mark: "yes", note: "Dépenses mensuelles qui reviennent seules" }, { mark: "unlisted" }, { mark: "unlisted" }, { mark: "unlisted" }],
    },
    {
      feature: "Estimation des taxes à remettre",
      cells: [{ mark: "yes", note: "TPS/TVQ au Québec, TVA en France, taux modifiables" }, { mark: "unlisted" }, { mark: "unlisted" }, { mark: "unlisted" }],
    },
    {
      feature: "Dossier de fin d’année pour votre comptable",
      cells: [{ mark: "yes", note: "Un CSV et un résumé par courriel chaque janvier" }, { mark: "unlisted" }, { mark: "unlisted" }, { mark: "unlisted" }],
    },
    {
      feature: "Gestion du stock de produits",
      cells: [{ mark: "partial", note: "Boutique, sans gestion de stock" }, { mark: "unlisted" }, { mark: "yes" }, { mark: "unlisted" }],
    },
    {
      feature: "Synchronisation Google Agenda",
      cells: [{ mark: "partial", note: "Invitations de calendrier, sans synchronisation" }, { mark: "unlisted" }, { mark: "yes" }, { mark: "unlisted" }],
    },
  ],
  text: {
    eyebrow: "Comment on se compare",
    h2: "SimpleBookMe Pro vs DogPlanner, Planipets Pro et Woofix",
    intro: "L’essentiel pour votre entreprise de toilettage, à prix juste. Une comparaison honnête, y compris ce que les autres font mieux.",
    caption: "Logiciels de toilettage comparés : SimpleBookMe Pro, DogPlanner, Planipets Pro et Woofix",
    feature: "Fonctionnalité",
    swipe: "Glissez pour comparer →",
    marks: {
      yes: "Inclus",
      paid: "Coûte plus : un forfait supérieur ou un extra",
      partial: "En partie",
      no: "Non offert",
      unlisted: "Non indiqué sur leur site",
    },
    priceLevels: ["Le moins cher", "Peu cher", "Plus cher", "Le plus cher"],
    footnote:
      "Selon le site web, les tarifs et les avis publics de chaque entreprise en janvier 2027. Les niveaux de prix comparent le forfait d’entrée de chacun pour une entreprise de toilettage, en dollars américains, avec SimpleBookMe Pro, et les prix peuvent changer. DogPlanner, Planipets et Woofix sont des marques de leurs propriétaires; nous n’avons aucun lien avec eux. Une information n’est plus à jour? Écrivez-nous à",
    footnoteAfter: "et nous la corrigerons.",
    startFree: `Commencer : ${FREE_BOOKINGS} toilettages offerts`,
    allFeatures: "Voir toutes les fonctionnalités Pro",
    fullPage: "Comparaison complète et questions →",
  },
};

/* The compare pages, linked to each other with hreflang (same purpose, each market's own rivals). */
export const COMPARE_PAGES = {
  en: "/pet-grooming/compare",
  es: "/es/estetica-canina/comparar",
  fr: "/fr/toilettage/comparer",
} as const;

export const compareLanguages = (): Record<string, string> => ({
  en: `https://simplebookme.com${COMPARE_PAGES.en}`,
  "x-default": `https://simplebookme.com${COMPARE_PAGES.en}`,
  es: `https://simplebookme.com${COMPARE_PAGES.es}`,
  "es-MX": `https://simplebookme.com${COMPARE_PAGES.es}`,
  fr: `https://simplebookme.com${COMPARE_PAGES.fr}`,
  "fr-CA": `https://simplebookme.com${COMPARE_PAGES.fr}`,
});
