import type { ClientLanguage } from "../languages";

/*
 * The automatic text reminder (Pro Plus, app/lib/sms.ts) in the site's client
 * language. English stays in sms.ts as it was. "STOP" is kept in every
 * language: it is the opt-out keyword Twilio recognizes.
 */

type V = { business: string; pet: string; service: string; when: string; phone: string };

export const smsReminder: Record<Exclude<ClientLanguage, "en">, (v: V) => string> = {
  es: (v) =>
    `Recordatorio de ${v.business}: ${v.pet ? `el servicio de ${v.pet}` : "tu cita"}${v.service ? ` (${v.service})` : ""} es el ${v.when}. ¿Necesitas cambiar la cita? Responde a este mensaje${v.phone ? ` o llama al ${v.phone}` : ""}. Responde STOP para no recibir más mensajes.`,
  pt: (v) =>
    `Lembrete de ${v.business}: ${v.pet ? `o atendimento de ${v.pet}` : "o seu horário"}${v.service ? ` (${v.service})` : ""} é ${v.when}. Precisa alterar? Responda a esta mensagem${v.phone ? ` ou ligue para ${v.phone}` : ""}. Responda STOP para não receber mais mensagens.`,
  de: (v) =>
    `Erinnerung von ${v.business}: ${v.pet ? `Der Termin für ${v.pet}` : "Ihr Termin"}${v.service ? ` (${v.service})` : ""} ist am ${v.when}. Änderung nötig? Antworten Sie auf diese SMS${v.phone ? ` oder rufen Sie ${v.phone} an` : ""}. Antworten Sie STOP, um keine SMS mehr zu erhalten.`,
  fr: (v) =>
    `Rappel de ${v.business} : ${v.pet ? `le rendez-vous de ${v.pet}` : "votre rendez-vous"}${v.service ? ` (${v.service})` : ""} est le ${v.when}. Besoin de le changer? Répondez à ce texto${v.phone ? ` ou appelez au ${v.phone}` : ""}. Répondez STOP pour vous désabonner.`,
  ar: (v) =>
    `تذكير من ${v.business}: ${v.pet ? `موعد ${v.pet}` : "موعدك"}${v.service ? ` (${v.service})` : ""} يوم ${v.when}. هل تحتاج إلى تغيير الموعد؟ رد على هذه الرسالة${v.phone ? ` أو اتصل على \u2066${v.phone}\u2069` : ""}. أرسل STOP لإيقاف الرسائل.`,
};

/* "jeu. 14 janv. à 14 h 00" style date and time in the client's language. */
export const smsAt: Record<Exclude<ClientLanguage, "en">, string> = { es: "a las", pt: "às", de: "um", fr: "à", ar: "الساعة" };
