import type { ClientLanguage } from "../languages";

/*
 * Search titles and descriptions of a pet grooming site in its client
 * language (app/lib/generateSeo.ts for the homepage, app/lib/customerMetadata.ts
 * for the other pages). English sites keep the original wording there.
 */

type SeoText = {
  category: string; // "Dog Grooming" in English: what people search for
  mobileCategory: string; // the groomer travels to clients: "Mobile Dog Grooming"
  catCategory: string; // cats only (app/lib/petKinds.ts): "Cat Grooming"
  mobileCatCategory: string;
  categoryIn: (category: string, location: string) => string;
  homeDescription: (business: string, services: string, location: string) => string;
  aboutTitle: (business: string) => string;
  aboutDescription: (business: string, location: string) => string;
  pricingTitle: string;
  pricingDescription: (list: string, business: string, location: string) => string;
  galleryTitle: string;
  galleryDescription: (beforeAfter: boolean, business: string, location: string) => string;
  scheduleTitle: string;
  scheduleDescription: (business: string, location: string) => string;
  bookingTitle: string;
  bookingDescription: (list: string, business: string, location: string) => string;
  ourBusiness: string;
};

const en: SeoText = {
  category: "Dog Grooming",
  mobileCategory: "Mobile Dog Grooming",
  catCategory: "Cat Grooming",
  mobileCatCategory: "Mobile Cat Grooming",
  categoryIn: (c, l) => `${c} in ${l}`,
  homeDescription: (b, s, l) => `${b} offers ${s || "dog and cat grooming"}${l ? ` in ${l}` : ""}. Book online today.`,
  aboutTitle: (b) => `About ${b}`,
  aboutDescription: (b, l) => `Learn about ${b}${l ? `, serving ${l}` : ""}. View services, prices and book an appointment online.`,
  pricingTitle: "Services & Pricing",
  pricingDescription: (list, b, l) =>
    list ? `Prices for ${list} at ${b}${l ? ` in ${l}` : ""}. Book your appointment online.` : `View services and prices for ${b}${l ? ` in ${l}` : ""}. Book your appointment online.`,
  galleryTitle: "Gallery",
  galleryDescription: (ba, b, l) => `See photos${ba ? " and before-and-after results" : ""} of work by ${b}${l ? ` in ${l}` : ""}. Book your appointment online.`,
  scheduleTitle: "Availability & Hours",
  scheduleDescription: (b, l) => `Check available appointment times for ${b}${l ? ` in ${l}` : ""} and book online.`,
  bookingTitle: "Book an Appointment",
  bookingDescription: (list, b, l) =>
    list
      ? `Book ${list} with ${b}${l ? ` in ${l}` : ""}. Choose a service and your preferred time online.`
      : `Book an appointment with ${b}${l ? ` in ${l}` : ""}. Choose a service and your preferred time online.`,
  ourBusiness: "Our business",
};

export const seo: Record<ClientLanguage, SeoText> = {
  en,
  es: {
    category: "Peluquería canina",
    mobileCategory: "Peluquería canina a domicilio",
    catCategory: "Peluquería felina",
    mobileCatCategory: "Peluquería felina a domicilio",
    categoryIn: (c, l) => `${c} en ${l}`,
    homeDescription: (b, s, l) => `${b} ofrece ${s || "grooming"}${l ? ` en ${l}` : ""}. Reserva tu cita en línea hoy.`,
    aboutTitle: (b) => `Sobre ${b}`,
    aboutDescription: (b, l) => `Conoce a ${b}${l ? `, en ${l}` : ""}. Consulta servicios y precios, y reserva tu cita en línea.`,
    pricingTitle: "Servicios y precios",
    pricingDescription: (list, b, l) =>
      list ? `Precios de ${list} en ${b}${l ? `, ${l}` : ""}. Reserva tu cita en línea.` : `Consulta los servicios y precios de ${b}${l ? ` en ${l}` : ""}. Reserva tu cita en línea.`,
    galleryTitle: "Galería",
    galleryDescription: (ba, b, l) => `Mira fotos${ba ? " y resultados de antes y después" : ""} del trabajo de ${b}${l ? ` en ${l}` : ""}. Reserva tu cita en línea.`,
    scheduleTitle: "Horario y disponibilidad",
    scheduleDescription: (b, l) => `Consulta los horarios disponibles de ${b}${l ? ` en ${l}` : ""} y reserva en línea.`,
    bookingTitle: "Reservar una cita",
    bookingDescription: (list, b, l) =>
      list ? `Reserva ${list} con ${b}${l ? ` en ${l}` : ""}. Elige el servicio y el horario en línea.` : `Reserva una cita con ${b}${l ? ` en ${l}` : ""}. Elige el servicio y el horario en línea.`,
    ourBusiness: "Nuestro negocio",
  },
  pt: {
    category: "Banho e tosa",
    mobileCategory: "Banho e tosa a domicílio",
    catCategory: "Banho e tosa para gatos",
    mobileCatCategory: "Banho e tosa para gatos a domicílio",
    categoryIn: (c, l) => `${c} em ${l}`,
    homeDescription: (b, s, l) => `${b} oferece ${s || "banho e tosa"}${l ? ` em ${l}` : ""}. Agende on-line hoje mesmo.`,
    aboutTitle: (b) => `Sobre ${b}`,
    aboutDescription: (b, l) => `Conheça ${b}${l ? `, em ${l}` : ""}. Veja serviços e preços e agende on-line.`,
    pricingTitle: "Serviços e preços",
    pricingDescription: (list, b, l) =>
      list ? `Preços de ${list} em ${b}${l ? `, ${l}` : ""}. Agende on-line.` : `Veja os serviços e preços de ${b}${l ? ` em ${l}` : ""}. Agende on-line.`,
    galleryTitle: "Galeria",
    galleryDescription: (ba, b, l) => `Veja fotos${ba ? " e resultados de antes e depois" : ""} do trabalho de ${b}${l ? ` em ${l}` : ""}. Agende on-line.`,
    scheduleTitle: "Horários",
    scheduleDescription: (b, l) => `Veja os horários disponíveis de ${b}${l ? ` em ${l}` : ""} e agende on-line.`,
    bookingTitle: "Agendar horário",
    bookingDescription: (list, b, l) =>
      list ? `Agende ${list} com ${b}${l ? ` em ${l}` : ""}. Escolha o serviço e o horário on-line.` : `Agende um horário com ${b}${l ? ` em ${l}` : ""}. Escolha o serviço e o horário on-line.`,
    ourBusiness: "Nosso negócio",
  },
  de: {
    category: "Hundesalon",
    mobileCategory: "Mobile Hundepflege",
    catCategory: "Katzenpflege",
    mobileCatCategory: "Mobile Katzenpflege",
    categoryIn: (c, l) => `${c} in ${l}`,
    homeDescription: (b, s, l) => `${b} bietet ${s || "Hundepflege"}${l ? ` in ${l}` : ""}. Jetzt online Termin buchen.`,
    aboutTitle: (b) => `Über ${b}`,
    aboutDescription: (b, l) => `Lernen Sie ${b}${l ? ` in ${l}` : ""} kennen. Leistungen, Preise und Termine online.`,
    pricingTitle: "Leistungen & Preise",
    pricingDescription: (list, b, l) =>
      list ? `Preise für ${list} bei ${b}${l ? ` in ${l}` : ""}. Termin online buchen.` : `Leistungen und Preise von ${b}${l ? ` in ${l}` : ""}. Termin online buchen.`,
    galleryTitle: "Galerie",
    galleryDescription: (ba, b, l) => `Fotos${ba ? " und Vorher-Nachher-Ergebnisse" : ""} von ${b}${l ? ` in ${l}` : ""}. Termin online buchen.`,
    scheduleTitle: "Öffnungszeiten",
    scheduleDescription: (b, l) => `Freie Termine bei ${b}${l ? ` in ${l}` : ""} ansehen und online buchen.`,
    bookingTitle: "Termin buchen",
    bookingDescription: (list, b, l) =>
      list ? `${list} bei ${b}${l ? ` in ${l}` : ""} buchen. Leistung und Wunschzeit online wählen.` : `Termin bei ${b}${l ? ` in ${l}` : ""} buchen. Leistung und Wunschzeit online wählen.`,
    ourBusiness: "Unser Geschäft",
  },
  fr: {
    category: "Toilettage",
    mobileCategory: "Toilettage à domicile",
    catCategory: "Toilettage pour chats",
    mobileCatCategory: "Toilettage pour chats à domicile",
    categoryIn: (c, l) => `${c} à ${l}`,
    homeDescription: (b, s, l) => `${b} offre ${s || "le toilettage"}${l ? ` à ${l}` : ""}. Réservez en ligne dès aujourd’hui.`,
    aboutTitle: (b) => `À propos de ${b}`,
    aboutDescription: (b, l) => `Découvrez ${b}${l ? `, à ${l}` : ""}. Services, tarifs et réservation en ligne.`,
    pricingTitle: "Services et tarifs",
    pricingDescription: (list, b, l) =>
      list ? `Tarifs de ${list} chez ${b}${l ? ` à ${l}` : ""}. Réservez en ligne.` : `Services et tarifs de ${b}${l ? ` à ${l}` : ""}. Réservez en ligne.`,
    galleryTitle: "Galerie",
    galleryDescription: (ba, b, l) => `Photos${ba ? " et résultats avant-après" : ""} du travail de ${b}${l ? ` à ${l}` : ""}. Réservez en ligne.`,
    scheduleTitle: "Horaires",
    scheduleDescription: (b, l) => `Consultez les plages disponibles chez ${b}${l ? ` à ${l}` : ""} et réservez en ligne.`,
    bookingTitle: "Prendre rendez-vous",
    bookingDescription: (list, b, l) =>
      list ? `Réservez ${list} chez ${b}${l ? ` à ${l}` : ""}. Choisissez le service et l’heure en ligne.` : `Prenez rendez-vous chez ${b}${l ? ` à ${l}` : ""}. Choisissez le service et l’heure en ligne.`,
    ourBusiness: "Notre entreprise",
  },
  ar: {
    category: "تجميل الحيوانات الأليفة",
    mobileCategory: "تجميل الحيوانات الأليفة المتنقل",
    catCategory: "تجميل القطط",
    mobileCatCategory: "تجميل القطط المتنقل",
    categoryIn: (c, l) => `${c} في ${l}`,
    homeDescription: (b, s, l) => `يقدم ${b} ${s ? `خدمات ${s}` : "تجميل الكلاب والقطط"}${l ? ` في ${l}` : ""}. احجز موعدك عبر الإنترنت اليوم.`,
    aboutTitle: (b) => `عن ${b}`,
    aboutDescription: (b, l) => `تعرّف على ${b}${l ? `، نخدم ${l}` : ""}. اطّلع على الخدمات والأسعار واحجز موعدك عبر الإنترنت.`,
    pricingTitle: "الخدمات والأسعار",
    pricingDescription: (list, b, l) =>
      list ? `أسعار ${list} لدى ${b}${l ? ` في ${l}` : ""}. احجز موعدك عبر الإنترنت.` : `اطّلع على خدمات وأسعار ${b}${l ? ` في ${l}` : ""}. احجز موعدك عبر الإنترنت.`,
    galleryTitle: "معرض الصور",
    galleryDescription: (ba, b, l) => `شاهد صور${ba ? " ونتائج قبل وبعد" : ""} أعمال ${b}${l ? ` في ${l}` : ""}. احجز موعدك عبر الإنترنت.`,
    scheduleTitle: "المواعيد وساعات العمل",
    scheduleDescription: (b, l) => `اطّلع على المواعيد المتاحة لدى ${b}${l ? ` في ${l}` : ""} واحجز عبر الإنترنت.`,
    bookingTitle: "احجز موعدًا",
    bookingDescription: (list, b, l) =>
      list
        ? `احجز ${list} مع ${b}${l ? ` في ${l}` : ""}. اختر الخدمة والوقت المناسب لك عبر الإنترنت.`
        : `احجز موعدًا مع ${b}${l ? ` في ${l}` : ""}. اختر الخدمة والوقت المناسب لك عبر الإنترنت.`,
    ourBusiness: "نشاطنا",
  },
};
