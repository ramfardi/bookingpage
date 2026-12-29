import type { ClientLanguage } from "../languages";

/*
 * The automatic text reminder (Pro Plus, app/lib/sms.ts) in the site's client
 * language. English stays in sms.ts as it was. "STOP" is kept in every
 * language: it is the opt-out keyword Twilio recognizes.
 */

type V = { business: string; pet: string; service: string; when: string; phone: string };

export const smsReminder: Record<Exclude<ClientLanguage, "en">, (v: V) => string> = {
  // Short, to fit one text (160 characters): sms.ts drops the phone and
  // shortens names when needed.
  es: (v) =>
    `Recordatorio: ${v.pet ? `${v.pet}, ` : ""}${v.service || "tu cita"} en ${v.business}, ${v.when}. Responde para cambiar${v.phone ? ` o llama al ${v.phone}` : ""}. STOP para salir`,
  pt: (v) =>
    `Lembrete: ${v.pet ? `${v.pet}, ` : ""}${v.service || "seu horário"} em ${v.business}, ${v.when}. Responda para alterar${v.phone ? ` ou ligue ${v.phone}` : ""}. STOP para sair`,
  de: (v) =>
    `Erinnerung: ${v.pet ? `${v.pet}, ` : ""}${v.service || "Ihr Termin"} bei ${v.business}, ${v.when}. Antworten zum Ändern${v.phone ? ` oder ${v.phone} anrufen` : ""}. STOP zum Abmelden`,
  fr: (v) =>
    `Rappel : ${v.pet ? `${v.pet}, ` : ""}${v.service || "votre rendez-vous"} chez ${v.business}, ${v.when}. Répondez pour changer${v.phone ? ` ou appelez le ${v.phone}` : ""}. STOP pour vous désabonner`,
  ar: (v) =>
    `تذكير: ${v.pet ? `${v.pet}، ` : ""}${v.service || "موعدك"} لدى ${v.business}، ${v.when}. رد للتغيير${v.phone ? ` أو اتصل ⁦${v.phone}⁩` : ""}. أرسل STOP للإيقاف`,
};

/* "jeu. 14 janv. à 14 h 00" style date and time in the client's language. */
export const smsAt: Record<Exclude<ClientLanguage, "en">, string> = { es: "a las", pt: "às", de: "um", fr: "à", ar: "الساعة" };
