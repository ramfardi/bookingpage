import type { ClientLanguage } from "../languages";
import type { ScheduleDay } from "@/app/lib/customerConfig";

/*
 * Ready-to-paste Google Business Profile texts (app/lib/googleProfile.ts) in
 * the site's client language: the profile is read by the groomer's clients.
 * English is the original wording.
 */
export type GoogleProfileText = {
  days: Record<ScheduleDay, string>;
  closed: string;
  and: string; // "a, b and c"
  what: (dogs: boolean, cats: boolean) => string;
  offers: (name: string, what: string, where: string) => string;
  mobileVisit: (areas: string) => string; // areas: "" or the list
  salonVisit: (city: string) => string;
  servicesInclude: (list: string) => string;
  bookAnyTime: string;
  attributes: { online: string; required: string; onsite: string };
  categories: { primary: string; dog: string; cat: string; mobile: string; supply: string };
  post: {
    button: string;
    bookTitle: string;
    bookText: (where: string) => string;
    pricesTitle: string;
    pricesText: (lines: string) => string;
    zonesTitle: string;
    zonesText: (lines: string) => string;
    newTitle: string;
    newText: (name: string) => string;
  };
  review: { text: (name: string, link: string) => string; subject: string; body: (name: string, link: string) => string };
};

export const googleProfileText: Record<ClientLanguage, GoogleProfileText> = {
  en: {
    days: { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" },
    closed: "Closed",
    and: "and",
    what: (dogs, cats) => (dogs && cats ? "dog and cat grooming" : cats ? "cat grooming" : "dog grooming"),
    offers: (name, what, where) => `${name} offers professional ${what}${where ? ` in ${where}` : ""}.`,
    mobileVisit: (areas) =>
      `We come to you in a fully equipped grooming van${areas ? `, serving ${areas}` : ""}, so your pet gets groomed right outside your door with no car rides or kennel waits.`,
    salonVisit: (city) => `Visit us${city ? ` in ${city}` : ""} for a calm, one-on-one grooming experience.`,
    servicesInclude: (list) => `Services include ${list}.`,
    bookAnyTime: "Book online any time in under a minute: choose your service and time, and get a reminder before your appointment.",
    attributes: { online: "Online appointments", required: "Appointment required", onsite: "Onsite services" },
    categories: { primary: "Pet groomer", dog: "Dog groomer", cat: "Cat groomer", mobile: "Mobile pet grooming", supply: "Pet supply store (only if clients can buy from you in person)" },
    post: {
      button: "Book",
      bookTitle: "Book online",
      bookText: (where) =>
        `You can now book your pet's groom online, any time of day! 🐾 Pick your service, choose a time that suits you, and you'll get a reminder before your appointment.${where ? ` Proudly grooming in ${where}.` : ""}`,
      pricesTitle: "Services & prices",
      pricesText: (lines) => `Our most popular services:\n${lines}\n\nEvery groom is done with care and patience. Book your spot online!`,
      zonesTitle: "Where we groom",
      zonesText: (lines) => `Our grooming van comes to you! 🚐\n${lines}\n\nBook a time on your area's day and we'll park right outside.`,
      newTitle: "New clients welcome",
      newText: (name) => `New to ${name}? We'd love to meet your pet! 🐶 Tell us about their coat, size and any special needs when you book, and we'll take it from there.`,
    },
    review: {
      text: (name, link) => `Hi! Thanks for choosing ${name} 🐾 If you have a minute, a quick Google review would mean a lot to us: ${link}`,
      subject: "How did we do? 🐾",
      body: (name, link) =>
        `Hi,\n\nThank you for trusting ${name} with your pet! If you were happy with the groom, would you leave us a quick Google review? It takes less than a minute and helps other pet owners find us.\n\n${link}\n\nThank you!\n${name}`,
    },
  },
  es: {
    days: { Mon: "Lunes", Tue: "Martes", Wed: "Miércoles", Thu: "Jueves", Fri: "Viernes", Sat: "Sábado", Sun: "Domingo" },
    closed: "Cerrado",
    and: "y",
    what: (dogs, cats) => (dogs && cats ? "estética profesional para perros y gatos" : cats ? "estética felina profesional" : "estética canina profesional"),
    offers: (name, what, where) => `${name} ofrece ${what}${where ? ` en ${where}` : ""}.`,
    mobileVisit: (areas) =>
      `Vamos a tu casa en una camioneta de estética totalmente equipada${areas ? `, atendiendo ${areas}` : ""}, para que tu mascota reciba su servicio en tu puerta, sin viajes en auto ni esperas en jaulas.`,
    salonVisit: (city) => `Visítanos${city ? ` en ${city}` : ""} para una experiencia tranquila y personalizada.`,
    servicesInclude: (list) => `Nuestros servicios incluyen ${list}.`,
    bookAnyTime: "Reserva en línea cuando quieras en menos de un minuto: elige tu servicio y horario, y recibe un recordatorio antes de tu cita.",
    attributes: { online: "Citas en línea", required: "Se requiere cita", onsite: "Servicios a domicilio" },
    categories: { primary: "Peluquería de mascotas", dog: "Peluquería canina", cat: "Peluquería felina", mobile: "Peluquería móvil para mascotas", supply: "Tienda de artículos para mascotas (solo si los clientes te compran en persona)" },
    post: {
      button: "Reservar",
      bookTitle: "Reserva en línea",
      bookText: (where) =>
        `¡Ya puedes reservar el servicio de tu mascota en línea, a cualquier hora! 🐾 Elige tu servicio y un horario que te acomode, y recibirás un recordatorio antes de tu cita.${where ? ` Orgullosamente en ${where}.` : ""}`,
      pricesTitle: "Servicios y precios",
      pricesText: (lines) => `Nuestros servicios más populares:\n${lines}\n\nCada servicio se hace con cariño y paciencia. ¡Reserva tu lugar en línea!`,
      zonesTitle: "Dónde atendemos",
      zonesText: (lines) => `¡Nuestra camioneta va a tu casa! 🚐\n${lines}\n\nReserva un horario el día de tu zona y nos estacionamos frente a tu puerta.`,
      newTitle: "Clientes nuevos bienvenidos",
      newText: (name) => `¿Es tu primera vez en ${name}? ¡Nos encantará conocer a tu mascota! 🐶 Cuéntanos de su pelaje, tamaño y necesidades especiales al reservar, y nosotros nos encargamos.`,
    },
    review: {
      text: (name, link) => `¡Hola! Gracias por elegir ${name} 🐾 Si tienes un minuto, una reseña en Google nos ayudaría muchísimo: ${link}`,
      subject: "¿Qué tal te fue? 🐾",
      body: (name, link) =>
        `Hola:\n\n¡Gracias por confiar tu mascota a ${name}! Si quedaste contento con el servicio, ¿nos dejarías una reseña rápida en Google? Toma menos de un minuto y ayuda a otros dueños de mascotas a encontrarnos.\n\n${link}\n\n¡Gracias!\n${name}`,
    },
  },
  pt: {
    days: { Mon: "Segunda-feira", Tue: "Terça-feira", Wed: "Quarta-feira", Thu: "Quinta-feira", Fri: "Sexta-feira", Sat: "Sábado", Sun: "Domingo" },
    closed: "Fechado",
    and: "e",
    what: (dogs, cats) => (dogs && cats ? "banho e tosa profissional para cães e gatos" : cats ? "banho e tosa profissional para gatos" : "banho e tosa profissional para cães"),
    offers: (name, what, where) => `${name} oferece ${what}${where ? ` em ${where}` : ""}.`,
    mobileVisit: (areas) =>
      `Vamos até você em uma van de banho e tosa totalmente equipada${areas ? `, atendendo ${areas}` : ""}, para o seu pet ser atendido na porta de casa, sem viagens de carro nem espera em gaiolas.`,
    salonVisit: (city) => `Visite-nos${city ? ` em ${city}` : ""} para um atendimento calmo e individual.`,
    servicesInclude: (list) => `Nossos serviços incluem ${list}.`,
    bookAnyTime: "Agende online a qualquer hora em menos de um minuto: escolha o serviço e o horário, e receba um lembrete antes do atendimento.",
    attributes: { online: "Agendamento online", required: "Necessário agendar", onsite: "Serviços no local" },
    categories: { primary: "Pet shop de banho e tosa", dog: "Tosador de cães", cat: "Banho e tosa para gatos", mobile: "Banho e tosa móvel", supply: "Loja de artigos para animais (só se os clientes compram com você pessoalmente)" },
    post: {
      button: "Agendar",
      bookTitle: "Agende online",
      bookText: (where) =>
        `Agora você pode agendar o banho e tosa do seu pet online, a qualquer hora! 🐾 Escolha o serviço e um horário que combine com você, e receba um lembrete antes do atendimento.${where ? ` Com orgulho em ${where}.` : ""}`,
      pricesTitle: "Serviços e preços",
      pricesText: (lines) => `Nossos serviços mais procurados:\n${lines}\n\nCada atendimento é feito com carinho e paciência. Agende seu horário online!`,
      zonesTitle: "Onde atendemos",
      zonesText: (lines) => `Nossa van vai até você! 🚐\n${lines}\n\nAgende um horário no dia da sua região e estacionamos na sua porta.`,
      newTitle: "Clientes novos são bem-vindos",
      newText: (name) => `Primeira vez na ${name}? Vamos adorar conhecer seu pet! 🐶 Conte sobre a pelagem, o porte e necessidades especiais ao agendar, e a gente cuida do resto.`,
    },
    review: {
      text: (name, link) => `Olá! Obrigado por escolher ${name} 🐾 Se tiver um minuto, uma avaliação no Google ajudaria muito: ${link}`,
      subject: "Como foi? 🐾",
      body: (name, link) =>
        `Olá,\n\nObrigado por confiar seu pet à ${name}! Se gostou do atendimento, pode nos deixar uma avaliação rápida no Google? Leva menos de um minuto e ajuda outros tutores a nos encontrar.\n\n${link}\n\nObrigado!\n${name}`,
    },
  },
  de: {
    days: { Mon: "Montag", Tue: "Dienstag", Wed: "Mittwoch", Thu: "Donnerstag", Fri: "Freitag", Sat: "Samstag", Sun: "Sonntag" },
    closed: "Geschlossen",
    and: "und",
    what: (dogs, cats) => (dogs && cats ? "Fellpflege für Hunde und Katzen" : cats ? "Fellpflege für Katzen" : "Hundepflege"),
    offers: (name, what, where) => `${name} bietet professionelle ${what}${where ? ` in ${where}` : ""}.`,
    mobileVisit: (areas) =>
      `Wir kommen mit einem voll ausgestatteten Pflegemobil zu dir${areas ? ` und sind in ${areas} unterwegs` : ""}, damit dein Tier direkt vor deiner Tür gepflegt wird, ohne Autofahrt und ohne Wartezeit im Käfig.`,
    salonVisit: (city) => `Besuche uns${city ? ` in ${city}` : ""} für eine ruhige, persönliche Fellpflege.`,
    servicesInclude: (list) => `Unsere Leistungen: ${list}.`,
    bookAnyTime: "Buche jederzeit online in unter einer Minute: Leistung und Uhrzeit wählen, und du bekommst vor deinem Termin eine Erinnerung.",
    attributes: { online: "Online-Termine", required: "Termin erforderlich", onsite: "Vor-Ort-Service" },
    categories: { primary: "Tierfriseur", dog: "Hundefriseur", cat: "Katzenfriseur", mobile: "Mobiler Hundefriseur", supply: "Tierbedarfsgeschäft (nur wenn Kunden bei dir vor Ort kaufen können)" },
    post: {
      button: "Buchen",
      bookTitle: "Online buchen",
      bookText: (where) =>
        `Du kannst den Pflegetermin für dein Tier jetzt jederzeit online buchen! 🐾 Leistung und passende Uhrzeit wählen, und du bekommst vor deinem Termin eine Erinnerung.${where ? ` Mit Freude in ${where}.` : ""}`,
      pricesTitle: "Leistungen & Preise",
      pricesText: (lines) => `Unsere beliebtesten Leistungen:\n${lines}\n\nJede Pflege mit Sorgfalt und Geduld. Buch dir deinen Termin online!`,
      zonesTitle: "Wo wir unterwegs sind",
      zonesText: (lines) => `Unser Pflegemobil kommt zu dir! 🚐\n${lines}\n\nBuche einen Termin am Tag deiner Gegend und wir parken direkt vor der Tür.`,
      newTitle: "Neukunden willkommen",
      newText: (name) => `Neu bei ${name}? Wir freuen uns auf dein Tier! 🐶 Erzähl uns beim Buchen von Fell, Größe und besonderen Bedürfnissen, den Rest machen wir.`,
    },
    review: {
      text: (name, link) => `Hallo! Danke, dass du dich für ${name} entschieden hast 🐾 Wenn du eine Minute hast, würde uns eine kurze Google-Bewertung sehr helfen: ${link}`,
      subject: "Wie war's? 🐾",
      body: (name, link) =>
        `Hallo,\n\ndanke, dass du ${name} dein Tier anvertraut hast! Wenn du zufrieden warst, hinterlässt du uns eine kurze Google-Bewertung? Das dauert keine Minute und hilft anderen Tierhaltern, uns zu finden.\n\n${link}\n\nDanke!\n${name}`,
    },
  },
  fr: {
    days: { Mon: "Lundi", Tue: "Mardi", Wed: "Mercredi", Thu: "Jeudi", Fri: "Vendredi", Sat: "Samedi", Sun: "Dimanche" },
    closed: "Fermé",
    and: "et",
    what: (dogs, cats) => (dogs && cats ? "toilettage professionnel pour chiens et chats" : cats ? "toilettage professionnel pour chats" : "toilettage professionnel pour chiens"),
    offers: (name, what, where) => `${name} offre un ${what}${where ? ` à ${where}` : ""}.`,
    mobileVisit: (areas) =>
      `Nous nous déplaçons chez vous dans une camionnette de toilettage tout équipée${areas ? `, à ${areas}` : ""} : votre animal est toiletté devant votre porte, sans trajet en voiture ni attente en cage.`,
    salonVisit: (city) => `Venez nous voir${city ? ` à ${city}` : ""} pour un toilettage calme et personnalisé.`,
    servicesInclude: (list) => `Nos services : ${list}.`,
    bookAnyTime: "Réservez en ligne en tout temps, en moins d'une minute : choisissez votre service et votre heure, et recevez un rappel avant votre rendez-vous.",
    attributes: { online: "Rendez-vous en ligne", required: "Rendez-vous obligatoire", onsite: "Services sur place" },
    categories: { primary: "Toiletteur pour animaux", dog: "Toiletteur pour chiens", cat: "Toiletteur pour chats", mobile: "Toilettage mobile pour animaux", supply: "Animalerie (seulement si les clients peuvent acheter chez vous en personne)" },
    post: {
      button: "Réserver",
      bookTitle: "Réservez en ligne",
      bookText: (where) =>
        `Vous pouvez maintenant réserver le toilettage de votre animal en ligne, à toute heure! 🐾 Choisissez votre service et une heure qui vous convient, et vous recevrez un rappel avant votre rendez-vous.${where ? ` Fièrement à ${where}.` : ""}`,
      pricesTitle: "Services et prix",
      pricesText: (lines) => `Nos services les plus populaires :\n${lines}\n\nChaque toilettage est fait avec soin et patience. Réservez votre place en ligne!`,
      zonesTitle: "Où nous toilettons",
      zonesText: (lines) => `Notre camionnette de toilettage vient à vous! 🚐\n${lines}\n\nRéservez une heure le jour de votre secteur et nous nous stationnons devant chez vous.`,
      newTitle: "Nouveaux clients bienvenus",
      newText: (name) => `Nouveau chez ${name}? Nous avons hâte de rencontrer votre animal! 🐶 Parlez-nous de son pelage, de sa taille et de ses besoins particuliers en réservant, et nous nous occupons du reste.`,
    },
    review: {
      text: (name, link) => `Bonjour! Merci d'avoir choisi ${name} 🐾 Si vous avez une minute, un petit avis Google nous aiderait beaucoup : ${link}`,
      subject: "Comment ça s'est passé? 🐾",
      body: (name, link) =>
        `Bonjour,\n\nMerci d'avoir confié votre animal à ${name}! Si vous êtes satisfait du toilettage, pourriez-vous nous laisser un petit avis Google? Ça prend moins d'une minute et ça aide d'autres propriétaires d'animaux à nous trouver.\n\n${link}\n\nMerci!\n${name}`,
    },
  },
  ar: {
    days: { Mon: "الإثنين", Tue: "الثلاثاء", Wed: "الأربعاء", Thu: "الخميس", Fri: "الجمعة", Sat: "السبت", Sun: "الأحد" },
    closed: "مغلق",
    and: "و",
    what: (dogs, cats) => (dogs && cats ? "تجميل الكلاب والقطط" : cats ? "تجميل القطط" : "تجميل الكلاب"),
    offers: (name, what, where) => `يقدّم ${name} خدمة ${what} الاحترافية${where ? ` في ${where}` : ""}.`,
    mobileVisit: (areas) =>
      `نأتي إليك في سيارة تجميل مجهّزة بالكامل${areas ? ` ونخدم ${areas}` : ""}، ليحصل حيوانك الأليف على العناية أمام باب منزلك دون مشاوير بالسيارة أو انتظار في الأقفاص.`,
    salonVisit: (city) => `زورونا${city ? ` في ${city}` : ""} لتجربة تجميل هادئة وفردية.`,
    servicesInclude: (list) => `تشمل خدماتنا ${list}.`,
    bookAnyTime: "احجز عبر الإنترنت في أي وقت خلال أقل من دقيقة: اختر الخدمة والموعد، وستصلك رسالة تذكير قبل موعدك.",
    attributes: { online: "مواعيد عبر الإنترنت", required: "يلزم حجز موعد", onsite: "خدمات في الموقع" },
    categories: { primary: "مُجمّل حيوانات أليفة", dog: "مُجمّل كلاب", cat: "مُجمّل قطط", mobile: "تجميل حيوانات أليفة متنقل", supply: "متجر مستلزمات حيوانات أليفة (فقط إذا كان العملاء يشترون منك شخصياً)" },
    post: {
      button: "احجز",
      bookTitle: "احجز عبر الإنترنت",
      bookText: (where) =>
        `يمكنك الآن حجز موعد تجميل حيوانك الأليف عبر الإنترنت في أي وقت! 🐾 اختر الخدمة والوقت المناسب لك، وستصلك رسالة تذكير قبل موعدك.${where ? ` بكل فخر في ${where}.` : ""}`,
      pricesTitle: "الخدمات والأسعار",
      pricesText: (lines) => `خدماتنا الأكثر طلباً:\n${lines}\n\nكل جلسة تجميل تتم بعناية وصبر. احجز موعدك عبر الإنترنت!`,
      zonesTitle: "أين نقدّم خدماتنا",
      zonesText: (lines) => `سيارة التجميل تأتي إليك! 🚐\n${lines}\n\nاحجز موعداً في يوم منطقتك وسنقف أمام منزلك مباشرة.`,
      newTitle: "نرحّب بالعملاء الجدد",
      newText: (name) => `أول مرة مع ${name}؟ يسعدنا التعرّف على حيوانك الأليف! 🐶 أخبرنا عن فروه وحجمه وأي احتياجات خاصة عند الحجز، ونحن نتولى الباقي.`,
    },
    review: {
      text: (name, link) => `مرحباً! شكراً لاختيارك ${name} 🐾 إن كان لديك دقيقة، فتقييم سريع على Google يعني لنا الكثير: ${link}`,
      subject: "كيف كانت تجربتك؟ 🐾",
      body: (name, link) =>
        `مرحباً،\n\nشكراً لثقتك في ${name} للعناية بحيوانك الأليف! إن كنت راضياً عن الخدمة، هل تترك لنا تقييماً سريعاً على Google؟ يستغرق أقل من دقيقة ويساعد أصحاب الحيوانات الآخرين على إيجادنا.\n\n${link}\n\nشكراً لك!\n${name}`,
    },
  },
};
