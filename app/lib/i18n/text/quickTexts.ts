import type { ClientLanguage } from "../languages";

/*
 * The groomer's one-tap messages to a client (components/pet/TextButtons.tsx),
 * in the site's client language. The buttons themselves stay English (editor).
 */

type V = { business: string; first: string; pet: string; time: string; minutes: number };
type QuickTexts = {
  on_way: (v: V) => string;
  late: (v: V) => string;
  reminder: (v: V) => string;
  done: (v: V) => string;
  custom: (v: V) => string;
};

const hi = (greet: string, first: string) => (first ? `${greet} ${first}` : greet);

export const quickTexts: Record<Exclude<ClientLanguage, "en">, QuickTexts> = {
  es: {
    on_way: (v) => `${hi("Hola", v.first)}, soy ${v.business}. Voy en camino${v.pet ? ` para ${v.pet}` : ""} y llego en unos ${v.minutes} minutos 🐾`,
    late: (v) => `${hi("Hola", v.first)}, soy ${v.business}. Voy unos ${v.minutes} minutos tarde, ¡disculpa! Llego lo antes posible. – ${v.business}`,
    reminder: (v) => `${hi("Hola", v.first)}, te recordamos la cita de grooming${v.pet ? ` de ${v.pet}` : ""}${v.time ? ` a las ${v.time}` : ""}. Responde aquí si necesitas cambiarla. – ${v.business}`,
    done: (v) => `${hi("Hola", v.first)}, ¡${v.pet || "tu mascota"} ya está lista y se ve genial! 🐾 – ${v.business}`,
    custom: (v) => `${hi("Hola", v.first)}, soy ${v.business}. `,
  },
  pt: {
    on_way: (v) => `${hi("Olá", v.first)}, aqui é ${v.business}. Estou a caminho${v.pet ? ` para ${v.pet}` : ""} e chego em cerca de ${v.minutes} minutos 🐾`,
    late: (v) => `${hi("Olá", v.first)}, aqui é ${v.business}. Estou cerca de ${v.minutes} minutos atrasado, desculpe! Chego o quanto antes. – ${v.business}`,
    reminder: (v) => `${hi("Olá", v.first)}, lembrete do banho e tosa${v.pet ? ` de ${v.pet}` : ""}${v.time ? ` às ${v.time}` : ""}. Responda aqui se precisar mudar. – ${v.business}`,
    done: (v) => `${hi("Olá", v.first)}, ${v.pet || "seu pet"} está pronto e lindo! 🐾 – ${v.business}`,
    custom: (v) => `${hi("Olá", v.first)}, aqui é ${v.business}. `,
  },
  de: {
    on_way: (v) => `${hi("Hallo", v.first)}, hier ist ${v.business}. Ich bin unterwegs${v.pet ? ` zu ${v.pet}` : ""} und in etwa ${v.minutes} Minuten da 🐾`,
    late: (v) => `${hi("Hallo", v.first)}, hier ist ${v.business}. Ich verspäte mich um etwa ${v.minutes} Minuten, Entschuldigung! Ich bin so schnell wie möglich da. – ${v.business}`,
    reminder: (v) => `${hi("Hallo", v.first)}, eine Erinnerung an den Pflegetermin${v.pet ? ` für ${v.pet}` : ""}${v.time ? ` um ${v.time} Uhr` : ""}. Antworten Sie hier, falls Sie ihn ändern möchten. – ${v.business}`,
    done: (v) => `${hi("Hallo", v.first)}, ${v.pet || "Ihr Tier"} ist fertig und sieht toll aus! 🐾 – ${v.business}`,
    custom: (v) => `${hi("Hallo", v.first)}, hier ist ${v.business}. `,
  },
  fr: {
    on_way: (v) => `${hi("Bonjour", v.first)}, c’est ${v.business}. Je suis en route${v.pet ? ` pour ${v.pet}` : ""} et j’arrive dans environ ${v.minutes} minutes 🐾`,
    late: (v) => `${hi("Bonjour", v.first)}, c’est ${v.business}. J’ai environ ${v.minutes} minutes de retard, désolé ! J’arrive dès que possible. – ${v.business}`,
    reminder: (v) => `${hi("Bonjour", v.first)}, petit rappel du toilettage${v.pet ? ` de ${v.pet}` : ""}${v.time ? ` à ${v.time}` : ""}. Répondez ici si vous devez le modifier. – ${v.business}`,
    done: (v) => `${hi("Bonjour", v.first)}, ${v.pet || "votre animal"} est prêt et superbe ! 🐾 – ${v.business}`,
    custom: (v) => `${hi("Bonjour", v.first)}, c’est ${v.business}. `,
  },
  ar: {
    on_way: (v) => `${hi("مرحبًا", v.first)}، معك ${v.business}. أنا في الطريق${v.pet ? ` إلى ${v.pet}` : ""} وسأصل خلال ${v.minutes} دقيقة تقريبًا 🐾`,
    late: (v) => `${hi("مرحبًا", v.first)}، معك ${v.business}. سأتأخر حوالي ${v.minutes} دقيقة، نعتذر! سأصل في أقرب وقت. – ${v.business}`,
    reminder: (v) => `${hi("مرحبًا", v.first)}، نذكّرك بموعد التجميل${v.pet ? ` لـ ${v.pet}` : ""}${v.time ? ` الساعة ${v.time}` : ""}. رد هنا إذا احتجت إلى تغييره. – ${v.business}`,
    done: (v) => `${hi("مرحبًا", v.first)}، ${v.pet || "حيوانك الأليف"} جاهز ويبدو رائعًا! 🐾 – ${v.business}`,
    custom: (v) => `${hi("مرحبًا", v.first)}، معك ${v.business}. `,
  },
};
