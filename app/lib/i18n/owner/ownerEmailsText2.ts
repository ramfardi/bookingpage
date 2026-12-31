import type { OwnerDict } from "../owner";

/*
 * More emails to the groomer in French and Spanish: time to leave, invoice
 * to review, morning "Your day", cancellation request, route update, shop
 * items, verification code and the free-start (trial) emails.
 */
export const OWNER_EMAILS_TEXT_2: OwnerDict = {
  // Time to leave
  "your client": { fr: "votre client", es: "tu cliente" },
  "drive time unknown": { fr: "temps de route inconnu", es: "tiempo de manejo desconocido" },
  "Leave by {leave} for {who} at {time} ({drive}).": { fr: "Partez avant {leave} pour {who} à {time} ({drive}).", es: "Sal antes de las {leave} para {who} a las {time} ({drive})." },
  "Leave by {time}": { fr: "Partez avant {time}", es: "Sal antes de las {time}" },
  "Your mobile appointment with **{who}** ({pet}) starts at **{time}**.": {
    fr: "Votre rendez-vous mobile avec **{who}** ({pet}) commence à **{time}**.",
    es: "Tu cita a domicilio con **{who}** ({pet}) empieza a las **{time}**.",
  },
  "Your mobile appointment with **{who}** starts at **{time}**.": {
    fr: "Votre rendez-vous mobile avec **{who}** commence à **{time}**.",
    es: "Tu cita a domicilio con **{who}** empieza a las **{time}**.",
  },
  "It's {line}.": { fr: "C'est {line}.", es: "Está {line}." },
  "We couldn't estimate the drive, so allow extra time.": {
    fr: "Nous n'avons pas pu estimer le trajet, prévoyez du temps en plus.",
    es: "No pudimos estimar el trayecto, así que date tiempo extra.",
  },
  "Get directions": { fr: "Obtenir l'itinéraire", es: "Cómo llegar" },
  "Drive times are estimates without live traffic. Reply to this email to message the client.": {
    fr: "Les temps de route sont des estimations sans circulation en temps réel. Répondez à ce courriel pour écrire au client.",
    es: "Los tiempos de manejo son estimados sin tráfico en vivo. Responde este correo para escribirle al cliente.",
  },
  "Time to leave: {service} – {who} at {time}": { fr: "C'est l'heure de partir : {service} – {who} à {time}", es: "Hora de salir: {service} – {who} a las {time}" },
  "You're receiving this because you have a mobile appointment booked through SimpleBookMe.": {
    fr: "Vous recevez ce courriel parce que vous avez un rendez-vous mobile réservé avec SimpleBookMe.",
    es: "Recibes este correo porque tienes una cita a domicilio reservada con SimpleBookMe.",
  },

  // Invoice to review
  "{pet}'s {service} is done. Review the invoice ({amount}) and send it.": {
    fr: "Le {service} de {pet} est terminé. Vérifiez la facture ({amount}) et envoyez-la.",
    es: "El {service} de {pet} terminó. Revisa el cobro ({amount}) y envíalo.",
  },
  "The {service} is done. Review the invoice ({amount}) and send it.": {
    fr: "Le {service} est terminé. Vérifiez la facture ({amount}) et envoyez-la.",
    es: "El {service} terminó. Revisa el cobro ({amount}) y envíalo.",
  },
  "Review and send the invoice": { fr: "Vérifiez et envoyez la facture", es: "Revisa y envía el cobro" },
  "{date} at {time}": { fr: "{date} à {time}", es: "{date} a las {time}" },
  "Review & send": { fr: "Vérifier et envoyer", es: "Revisar y enviar" },
  "Add or remove items (de-matting, nail trim, discount...), adjust the price, then send it to the client with your payment link. Nothing is sent until you click Send.": {
    fr: "Ajoutez ou retirez des articles (démêlage, coupe de griffes, rabais...), ajustez le prix, puis envoyez-la au client avec votre lien de paiement. Rien n'est envoyé avant que vous cliquiez sur Envoyer.",
    es: "Agrega o quita artículos (desenredado, corte de uñas, descuento...), ajusta el precio y envíalo al cliente con tu enlace de pago. No se envía nada hasta que hagas clic en Enviar.",
  },
  "Invoice ready to review: {service} – {who}": { fr: "Facture prête à vérifier : {service} – {who}", es: "Cobro listo para revisar: {service} – {who}" },
  "You're receiving this because you had an appointment booked through SimpleBookMe.": {
    fr: "Vous recevez ce courriel parce que vous aviez un rendez-vous réservé avec SimpleBookMe.",
    es: "Recibes este correo porque tuviste una cita reservada con SimpleBookMe.",
  },

  // Your day (morning email)
  "{visits} today, first at {time}.": { fr: "{visits} aujourd'hui, la première à {time}.", es: "{visits} hoy, la primera a las {time}." },
  "{name}, your day: {date}": { fr: "{name}, votre journée : {date}", es: "{name}, tu día: {date}" },
  "Your day: {date}": { fr: "Votre journée : {date}", es: "Tu día: {date}" },
  "{visits}, prepared {when}. Keep this email: it opens even without signal.": {
    fr: "{visits}, préparé {when}. Gardez ce courriel : il s'ouvre même sans réseau.",
    es: "{visits}, preparado {when}. Guarda este correo: se abre aun sin señal.",
  },
  "at {time}": { fr: "à {time}", es: "a las {time}" },
  "at {time} the evening before": { fr: "à {time} la veille au soir", es: "a las {time} la noche anterior" },
  "For bookings or changes after that, ": { fr: "Pour les réservations ou changements après ça, ", es: "Para reservas o cambios después de eso, " },
  "open My day": { fr: "ouvrez Ma journée", es: "abre Mi día" },
  "open Today": { fr: "ouvrez Aujourd'hui", es: "abre Hoy" },
  Allergies: { fr: "Allergies", es: "Alergias" },
  Health: { fr: "Santé", es: "Salud" },
  Behaviour: { fr: "Comportement", es: "Comportamiento" },
  Vet: { fr: "Vétérinaire", es: "Veterinario" },
  "(deposit paid)": { fr: "(dépôt payé)", es: "(anticipo pagado)" },
  Bring: { fr: "Apporter", es: "Llevar" },
  "Your notes": { fr: "Vos notes", es: "Tus notas" },
  "From the owner": { fr: "Du propriétaire", es: "Del dueño" },
  "Booking message": { fr: "Message de réservation", es: "Mensaje de la reserva" },
  "Tip: download your area in Google Maps or Apple Maps once, so directions also work without signal. Phone calls and texts work with just cell signal.": {
    fr: "Astuce : téléchargez votre secteur une fois dans Google Maps ou Apple Plans pour que l'itinéraire fonctionne aussi sans réseau. Les appels et textos fonctionnent avec le réseau cellulaire seulement.",
    es: "Consejo: descarga tu zona una vez en Google Maps o Apple Maps para que las indicaciones funcionen sin señal. Las llamadas y SMS funcionan solo con señal celular.",
  },
  "Your day: {visits} on {date}": { fr: "Votre journée : {visits} le {date}", es: "Tu día: {visits} el {date}" },
  "You're receiving this because {name} added you to their team.": {
    fr: "Vous recevez ce courriel parce que {name} vous a ajouté à son équipe.",
    es: "Recibes este correo porque {name} te agregó a su equipo.",
  },
  "your salon": { fr: "votre salon", es: "tu local" },
  "You're receiving this because you turned on the morning email in your SimpleBookMe editor.": {
    fr: "Vous recevez ce courriel parce que vous avez activé le courriel du matin dans votre éditeur SimpleBookMe.",
    es: "Recibes este correo porque activaste el correo de la mañana en tu editor de SimpleBookMe.",
  },
  "To stop or change this email, open your editor: Booking & payments → My day.": {
    fr: "Pour arrêter ou changer ce courriel, ouvrez votre éditeur : Réservations et paiements → Ma journée.",
    es: "Para detener o cambiar este correo, abre tu editor: Reservas y pagos → Mi día.",
  },
  "To stop these emails, ask {name}.": { fr: "Pour arrêter ces courriels, demandez à {name}.", es: "Para dejar de recibir estos correos, pídeselo a {name}." },
  "the salon owner": { fr: "le propriétaire du salon", es: "el dueño del local" },

  // Cancellation request
  "{who} would like to cancel {service} on {date}.": { fr: "{who} aimerait annuler {service} le {date}.", es: "{who} quiere cancelar {service} el {date}." },
  "Cancellation request": { fr: "Demande d'annulation", es: "Solicitud de cancelación" },
  "**{who}** would like to cancel their appointment.": { fr: "**{who}** aimerait annuler son rendez-vous.", es: "**{who}** quiere cancelar su cita." },
  When: { fr: "Quand", es: "Cuándo" },
  "Their reason": { fr: "Sa raison", es: "Su motivo" },
  "Review and cancel": { fr: "Vérifier et annuler", es: "Revisar y cancelar" },
  "Cancelling frees the time on your booking page, stops the client's reminders and emails them that it's cancelled. Until you do, the appointment stays on your calendar. You can also cancel it from Upcoming in your editor.": {
    fr: "Annuler libère l'heure sur votre page de réservation, arrête les rappels du client et l'avise par courriel que c'est annulé. D'ici là, le rendez-vous reste dans votre calendrier. Vous pouvez aussi l'annuler depuis À venir dans votre éditeur.",
    es: "Cancelar libera el horario en tu página de reservas, detiene los recordatorios del cliente y le avisa por correo que se canceló. Mientras no lo hagas, la cita sigue en tu calendario. También puedes cancelarla desde Próximas en tu editor.",
  },
  "They paid a deposit: refund it (or not) following your policy.": {
    fr: "Ce client a payé un dépôt : remboursez-le (ou non) selon votre politique.",
    es: "Pagó un anticipo: reembólsalo (o no) según tu política.",
  },
  "Cancellation request: {service} – {who} – {date}": { fr: "Demande d'annulation : {service} – {who} – {date}", es: "Solicitud de cancelación: {service} – {who} – {date}" },
  "You're receiving this because a client used the link in their appointment email.": {
    fr: "Vous recevez ce courriel parce qu'un client a utilisé le lien de son courriel de rendez-vous.",
    es: "Recibes este correo porque un cliente usó el enlace de su correo de la cita.",
  },

  // Route update
  Moved: { fr: "Déplacé", es: "Movida" },
  "No answer": { fr: "Pas de réponse", es: "Sin respuesta" },
  "Couldn't move": { fr: "Impossible à déplacer", es: "No se pudo mover" },
  "{who}: now {new} (was {old})": { fr: "{who} : maintenant {new} (avant {old})", es: "{who}: ahora {new} (antes {old})" },
  "{who}: said yes, but {new} wasn't free. Stays at {old}": {
    fr: "{who} : a accepté, mais {new} n'était plus libre. Reste à {old}",
    es: "{who}: aceptó, pero {new} ya no estaba libre. Se queda a las {old}",
  },
  "{who}: stays at {old}": { fr: "{who} : reste à {old}", es: "{who}: se queda a las {old}" },
  "{answered} of {total} clients have answered.": { fr: "{answered} clients sur {total} ont répondu.", es: "{answered} de {total} clientes respondieron." },
  "Route update for {date}": { fr: "Mise à jour du trajet du {date}", es: "Actualización de ruta del {date}" },
  "{answered} of {total} clients have answered your new times.": {
    fr: "{answered} clients sur {total} ont répondu à vos nouvelles heures.",
    es: "{answered} de {total} clientes respondieron a tus nuevos horarios.",
  },
  "Moved appointments are updated in Upcoming and Route, with their reminders and texts. Open the attached calendar file to update your own calendar. Travel fees stay as booked.": {
    fr: "Les rendez-vous déplacés sont mis à jour dans À venir et Trajet, avec leurs rappels et textos. Ouvrez le fichier de calendrier joint pour mettre à jour votre propre calendrier. Les frais de déplacement restent ceux réservés.",
    es: "Las citas movidas se actualizan en Próximas y Ruta, con sus recordatorios y SMS. Abre el archivo de calendario adjunto para actualizar tu propio calendario. Los cargos por traslado quedan como se reservaron.",
  },
  "Already done for you": { fr: "Déjà fait pour vous", es: "Ya hecho por ti" },
  "See every answer in Edit website → Route → Optimize my route.": {
    fr: "Voyez toutes les réponses dans Modifier votre site → Trajet → Optimiser mon trajet.",
    es: "Mira todas las respuestas en Edita tu sitio → Ruta → Optimizar mi ruta.",
  },
  "{who} moved to {time} on {date}": { fr: "{who} déplacé à {time} le {date}", es: "{who} se movió a las {time} el {date}" },
  "Route update for {date}: {answered} of {total} answered": {
    fr: "Mise à jour du trajet du {date} : {answered} sur {total} ont répondu",
    es: "Actualización de ruta del {date}: {answered} de {total} respondieron",
  },
  "SimpleBookMe · Optimize my route": { fr: "SimpleBookMe · Optimiser mon trajet", es: "SimpleBookMe · Optimizar mi ruta" },

  // Shop items
  "{who} added items to their {date} visit.": { fr: "{who} a ajouté des articles à sa visite du {date}.", es: "{who} agregó artículos a su cita del {date}." },
  "🛍 Bring to this visit": { fr: "🛍 À apporter à cette visite", es: "🛍 Llevar a esta cita" },
  "**{who}** ({pet}) added items from your shop to their visit on **{date} at {time}**.": {
    fr: "**{who}** ({pet}) a ajouté des articles de votre boutique à sa visite du **{date} à {time}**.",
    es: "**{who}** ({pet}) agregó artículos de tu tienda a su cita del **{date} a las {time}**.",
  },
  "**{who}** added items from your shop to their visit on **{date} at {time}**.": {
    fr: "**{who}** a ajouté des articles de votre boutique à sa visite du **{date} à {time}**.",
    es: "**{who}** agregó artículos de tu tienda a su cita del **{date} a las {time}**.",
  },
  "They're on the appointment in Upcoming and Route, and they'll be on the invoice.": {
    fr: "Ils sont sur le rendez-vous dans À venir et Trajet, et ils seront sur la facture.",
    es: "Están en la cita en Próximas y Ruta, y aparecerán en el cobro.",
  },
  "Bring to {date}: {items} – {who}": { fr: "À apporter le {date} : {items} – {who}", es: "Llevar el {date}: {items} – {who}" },
  "SimpleBookMe · Shop": { fr: "SimpleBookMe · Boutique", es: "SimpleBookMe · Tienda" },

  // Verification code
  "your website": { fr: "votre site", es: "tu sitio" },
  "Your code is {code}. It expires in {n} minutes.": { fr: "Votre code est {code}. Il expire dans {n} minutes.", es: "Tu código es {code}. Vence en {n} minutos." },
  "Your verification code": { fr: "Votre code de vérification", es: "Tu código de verificación" },
  "Enter this code to confirm it's you on **{business}** (client details, payment and contact settings, or your subscription):": {
    fr: "Entrez ce code pour confirmer que c'est vous sur **{business}** (renseignements des clients, réglages de paiement et de contact, ou votre abonnement) :",
    es: "Escribe este código para confirmar que eres tú en **{business}** (datos de clientes, ajustes de pago y contacto, o tu suscripción):",
  },
  "The code expires in {n} minutes and can be used once. This device will stay verified for 30 days.": {
    fr: "Le code expire dans {n} minutes et ne peut servir qu'une fois. Cet appareil restera vérifié pendant 30 jours.",
    es: "El código vence en {n} minutos y solo se puede usar una vez. Este dispositivo quedará verificado por 30 días.",
  },
  "Didn't ask for a code? You can ignore this email: nothing changes without it. If you didn't share your edit link, someone may have it. Reply to this email and we'll send you a new one.": {
    fr: "Vous n'avez pas demandé de code? Ignorez ce courriel : rien ne change sans lui. Si vous n'avez pas partagé votre lien de modification, quelqu'un pourrait l'avoir. Répondez à ce courriel et nous vous en enverrons un nouveau.",
    es: "¿No pediste un código? Puedes ignorar este correo: nada cambia sin él. Si no compartiste tu enlace de edición, alguien podría tenerlo. Responde este correo y te enviamos uno nuevo.",
  },
  "You're receiving this because someone asked for a verification code on your SimpleBookMe website.": {
    fr: "Vous recevez ce courriel parce que quelqu'un a demandé un code de vérification sur votre site SimpleBookMe.",
    es: "Recibes este correo porque alguien pidió un código de verificación en tu sitio de SimpleBookMe.",
  },
  "{code} is your SimpleBookMe verification code": { fr: "{code} est votre code de vérification SimpleBookMe", es: "{code} es tu código de verificación de SimpleBookMe" },

  // Free start (trial)
  "You've used {used} of your {max} free bookings. Choose a plan to keep taking bookings.": {
    fr: "Vous avez utilisé {used} de vos {max} réservations gratuites. Choisissez un forfait pour continuer à recevoir des réservations.",
    es: "Usaste {used} de tus {max} reservas gratis. Elige un plan para seguir recibiendo reservas.",
  },
  "Your free bookings end {date}. Choose a plan to keep taking bookings.": {
    fr: "Vos réservations gratuites se terminent le {date}. Choisissez un forfait pour continuer à recevoir des réservations.",
    es: "Tus reservas gratis terminan el {date}. Elige un plan para seguir recibiendo reservas.",
  },
  "Online booking on {business} is paused. Choose a plan to turn it back on.": {
    fr: "La réservation en ligne de {business} est en pause. Choisissez un forfait pour la réactiver.",
    es: "Las reservas en línea de {business} están en pausa. Elige un plan para reactivarlas.",
  },
  "1 free booking left": { fr: "1 réservation gratuite restante", es: "Te queda 1 reserva gratis" },
  "{n} free bookings left": { fr: "{n} réservations gratuites restantes", es: "Te quedan {n} reservas gratis" },
  "**{business}** has taken **{used} of {max}** free bookings, nice work! After your last free booking, online booking pauses until you choose a plan. Choose one now and your booking page keeps working without a break.": {
    fr: "**{business}** a reçu **{used} sur {max}** réservations gratuites, bravo! Après votre dernière réservation gratuite, la réservation en ligne s'arrête jusqu'à ce que vous choisissiez un forfait. Choisissez-en un maintenant et votre page de réservation continue sans interruption.",
    es: "**{business}** ya recibió **{used} de {max}** reservas gratis, ¡buen trabajo! Después de tu última reserva gratis, las reservas en línea se pausan hasta que elijas un plan. Elige uno ahora y tu página de reservas sigue funcionando sin interrupción.",
  },
  "Your free period ends in 1 day": { fr: "Votre période gratuite se termine dans 1 jour", es: "Tu periodo gratis termina en 1 día" },
  "Your free period ends in {n} days": { fr: "Votre période gratuite se termine dans {n} jours", es: "Tu periodo gratis termina en {n} días" },
  "Your free Pro period for **{business}** ends on **{date}**. Choose a plan now and your booking page keeps working without a break.": {
    fr: "Votre période Pro gratuite pour **{business}** se termine le **{date}**. Choisissez un forfait maintenant et votre page de réservation continue sans interruption.",
    es: "Tu periodo Pro gratis de **{business}** termina el **{date}**. Elige un plan ahora y tu página de reservas sigue funcionando sin interrupción.",
  },
  "Your website for **{business}** is still online, but **online booking is paused**: clients see your phone and email instead of the booking form. Choose a plan and booking turns back on straight away. All your settings and clients are kept.": {
    fr: "Votre site pour **{business}** est toujours en ligne, mais **la réservation en ligne est en pause** : les clients voient votre téléphone et votre courriel au lieu du formulaire. Choisissez un forfait et la réservation revient tout de suite. Tous vos réglages et vos clients sont gardés.",
    es: "Tu sitio de **{business}** sigue en línea, pero **las reservas en línea están en pausa**: los clientes ven tu teléfono y correo en lugar del formulario. Elige un plan y las reservas vuelven de inmediato. Toda tu configuración y tus clientes se conservan.",
  },
  "1 groomer": { fr: "1 toiletteur", es: "1 estilista" },
  "{n} groomers": { fr: "{n} toiletteurs", es: "{n} estilistas" },
  "can reply to clients' texts": { fr: "peuvent répondre aux textos des clients", es: "pueden responder los SMS de los clientes" },
  "replies forwarded to them": { fr: "réponses qui leur sont transférées", es: "las respuestas se les reenvían" },
  "That's **{plan}** ({price}) + **{team} × ${seat}**{note}: everything you use today, nothing changes for you or your clients.": {
    fr: "C'est **{plan}** ({price}) + **{team} × {seat} $**{note} : tout ce que vous utilisez aujourd'hui, rien ne change pour vous ni pour vos clients.",
    es: "Es **{plan}** ({price}) + **{team} × ${seat}**{note}: todo lo que usas hoy, nada cambia para ti ni para tus clientes.",
  },
  "That's **{plan}**: everything you use today, nothing changes for you or your clients.": {
    fr: "C'est **{plan}** : tout ce que vous utilisez aujourd'hui, rien ne change pour vous ni pour vos clients.",
    es: "Es **{plan}**: todo lo que usas hoy, nada cambia para ti ni para tus clientes.",
  },
  "Keep your features for {price}/month": { fr: "Gardez vos fonctions pour {price}/mois", es: "Conserva tus funciones por {price}/mes" },
  "Keep my features · {plan} · {price}/mo": { fr: "Garder mes fonctions · {plan} · {price}/mois", es: "Conservar mis funciones · {plan} · {price}/mes" },
  "Or choose another plan": { fr: "Ou choisissez un autre forfait", es: "O elige otro plan" },
  "groomers can reply": { fr: "les toiletteurs peuvent répondre", es: "los estilistas pueden responder" },
  "replies forwarded": { fr: "réponses transférées", es: "respuestas reenviadas" },
  mo: { fr: "mois", es: "mes" },
  "Your team: {team} besides you. Pro and Pro Plus: {price}/month each, or {reply}/month each on Pro Plus so they can answer clients' texts from their own phone. Basic has no team: your groomers' calendars pause.": {
    fr: "Votre équipe : {team} en plus de vous. Pro et Pro Plus : {price}/mois chacun, ou {reply}/mois chacun avec Pro Plus pour qu'ils puissent répondre aux textos des clients de leur propre téléphone. Basic n'a pas d'équipe : les calendriers de vos toiletteurs sont mis en pause.",
    es: "Tu equipo: {team} además de ti. Pro y Pro Plus: {price}/mes cada uno, o {reply}/mes cada uno en Pro Plus para que respondan los SMS de los clientes desde su propio celular. Basic no tiene equipo: los calendarios de tus estilistas se pausan.",
  },
  "Your team: {team} besides you. Pro and Pro Plus: {price}/month each. Basic has no team: your groomers' calendars pause.": {
    fr: "Votre équipe : {team} en plus de vous. Pro et Pro Plus : {price}/mois chacun. Basic n'a pas d'équipe : les calendriers de vos toiletteurs sont mis en pause.",
    es: "Tu equipo: {team} además de ti. Pro y Pro Plus: {price}/mes cada uno. Basic no tiene equipo: los calendarios de tus estilistas se pausan.",
  },
  "Pro Plus · {price}/month: everything in Pro, plus": { fr: "Pro Plus · {price}/mois : tout ce qu'il y a dans Pro, plus", es: "Pro Plus · {price}/mes: todo lo de Pro, más" },
  "Pro · {price}/month: everything in Basic, plus": { fr: "Pro · {price}/mois : tout ce qu'il y a dans Basic, plus", es: "Pro · {price}/mes: todo lo de Basic, más" },
  "Pro for mobile groomers: also includes": { fr: "Pro pour les toiletteurs mobiles : inclut aussi", es: "Pro para estilistas a domicilio: también incluye" },
  "Basic · {price}/month": { fr: "Basic · {price}/mois", es: "Basic · {price}/mes" },
  "Prices in USD or CAD, plus applicable tax. No contract: cancel anytime from Subscription in your editor.": {
    fr: "Prix en $ US ou $ CA, plus les taxes applicables. Sans contrat : annulez en tout temps dans Abonnement dans votre éditeur.",
    es: "Precios en USD, más impuestos aplicables. Sin contrato: cancela cuando quieras desde Suscripción en tu editor.",
  },
  "Your free SimpleBookMe period ends {date} – {business}": {
    fr: "Votre période gratuite SimpleBookMe se termine le {date} – {business}",
    es: "Tu periodo gratis de SimpleBookMe termina el {date} – {business}",
  },
  "Keep your features for {price}/month – online booking is paused for {business}": {
    fr: "Gardez vos fonctions pour {price}/mois – la réservation en ligne est en pause pour {business}",
    es: "Conserva tus funciones por {price}/mes – las reservas en línea están en pausa en {business}",
  },
};
