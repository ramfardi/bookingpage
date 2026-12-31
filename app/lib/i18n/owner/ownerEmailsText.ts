import type { OwnerDict } from "../owner";

/*
 * Emails to the groomer about bookings (app/lib/email/appointmentEmails.ts):
 * new booking request and appointment confirmed, in French and Spanish.
 */
export const OWNER_EMAILS_TEXT: OwnerDict = {
  "A client": { fr: "Un client", es: "Un cliente" },
  "{who} wants {service} on {when}. Confirm with one tap.": {
    fr: "{who} veut {service} le {when}. Confirmez d'un seul toucher.",
    es: "{who} quiere {service} el {when}. Confírmala con un toque.",
  },
  "New booking request": { fr: "Nouvelle demande de réservation", es: "Nueva solicitud de reserva" },
  "**{who}** would like to book **{service}** for **{pet}**.": {
    fr: "**{who}** aimerait réserver **{service}** pour **{pet}**.",
    es: "**{who}** quiere agendar **{service}** para **{pet}**.",
  },
  "**{who}** would like to book **{service}**.": { fr: "**{who}** aimerait réserver **{service}**.", es: "**{who}** quiere agendar **{service}**." },
  "About {pet} (from your notes)": { fr: "À propos de {pet} (selon vos notes)", es: "Sobre {pet} (de tus notas)" },
  "About this pet (from your notes)": { fr: "À propos de cet animal (selon vos notes)", es: "Sobre esta mascota (de tus notas)" },
  "Open {pet}'s profile": { fr: "Ouvrir la fiche de {pet}", es: "Abrir la ficha de {pet}" },
  "Open the pet's profile": { fr: "Ouvrir la fiche de l'animal", es: "Abrir la ficha de la mascota" },
  "(history, vaccines, owner's notes)": { fr: "(historique, vaccins, notes du propriétaire)", es: "(historial, vacunas, notas del dueño)" },
  "Message from the client": { fr: "Message du client", es: "Mensaje del cliente" },
  "Your calendar will block about {n} minutes of drive time before it.": {
    fr: "Votre calendrier bloquera environ {n} minutes de route avant.",
    es: "Tu calendario bloqueará unos {n} minutos de manejo antes.",
  },
  "We couldn't place this location on the map, so please check the address with the client.": {
    fr: "Nous n'avons pas pu placer cet endroit sur la carte : vérifiez l'adresse avec le client.",
    es: "No pudimos ubicar este lugar en el mapa; revisa la dirección con el cliente.",
  },
  "🏠 At your salon: no travel for this visit.": { fr: "🏠 À votre salon : aucun déplacement pour cette visite.", es: "🏠 En tu local: sin traslado para esta cita." },
  "Confirm appointment": { fr: "Confirmer le rendez-vous", es: "Confirmar cita" },
  "Suggest another time": { fr: "Proposer une autre heure", es: "Proponer otro horario" },
  "When you confirm, the client's confirmation email includes your payment link.": {
    fr: "Quand vous confirmez, le courriel de confirmation du client inclut votre lien de paiement.",
    es: "Cuando confirmes, el correo de confirmación del cliente incluye tu enlace de pago.",
  },
  Deposit: { fr: "Dépôt", es: "Anticipo" },
  "✓ The client agreed to your {policy} when booking.": { fr: "✓ Le client a accepté votre « {policy} » en réservant.", es: "✓ El cliente aceptó tu \"{policy}\" al reservar." },
  "We're holding this time for {n} hours so nobody else can book it. Confirm or suggest another time before then, or it opens up again.": {
    fr: "Nous gardons cette heure pendant {n} heures pour que personne d'autre ne la réserve. Confirmez ou proposez une autre heure d'ici là, sinon elle se libère.",
    es: "Apartamos este horario por {n} horas para que nadie más lo reserve. Confirma o propón otro horario antes, o se libera de nuevo.",
  },
  "Confirming sends the client a confirmation and schedules their reminder. Reply to this email to message the client directly.": {
    fr: "Confirmer envoie une confirmation au client et programme son rappel. Répondez à ce courriel pour écrire directement au client.",
    es: "Al confirmar, el cliente recibe una confirmación y se programa su recordatorio. Responde este correo para escribirle directo al cliente.",
  },
  "New booking request: {service} – {who} – {when}": {
    fr: "Nouvelle demande de réservation : {service} – {who} – {when}",
    es: "Nueva solicitud de reserva: {service} – {who} – {when}",
  },
  "You're receiving this because someone used your SimpleBookMe booking page.": {
    fr: "Vous recevez ce courriel parce que quelqu'un a utilisé votre page de réservation SimpleBookMe.",
    es: "Recibes este correo porque alguien usó tu página de reservas de SimpleBookMe.",
  },
  "{who} · {service} · {when}. Added to your bookings.": {
    fr: "{who} · {service} · {when}. Ajouté à vos réservations.",
    es: "{who} · {service} · {when}. Agregada a tus reservas.",
  },
  "Appointment confirmed": { fr: "Rendez-vous confirmé", es: "Cita confirmada" },
  "The client has been sent a confirmation, and a reminder is scheduled for the day before.": {
    fr: "Le client a reçu une confirmation, et un rappel est prévu la veille.",
    es: "El cliente recibió una confirmación, y hay un recordatorio programado para el día antes.",
  },
  "The client was sent your deposit link ({deposit}). Once it shows up in your payment app, mark it as paid in Clients.": {
    fr: "Le client a reçu votre lien de dépôt ({deposit}). Dès qu'il apparaît dans votre application de paiement, marquez-le comme payé dans Clients.",
    es: "Al cliente le llegó tu enlace de anticipo ({deposit}). Cuando aparezca en tu app de pagos, márcalo como pagado en Clientes.",
  },
  "We'll email you when it's time to leave for this visit.": {
    fr: "Nous vous écrirons quand ce sera l'heure de partir pour cette visite.",
    es: "Te avisaremos por correo cuando sea hora de salir para esta cita.",
  },
  "Add to Google Calendar": { fr: "Ajouter à Google Agenda", es: "Agregar a Google Calendar" },
  "Using Apple Calendar, Outlook or another app? Open the attached calendar file.": {
    fr: "Vous utilisez Apple Calendrier, Outlook ou une autre application? Ouvrez le fichier de calendrier joint.",
    es: "¿Usas Apple Calendar, Outlook u otra app? Abre el archivo de calendario adjunto.",
  },
  "Need to cancel? ": { fr: "Besoin d'annuler? ", es: "¿Necesitas cancelar? " },
  "Cancel this appointment": { fr: "Annulez ce rendez-vous", es: "Cancela esta cita" },
  " to free up the time on your booking page.": { fr: " pour libérer l'heure sur votre page de réservation.", es: " para liberar el horario en tu página de reservas." },
  "Appointment confirmed: {service} – {who} – {when}": { fr: "Rendez-vous confirmé : {service} – {who} – {when}", es: "Cita confirmada: {service} – {who} – {when}" },
  "You're receiving this because you confirmed a booking on SimpleBookMe.": {
    fr: "Vous recevez ce courriel parce que vous avez confirmé une réservation sur SimpleBookMe.",
    es: "Recibes este correo porque confirmaste una reserva en SimpleBookMe.",
  },
  "Bring to this visit": { fr: "À apporter à cette visite", es: "Llevar a esta cita" },
  "About {d} {unit} away": { fr: "À environ {d} {unit}", es: "A unos {d} {unit}" },
  "about {n} min drive": { fr: "environ {n} min de route", es: "unos {n} min de manejo" },
  "Go to": { fr: "Aller à", es: "Ir a" },
  Distance: { fr: "Distance", es: "Distancia" },
  "Couldn't be estimated, check the address": { fr: "Impossible à estimer, vérifiez l'adresse", es: "No se pudo estimar, revisa la dirección" },
  "pinned on map": { fr: "placé sur la carte", es: "marcado en el mapa" },
  "Directions in Google Maps": { fr: "Itinéraire dans Google Maps", es: "Cómo llegar en Google Maps" },
  "Share this location:": { fr: "Partager cet endroit :", es: "Compartir esta ubicación:" },
  "📍 Client location": { fr: "📍 Adresse du client", es: "📍 Ubicación del cliente" },

  // Client history
  "First visit with you (they cancelled 1 booking before).": {
    fr: "Première visite chez vous (ce client a annulé 1 réservation avant).",
    es: "Primera cita contigo (canceló 1 reserva antes).",
  },
  "First visit with you (they cancelled {n} bookings before).": {
    fr: "Première visite chez vous (ce client a annulé {n} réservations avant).",
    es: "Primera cita contigo (canceló {n} reservas antes).",
  },
  "This is their first booking with you.": { fr: "C'est sa première réservation chez vous.", es: "Es su primera reserva contigo." },
  "🆕 New client": { fr: "🆕 Nouveau client", es: "🆕 Cliente nuevo" },
  "New client": { fr: "Nouveau client", es: "Cliente nuevo" },
  Regular: { fr: "Habitué", es: "Frecuente" },
  "Long-time client": { fr: "Client de longue date", es: "Cliente de hace tiempo" },
  "Top spender": { fr: "Meilleur client", es: "Gran cliente" },
  "No-shows": { fr: "Absences", es: "No llegó" },
  "1 past visit": { fr: "1 visite passée", es: "1 cita anterior" },
  "{n} past visits": { fr: "{n} visites passées", es: "{n} citas anteriores" },
  "client for {time} (since {date})": { fr: "client depuis {time} ({date})", es: "cliente desde hace {time} ({date})" },
  "about {amount} spent": { fr: "environ {amount} dépensés", es: "unos {amount} gastados" },
  "1 no-show": { fr: "1 absence", es: "1 vez no llegó" },
  "{n} no-shows": { fr: "{n} absences", es: "{n} veces no llegó" },
  "1 cancellation": { fr: "1 annulation", es: "1 cancelación" },
  "{n} cancellations": { fr: "{n} annulations", es: "{n} cancelaciones" },
  "Returning client": { fr: "Client de retour", es: "Cliente que regresa" },
  "{n} years": { fr: "{n} ans", es: "{n} años" },
  "1 year": { fr: "1 an", es: "1 año" },
  "{n} months": { fr: "{n} mois", es: "{n} meses" },
  "{n} weeks": { fr: "{n} semaines", es: "{n} semanas" },
  "1 day": { fr: "1 jour", es: "1 día" },
  "{n} days": { fr: "{n} jours", es: "{n} días" },
};
