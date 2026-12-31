import type { ClientLanguage } from "../languages";

/*
 * Text that goes on the marketing images and captions the groomer posts for
 * their CLIENTS (Marketing tab: Instagram posts, before/after slides). In
 * the site's client language, like the website itself. English is the
 * original wording.
 */
export type MarketingContent = {
  // Before / after slides
  before: string;
  after: string;
  swipe: string;
  carouselCaption: (name: string, bookingUrl?: string) => string;
  // Instagram post templates
  saleHeadline: string;
  spotsHeadline: string;
  pricesHeadline: string;
  off: string; // under the big "20%"
  fullyBooked: string;
  moreOnSite: (n: number) => string;
  bookFooter: string; // bottom of every image
  today: string;
  bookLinkBio: string; // caption line
  messageUs: string;
  saleCaption: (o: { pct: number; item: string; now: string; was: string; ends: string }) => string;
  was: (price: string) => string; // "(was $85)"
  tags: (o: { mobile: boolean; city: string }) => string;
};

const city = (c: string) => c.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z]/g, "");

export const marketingContent: Record<ClientLanguage, MarketingContent> = {
  en: {
    before: "BEFORE",
    after: "AFTER",
    swipe: "swipe",
    carouselCaption: (name, url) =>
      [
        "Before ➡️ after 🐾 Swipe to see the glow-up! ✂️",
        "",
        name ? `Book your groom with ${name}${url ? `: ${url}` : " (link in bio)"}` : "Book your groom: link in bio",
        "",
        "#doggrooming #beforeandafter #dogsofinstagram #groomer #doggroomer #groomingtransformation #petgrooming",
      ].join("\n"),
    saleHeadline: "Limited-time offer",
    spotsHeadline: "Open spots this week",
    pricesHeadline: "Grooming prices",
    off: "OFF",
    fullyBooked: "Fully booked this week!",
    moreOnSite: (n) => `+ ${n} more on our website`,
    bookFooter: "Book online · link in bio",
    today: "Today",
    bookLinkBio: "Book online, link in bio 👆",
    messageUs: "Message us for the next opening.",
    saleCaption: ({ pct, item, now, was, ends }) => `🐾 ${pct}% off ${item}! Now ${now} (was ${was}).${ends ? ` ${ends}.` : ""}`,
    was: (p) => `(was ${p})`,
    tags: ({ mobile, city: c }) =>
      [c && `#${city(c)}doggroomer`, "#doggrooming", mobile ? "#mobiledoggrooming" : "#doggroomer", "#dogsofinstagram", "#groomday"].filter(Boolean).join(" "),
  },
  es: {
    before: "ANTES",
    after: "DESPUÉS",
    swipe: "desliza",
    carouselCaption: (name, url) =>
      [
        "Antes ➡️ después 🐾 ¡Desliza para ver el cambio! ✂️",
        "",
        name ? `Agenda tu cita con ${name}${url ? `: ${url}` : " (enlace en la bio)"}` : "Agenda tu cita: enlace en la bio",
        "",
        "#esteticacanina #antesydespues #perrosdeinstagram #groomer #peluqueriacanina #groomingcanino #mascotas",
      ].join("\n"),
    saleHeadline: "Oferta por tiempo limitado",
    spotsHeadline: "Horarios libres esta semana",
    pricesHeadline: "Precios de estética",
    off: "DESC.",
    fullyBooked: "¡Agenda llena esta semana!",
    moreOnSite: (n) => `+ ${n} más en nuestro sitio`,
    bookFooter: "Reserva en línea · enlace en la bio",
    today: "Hoy",
    bookLinkBio: "Reserva en línea, enlace en la bio 👆",
    messageUs: "Escríbenos para el próximo horario libre.",
    saleCaption: ({ pct, item, now, was, ends }) => `🐾 ¡${pct}% de descuento en ${item}! Ahora ${now} (antes ${was}).${ends ? ` ${ends}.` : ""}`,
    was: (p) => `(antes ${p})`,
    tags: ({ mobile, city: c }) =>
      [c && `#esteticacanina${city(c)}`, "#esteticacanina", mobile ? "#esteticacaninaadomicilio" : "#peluqueriacanina", "#perrosdeinstagram", "#groomer"].filter(Boolean).join(" "),
  },
  pt: {
    before: "ANTES",
    after: "DEPOIS",
    swipe: "arraste",
    carouselCaption: (name, url) =>
      [
        "Antes ➡️ depois 🐾 Arraste para ver a transformação! ✂️",
        "",
        name ? `Agende o banho e tosa com ${name}${url ? `: ${url}` : " (link na bio)"}` : "Agende o banho e tosa: link na bio",
        "",
        "#banhoetosa #antesedepois #cachorrosdoinstagram #tosa #petshop #groomer #pet",
      ].join("\n"),
    saleHeadline: "Oferta por tempo limitado",
    spotsHeadline: "Horários livres esta semana",
    pricesHeadline: "Preços de banho e tosa",
    off: "OFF",
    fullyBooked: "Agenda cheia esta semana!",
    moreOnSite: (n) => `+ ${n} no nosso site`,
    bookFooter: "Agende online · link na bio",
    today: "Hoje",
    bookLinkBio: "Agende online, link na bio 👆",
    messageUs: "Fale com a gente para o próximo horário.",
    saleCaption: ({ pct, item, now, was, ends }) => `🐾 ${pct}% off em ${item}! Agora ${now} (antes ${was}).${ends ? ` ${ends}.` : ""}`,
    was: (p) => `(antes ${p})`,
    tags: ({ mobile, city: c }) =>
      [c && `#banhoetosa${city(c)}`, "#banhoetosa", mobile ? "#banhoetosaemdomicilio" : "#tosa", "#cachorrosdoinstagram", "#groomer"].filter(Boolean).join(" "),
  },
  de: {
    before: "VORHER",
    after: "NACHHER",
    swipe: "wischen",
    carouselCaption: (name, url) =>
      [
        "Vorher ➡️ nachher 🐾 Wische, um die Verwandlung zu sehen! ✂️",
        "",
        name ? `Termin bei ${name} buchen${url ? `: ${url}` : " (Link in der Bio)"}` : "Termin buchen: Link in der Bio",
        "",
        "#hundefriseur #vorhernachher #hundeaufinstagram #hundesalon #groomer #hundepflege #fellpflege",
      ].join("\n"),
    saleHeadline: "Nur für kurze Zeit",
    spotsHeadline: "Freie Termine diese Woche",
    pricesHeadline: "Unsere Preise",
    off: "RABATT",
    fullyBooked: "Diese Woche ausgebucht!",
    moreOnSite: (n) => `+ ${n} weitere auf unserer Website`,
    bookFooter: "Online buchen · Link in der Bio",
    today: "Heute",
    bookLinkBio: "Online buchen, Link in der Bio 👆",
    messageUs: "Schreib uns für den nächsten freien Termin.",
    saleCaption: ({ pct, item, now, was, ends }) => `🐾 ${pct} % Rabatt auf ${item}! Jetzt ${now} (statt ${was}).${ends ? ` ${ends}.` : ""}`,
    was: (p) => `(statt ${p})`,
    tags: ({ mobile, city: c }) =>
      [c && `#hundefriseur${city(c)}`, "#hundefriseur", mobile ? "#mobilerhundefriseur" : "#hundesalon", "#hundeaufinstagram", "#hundepflege"].filter(Boolean).join(" "),
  },
  fr: {
    before: "AVANT",
    after: "APRÈS",
    swipe: "glissez",
    carouselCaption: (name, url) =>
      [
        "Avant ➡️ après 🐾 Glissez pour voir la transformation! ✂️",
        "",
        name ? `Réservez votre toilettage avec ${name}${url ? ` : ${url}` : " (lien dans la bio)"}` : "Réservez votre toilettage : lien dans la bio",
        "",
        "#toilettage #avantapres #chiensdinstagram #toiletteur #toilettagecanin #groomer #toilettagechien",
      ].join("\n"),
    saleHeadline: "Offre pour un temps limité",
    spotsHeadline: "Places libres cette semaine",
    pricesHeadline: "Nos prix de toilettage",
    off: "RABAIS",
    fullyBooked: "Complet cette semaine!",
    moreOnSite: (n) => `+ ${n} autres sur notre site`,
    bookFooter: "Réservez en ligne · lien dans la bio",
    today: "Aujourd'hui",
    bookLinkBio: "Réservez en ligne, lien dans la bio 👆",
    messageUs: "Écrivez-nous pour la prochaine place libre.",
    saleCaption: ({ pct, item, now, was, ends }) => `🐾 ${pct} % de rabais sur ${item}! Maintenant ${now} (au lieu de ${was}).${ends ? ` ${ends}.` : ""}`,
    was: (p) => `(au lieu de ${p})`,
    tags: ({ mobile, city: c }) =>
      [c && `#toilettage${city(c)}`, "#toilettage", mobile ? "#toilettagemobile" : "#toiletteur", "#chiensdinstagram", "#toilettagecanin"].filter(Boolean).join(" "),
  },
  ar: {
    before: "قبل",
    after: "بعد",
    swipe: "اسحب",
    carouselCaption: (name, url) =>
      [
        "قبل ⬅️ بعد 🐾 اسحب لترى الفرق! ✂️",
        "",
        name ? `احجز موعد التجميل مع ${name}${url ? `: ${url}` : " (الرابط في البايو)"}` : "احجز موعد التجميل: الرابط في البايو",
        "",
        "#تجميل_الكلاب #قبل_وبعد #تجميل_الحيوانات #حلاقة_الكلاب #كلاب #قطط #groomer",
      ].join("\n"),
    saleHeadline: "عرض لفترة محدودة",
    spotsHeadline: "مواعيد متاحة هذا الأسبوع",
    pricesHeadline: "أسعار التجميل",
    off: "خصم",
    fullyBooked: "المواعيد ممتلئة هذا الأسبوع!",
    moreOnSite: (n) => `+ ${n} أخرى على موقعنا`,
    bookFooter: "احجز عبر الإنترنت · الرابط في البايو",
    today: "اليوم",
    bookLinkBio: "احجز عبر الإنترنت، الرابط في البايو 👆",
    messageUs: "راسلنا لأقرب موعد متاح.",
    saleCaption: ({ pct, item, now, was, ends }) => `🐾 خصم ${pct}% على ${item}! الآن ${now} (بدلاً من ${was}).${ends ? ` ${ends}.` : ""}`,
    was: (p) => `(بدلاً من ${p})`,
    tags: ({ mobile }) => ["#تجميل_الكلاب", mobile ? "#تجميل_متنقل" : "#صالون_تجميل_الحيوانات", "#تجميل_الحيوانات", "#كلاب", "#قطط"].join(" "),
  },
};
