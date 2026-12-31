import type { OwnerDict } from "../owner";

/*
 * Shared setup components (components/pet/*Settings.tsx, PayMethodsPicker,
 * GalleryUploader, OwnerPhotoUpload, setup/SiteReady) in French and Spanish.
 * The editor uses the same components: these also cover it once it's translated.
 */
export const SETUP_TEXT_2: OwnerDict = {
  // How do you get paid? (PayMethodsPicker + app/lib/payMethods.ts)
  "How do you get paid?": { fr: "Comment êtes-vous payé?", es: "¿Cómo te pagan?" },
  "Tick every way clients can pay you. Clients only get a payment link after the visit if you choose an online method; otherwise their invoice and confirmation simply tell them how to pay.": {
    fr: "Cochez toutes les façons dont vos clients peuvent vous payer. Ils reçoivent un lien de paiement après la visite seulement si vous choisissez une méthode en ligne; sinon, leur facture et leur confirmation leur disent simplement comment payer.",
    es: "Marca todas las formas en que tus clientes te pueden pagar. Solo reciben un enlace de pago después de la cita si eliges un método en línea; si no, su recibo y su confirmación solo les dicen cómo pagar.",
  },
  Cash: { fr: "Comptant", es: "Efectivo" },
  "Paid at the visit.": { fr: "Payé à la visite.", es: "Se paga en la cita." },
  "Card on my own machine": { fr: "Carte sur mon propre terminal", es: "Tarjeta en mi propia terminal" },
  "Your Square, Clover, Moneris or other card reader.": {
    fr: "Votre terminal Square, Clover, Moneris ou autre.",
    es: "Tu terminal Square, Clip, Mercado Pago u otra.",
  },
  "Card online with SimpleBookMe": { fr: "Carte en ligne avec SimpleBookMe", es: "Tarjeta en línea con SimpleBookMe" },
  "Pay link or QR code with tips, straight to your Stripe account (Pro).": {
    fr: "Lien ou code QR de paiement avec pourboire, directement dans votre compte Stripe (Pro).",
    es: "Enlace o código QR de pago con propina, directo a tu cuenta de Stripe (Pro).",
  },
  "My own payment link": { fr: "Mon propre lien de paiement", es: "Mi propio enlace de pago" },
  "PayPal.me, a Square or Stripe payment link, etc.": {
    fr: "PayPal.me, un lien de paiement Square ou Stripe, etc.",
    es: "PayPal.me, un enlace de pago de Mercado Pago, Stripe, etc.",
  },
  "Interac e-Transfer": { fr: "Virement Interac", es: "Interac e-Transfer (Canadá)" },
  "Clients send it to your email or phone.": { fr: "Vos clients l'envoient à votre courriel ou à votre téléphone.", es: "Tus clientes lo envían a tu correo o teléfono." },
  link: { fr: "lien", es: "enlace" },
  "PayPal.me links get the exact amount; others ask the client to enter it.": {
    fr: "Les liens PayPal.me reçoivent le montant exact; les autres demandent au client de l'entrer.",
    es: "Los enlaces de PayPal.me llevan el monto exacto; los demás le piden al cliente escribirlo.",
  },
  "Please enter a full link starting with https://": { fr: "Entrez un lien complet commençant par https://", es: "Escribe un enlace completo que empiece con https://" },
  "Email or phone for e-Transfers": { fr: "Courriel ou téléphone pour les virements", es: "Correo o teléfono para transferencias" },
  "After setup, connect your Stripe account in the editor (Booking & payments). Pro feature, free for your first 100 grooms.": {
    fr: "Après la création, connectez votre compte Stripe dans l'éditeur (Booking & payments). Fonction Pro, gratuite pour vos 100 premiers toilettages.",
    es: "Después, conecta tu cuenta de Stripe en el editor (Booking & payments). Función Pro, gratis en tus primeros 100 servicios.",
  },
  "Connect your Stripe account below (Card payments & tips).": {
    fr: "Connectez votre compte Stripe ci-dessous (paiements par carte et pourboires).",
    es: "Conecta tu cuenta de Stripe abajo (pagos con tarjeta y propinas).",
  },
  "After each visit, the client's invoice has a Pay button": {
    fr: "Après chaque visite, la facture du client a un bouton Payer",
    es: "Después de cada cita, el recibo del cliente tiene un botón Pagar",
  },
  "No payment links: after each visit, the client's invoice just lists the total and how to pay": {
    fr: "Aucun lien de paiement : après chaque visite, la facture du client indique seulement le total et comment payer",
    es: "Sin enlaces de pago: después de cada cita, el recibo del cliente solo muestra el total y cómo pagar",
  },
  ", plus your other ways to pay.": { fr: ", et vos autres façons de payer.", es: ", más tus otras formas de pago." },

  // Which pets
  "Which pets do you groom?": { fr: "Quels animaux toilettez-vous?", es: "¿Qué mascotas atiendes?" },
  "🐶 Dogs only": { fr: "🐶 Chiens seulement", es: "🐶 Solo perros" },
  "🐱 Cats only": { fr: "🐱 Chats seulement", es: "🐱 Solo gatos" },
  "🐶🐱 Dogs and cats": { fr: "🐶🐱 Chiens et chats", es: "🐶🐱 Perros y gatos" },
  "With one kind, clients never see a dog / cat choice, and your Google title says {title}. You can change this any time.": {
    fr: "Avec un seul type, vos clients ne voient jamais le choix chien / chat, et votre titre Google dit {title}. Vous pouvez changer ça en tout temps.",
    es: "Con un solo tipo, tus clientes nunca ven la opción perro / gato, y tu título en Google dice {title}. Puedes cambiarlo cuando quieras.",
  },
  "“Cat Grooming”": { fr: "« Toilettage de chats »", es: "\"Estética felina\"" },
  "“Dog Grooming”": { fr: "« Toilettage de chiens »", es: "\"Estética canina\"" },

  // Policy
  "Grooming policy (digital agreement)": { fr: "Politique de toilettage (entente numérique)", es: "Política de servicio (acuerdo digital)" },
  "Clients must tick “I agree” before booking. We save when they agreed and which version, on each visit in Clients: useful if there's ever a disagreement about matting, a shave-down or a late cancellation.": {
    fr: "Vos clients doivent cocher « J'accepte » avant de réserver. Nous enregistrons quand ils ont accepté et quelle version, à chaque visite dans Clients : utile en cas de désaccord sur des nœuds, une tonte courte ou une annulation tardive.",
    es: "Tus clientes deben marcar \"Acepto\" antes de reservar. Guardamos cuándo aceptaron y qué versión, en cada cita dentro de Clients: útil si alguna vez hay un desacuerdo por nudos, un rapado o una cancelación tardía.",
  },
  "Ask clients to agree to my policy": { fr: "Demander à mes clients d'accepter ma politique", es: "Pedir a mis clientes que acepten mi política" },
  "Edit it to match how you work. Changing the text creates a new version.": {
    fr: "Modifiez-la selon votre façon de travailler. Changer le texte crée une nouvelle version.",
    es: "Edítala según cómo trabajas. Cambiar el texto crea una nueva versión.",
  },
  "Reset to our template": { fr: "Revenir à notre modèle", es: "Volver a nuestra plantilla" },
  "This template is a starting point, not legal advice.": {
    fr: "Ce modèle est un point de départ, pas un avis juridique.",
    es: "Esta plantilla es un punto de partida, no asesoría legal.",
  },

  // Deposit
  "Appointment deposit": { fr: "Dépôt pour les rendez-vous", es: "Anticipo para citas" },
  "Optional. Ask clients for a deposit to cut no-shows. Clients see it when they book, and get your payment link in their confirmation email, so they only pay after you accept the time.": {
    fr: "Facultatif. Demandez un dépôt pour réduire les absences. Vos clients le voient en réservant et reçoivent votre lien de paiement dans leur courriel de confirmation : ils paient seulement après que vous avez accepté l'heure.",
    es: "Opcional. Pide un anticipo para evitar que no lleguen. Tus clientes lo ven al reservar y reciben tu enlace de pago en su correo de confirmación, así que solo pagan después de que aceptas la hora.",
  },
  "Ask for a deposit": { fr: "Demander un dépôt", es: "Pedir un anticipo" },
  "Deposit amount": { fr: "Montant du dépôt", es: "Monto del anticipo" },
  "$20 deposit, taken off your groom price": { fr: "Dépôt de 20 $, déduit du prix du toilettage", es: "Anticipo de $200, se descuenta del precio" },
  "Your payment link": { fr: "Votre lien de paiement", es: "Tu enlace de pago" },
  "https://buy.stripe.com/… or your Square / PayPal link": {
    fr: "https://buy.stripe.com/… ou votre lien Square / PayPal",
    es: "https://buy.stripe.com/… o tu enlace de Mercado Pago / PayPal",
  },
  "Use the full link starting with https://": { fr: "Utilisez le lien complet commençant par https://", es: "Usa el enlace completo que empieza con https://" },
  "Create a fixed-amount payment link in Stripe (Payment Links), Square (Online Checkout links) or PayPal, then paste it here. Payments go straight to your account.": {
    fr: "Créez un lien de paiement à montant fixe dans Stripe (Payment Links), Square (liens de paiement en ligne) ou PayPal, puis collez-le ici. Les paiements vont directement dans votre compte.",
    es: "Crea un enlace de pago de monto fijo en Stripe (Payment Links), Mercado Pago o PayPal y pégalo aquí. Los pagos llegan directo a tu cuenta.",
  },
  "Deposit policy": { fr: "Politique de dépôt", es: "Política del anticipo" },
  "(optional)": { fr: "(facultatif)", es: "(opcional)" },
  "Non-refundable if cancelled less than 24 hours before": {
    fr: "Non remboursable si annulé moins de 24 heures avant",
    es: "No reembolsable si cancelas con menos de 24 horas",
  },
  "Add the amount and a valid payment link to turn deposits on.": {
    fr: "Ajoutez le montant et un lien de paiement valide pour activer les dépôts.",
    es: "Agrega el monto y un enlace de pago válido para activar los anticipos.",
  },
  "Mark deposits as paid in **Clients** once you see the payment in your payment app.": {
    fr: "Marquez les dépôts comme payés dans **Clients** dès que vous voyez le paiement dans votre application de paiement.",
    es: "Marca los anticipos como pagados en **Clients** cuando veas el pago en tu app de pagos.",
  },

  // Rebook reminders + price estimate
  "Rebook reminders": { fr: "Rappels pour reprendre rendez-vous", es: "Recordatorios para volver a reservar" },
  "A week before a pet is due for the next groom, the owner gets an email with a button to book again. Sent automatically after you confirm an appointment.": {
    fr: "Une semaine avant le prochain toilettage prévu, le propriétaire reçoit un courriel avec un bouton pour réserver de nouveau. Envoyé automatiquement après que vous confirmez un rendez-vous.",
    es: "Una semana antes de que toque el siguiente servicio, el dueño recibe un correo con un botón para reservar de nuevo. Se envía solo después de que confirmas una cita.",
  },
  "Send rebook reminders": { fr: "Envoyer des rappels", es: "Enviar recordatorios" },
  "Most pets come back every": { fr: "La plupart des animaux reviennent aux", es: "La mayoría de las mascotas vuelven cada" },
  "{n} weeks": { fr: "{n} semaines", es: "{n} semanas" },
  "Grooming price estimate": { fr: "Estimation du prix de toilettage", es: "Cotizador de estética" },
  "Adds a \"Get a price estimate\" button to your website. Owners pick their dog's size, service, coat condition and add-ons, see an estimated price and send you the request.": {
    fr: "Ajoute un bouton « Obtenir une estimation » à votre site. Les propriétaires choisissent la taille de leur chien, le service, l'état du pelage et les extras, voient un prix estimé et vous envoient la demande.",
    es: "Agrega un botón \"Cotizar precio\" a tu sitio. Los dueños eligen el tamaño de su perro, el servicio, el estado del pelaje y extras, ven un precio estimado y te envían la solicitud.",
  },
  "Show the price estimate on my website": { fr: "Afficher l'estimation sur mon site", es: "Mostrar el cotizador en mi sitio" },
  "Full-groom price by size": { fr: "Prix du toilettage complet selon la taille", es: "Precio del servicio completo por tamaño" },
  Size: { fr: "Taille", es: "Tamaño" },
  "+ Add size": { fr: "+ Ajouter une taille", es: "+ Agregar tamaño" },
  "New size": { fr: "Nouvelle taille", es: "Nuevo tamaño" },
  "Services (% of the full-groom price)": { fr: "Services (% du prix du toilettage complet)", es: "Servicios (% del precio del servicio completo)" },
  Service: { fr: "Service", es: "Servicio" },
  "New service": { fr: "Nouveau service", es: "Nuevo servicio" },
  "Coat condition (extra charge)": { fr: "État du pelage (frais supplémentaires)", es: "Estado del pelaje (cargo extra)" },
  "Coat condition": { fr: "État du pelage", es: "Estado del pelaje" },
  "+ Add coat condition": { fr: "+ Ajouter un état du pelage", es: "+ Agregar estado del pelaje" },
  "New condition": { fr: "Nouvel état", es: "Nuevo estado" },
  "Add-ons": { fr: "Extras", es: "Extras" },
  "Add-on": { fr: "Extra", es: "Extra" },
  "+ Add add-on": { fr: "+ Ajouter un extra", es: "+ Agregar extra" },
  "New add-on": { fr: "Nouvel extra", es: "Nuevo extra" },
  Currency: { fr: "Devise", es: "Moneda" },

  // Bookings, emails and texts (MessagingSettings)
  "Bookings, emails and texts": { fr: "Réservations, courriels et textos", es: "Reservas, correos y SMS" },
  "How clients book and how you and your clients hear about appointments.": {
    fr: "Comment vos clients réservent, et comment vous et vos clients êtes avisés des rendez-vous.",
    es: "Cómo reservan tus clientes y cómo se enteran tú y ellos de las citas.",
  },
  "Can clients book online?": { fr: "Vos clients peuvent-ils réserver en ligne?", es: "¿Tus clientes pueden reservar en línea?" },
  "Yes, clients book on my website": { fr: "Oui, mes clients réservent sur mon site", es: "Sí, reservan en mi sitio" },
  "You can still add appointments yourself (Upcoming → + New appointment).": {
    fr: "Vous pouvez quand même ajouter des rendez-vous vous-même (Upcoming → + New appointment).",
    es: "Igual puedes agregar citas tú mismo (Upcoming → + New appointment).",
  },
  "No, I book appointments myself": { fr: "Non, je prends les rendez-vous moi-même", es: "No, yo agendo las citas" },
  "Your website shows “Call or text to book” instead of a booking form. You add appointments in Upcoming → + New appointment.": {
    fr: "Votre site affiche « Appelez ou textez pour réserver » au lieu d'un formulaire. Vous ajoutez les rendez-vous dans Upcoming → + New appointment.",
    es: "Tu sitio muestra \"Llama o escribe para reservar\" en lugar de un formulario. Agregas las citas en Upcoming → + New appointment.",
  },
  "How do clients hear from you?": { fr: "Comment vos clients reçoivent-ils vos messages?", es: "¿Cómo reciben tus mensajes tus clientes?" },
  "Email only": { fr: "Courriel seulement", es: "Solo correo" },
  "Confirmations, reminders and receipts by email. Every plan.": {
    fr: "Confirmations, rappels et reçus par courriel. Tous les forfaits.",
    es: "Confirmaciones, recordatorios y recibos por correo. Todos los planes.",
  },
  "Text messages only": { fr: "Textos seulement", es: "Solo SMS" },
  "Clients book with their mobile number, no email needed. Everything goes by text.": {
    fr: "Vos clients réservent avec leur numéro de cellulaire, sans courriel. Tout passe par texto.",
    es: "Tus clientes reservan con su celular, sin correo. Todo llega por SMS.",
  },
  "Both email and texts": { fr: "Courriel et textos", es: "Correo y SMS" },
  "Clients give their email and mobile number. You choose which messages also go by text.": {
    fr: "Vos clients donnent leur courriel et leur cellulaire. Vous choisissez quels messages partent aussi par texto.",
    es: "Tus clientes dan su correo y su celular. Tú eliges qué mensajes también van por SMS.",
  },
  "Texts are part of Pro Plus. Upgrade in Subscription to turn them on.": {
    fr: "Les textos font partie de Pro Plus. Passez à Pro Plus dans Subscription pour les activer.",
    es: "Los SMS son parte de Pro Plus. Cambia de plan en Subscription para activarlos.",
  },
  "Texts are part of Pro Plus. Your choice is saved: until you upgrade (in Subscription), clients get everything by email.": {
    fr: "Les textos font partie de Pro Plus. Votre choix est enregistré : d'ici à ce que vous passiez à Pro Plus (dans Subscription), vos clients reçoivent tout par courriel.",
    es: "Los SMS son parte de Pro Plus. Tu elección queda guardada: hasta que cambies de plan (en Subscription), tus clientes reciben todo por correo.",
  },
  "Texts are part of Pro Plus. Your choice is saved: until you upgrade (in Subscription), clients get everything by email and give their email when booking.": {
    fr: "Les textos font partie de Pro Plus. Votre choix est enregistré : d'ici à ce que vous passiez à Pro Plus (dans Subscription), vos clients reçoivent tout par courriel et donnent leur courriel en réservant.",
    es: "Los SMS son parte de Pro Plus. Tu elección queda guardada: hasta que cambies de plan (en Subscription), tus clientes reciben todo por correo y dan su correo al reservar.",
  },
  "Which messages go to clients by text?": { fr: "Quels messages partent par texto?", es: "¿Qué mensajes van por SMS?" },
  Confirmation: { fr: "Confirmation", es: "Confirmación" },
  "“Your appointment is confirmed for Tue 10:00 AM”": {
    fr: "« Votre rendez-vous est confirmé pour mar. 10 h »",
    es: "\"Tu cita está confirmada para el mar 10:00\"",
  },
  "Day-before reminder": { fr: "Rappel la veille", es: "Recordatorio un día antes" },
  "Sent the day before the visit": { fr: "Envoyé la veille de la visite", es: "Se envía un día antes de la cita" },
  "Changes and cancellations": { fr: "Changements et annulations", es: "Cambios y cancelaciones" },
  "Time moved, appointment cancelled": { fr: "Heure déplacée, rendez-vous annulé", es: "Hora cambiada, cita cancelada" },
  "After-visit review link": { fr: "Lien d'avis après la visite", es: "Enlace de reseña después de la cita" },
  "“Thanks! Leave us a Google review”": { fr: "« Merci! Laissez-nous un avis Google »", es: "\"¡Gracias! Déjanos una reseña en Google\"" },
  "{n} texts a month are included (texts you send and these messages; a long text counts as 2; texts clients send you are free).": {
    fr: "{n} textos par mois sont inclus (vos textos et ces messages; un long texto compte pour 2; les textos que vos clients vous envoient sont gratuits).",
    es: "Se incluyen {n} SMS al mes (los que envías y estos mensajes; un SMS largo cuenta como 2; los que te envían tus clientes son gratis).",
  },
  "Messages you switch off aren't sent at all, since clients have no email.": {
    fr: "Les messages désactivés ne sont pas envoyés du tout, puisque vos clients n'ont pas de courriel.",
    es: "Los mensajes que desactivas no se envían, porque tus clientes no tienen correo.",
  },
  "Everything also goes by email.": { fr: "Tout part aussi par courriel.", es: "Todo también llega por correo." },
  "How do you want new booking requests?": { fr: "Comment voulez-vous recevoir les nouvelles demandes?", es: "¿Cómo quieres recibir las solicitudes nuevas?" },
  Email: { fr: "Courriel", es: "Correo" },
  "Text to my phone": { fr: "Texto sur mon téléphone", es: "SMS a mi teléfono" },
  Both: { fr: "Les deux", es: "Ambos" },
  Free: { fr: "Gratuit", es: "Gratis" },
  "Uses 1 text each": { fr: "Utilise 1 texto chacune", es: "Usa 1 SMS cada una" },
  "Add your phone number (Contact details) to get texts.": {
    fr: "Ajoutez votre numéro de téléphone (coordonnées) pour recevoir des textos.",
    es: "Agrega tu teléfono (datos de contacto) para recibir SMS.",
  },
  "Forward clients' text replies to my phone": { fr: "Transférer les réponses par texto de mes clients sur mon téléphone", es: "Reenviar a mi teléfono las respuestas por SMS de mis clientes" },
  "When a client answers a text (e.g. “I need to cancel”), you get it on your phone too (1 text each). It's always saved in 💬 Texts, where you can reply.": {
    fr: "Quand un client répond à un texto (p. ex. « Je dois annuler »), vous le recevez aussi sur votre téléphone (1 texto chacun). C'est toujours enregistré dans 💬 Texts, où vous pouvez répondre.",
    es: "Cuando un cliente responde un SMS (p. ej. \"Necesito cancelar\"), también te llega a tu teléfono (1 SMS cada uno). Siempre queda guardado en 💬 Texts, donde puedes responder.",
  },
  "Your cell for clients' text replies": { fr: "Votre cellulaire pour les réponses par texto", es: "Tu celular para las respuestas por SMS" },
  "(private)": { fr: "(privé)", es: "(privado)" },
  "e.g. 604 555 0100": { fr: "p. ex. 514 555 0100", es: "p. ej. 33 1234 5678" },
  "🔒 Never shown on your website (that's the phone in Contact details). When a client replies to one of our texts, it's sent to this number too (about 2¢ each) and saved in 💬 Texts.": {
    fr: "🔒 Jamais affiché sur votre site (c'est le téléphone des coordonnées qui l'est). Quand un client répond à l'un de nos textos, la réponse est aussi envoyée à ce numéro (environ 2 ¢ chacune) et enregistrée dans 💬 Texts.",
    es: "🔒 Nunca se muestra en tu sitio (ese es el teléfono de tus datos de contacto). Cuando un cliente responde uno de nuestros SMS, también se envía a este número (unos 2¢ cada uno) y se guarda en 💬 Texts.",
  },
  "Forward clients' replies to this cell": { fr: "Transférer les réponses des clients à ce cellulaire", es: "Reenviar las respuestas de los clientes a este celular" },
  "Put this cell in texts to clients": { fr: "Mettre ce cellulaire dans les textos aux clients", es: "Poner este celular en los SMS a clientes" },
  "Texts say “To change it, text or call [your cell]”, so clients text you directly (free). Only clients who get a text see it, never the website.": {
    fr: "Les textos disent « Pour changer, textez ou appelez [votre cellulaire] », pour que vos clients vous écrivent directement (gratuit). Seuls les clients qui reçoivent un texto le voient, jamais le site.",
    es: "Los SMS dicen \"Para cambiarla, escribe o llama al [tu celular]\", así tus clientes te escriben directo (gratis). Solo lo ven los clientes que reciben un SMS, nunca el sitio.",
  },
  "Email me copies": { fr: "M'envoyer des copies par courriel", es: "Enviarme copias por correo" },
  "A copy of each confirmed appointment, “time to leave” for home visits, and invoice reminders. New booking requests and clients' text replies always reach you by email": {
    fr: "Une copie de chaque rendez-vous confirmé, « c'est l'heure de partir » pour les visites à domicile, et les rappels de factures. Les nouvelles demandes et les réponses par texto de vos clients vous arrivent toujours par courriel",
    es: "Una copia de cada cita confirmada, \"hora de salir\" para citas a domicilio y recordatorios de cobro. Las solicitudes nuevas y las respuestas por SMS de tus clientes siempre te llegan por correo",
  },
  "(or text)": { fr: "(ou par texto)", es: "(o por SMS)" },

  // Mobile services (MobileSettings + ZoneSettings)
  "Mobile services": { fr: "Services mobiles", es: "Servicio a domicilio" },
  "For services you do at the client's home. Clients enter their address (a postal code is enough) when booking and see the travel fee. Your calendar blocks the drive time, and we email you when it's time to leave.": {
    fr: "Pour les services que vous faites chez le client. Vos clients entrent leur adresse (un code postal suffit) en réservant et voient les frais de déplacement. Votre calendrier bloque le temps de route, et nous vous écrivons quand c'est l'heure de partir.",
    es: "Para los servicios que haces en casa del cliente. Tus clientes escriben su dirección (basta el código postal) al reservar y ven el cargo por traslado. Tu calendario bloquea el tiempo de manejo y te avisamos por correo cuando es hora de salir.",
  },
  "🔒 Mobile grooming is a Pro feature. Your settings are kept, but clients won't see them on your plan.": {
    fr: "🔒 Le toilettage mobile est une fonction Pro. Vos réglages sont gardés, mais vos clients ne les verront pas avec votre forfait.",
    es: "🔒 El servicio a domicilio es una función Pro. Tu configuración se guarda, pero tus clientes no la verán con tu plan.",
  },
  "Upgrade to Pro": { fr: "Passer à Pro", es: "Cambiar a Pro" },
  "Do you ever groom at your clients' homes (mobile grooming)?": {
    fr: "Faites-vous parfois du toilettage chez vos clients (toilettage mobile)?",
    es: "¿Alguna vez atiendes en casa de tus clientes (servicio a domicilio)?",
  },
  "No, clients come to me": { fr: "Non, mes clients viennent à moi", es: "No, los clientes vienen a mí" },
  "At my salon or home studio. Bookings don't ask for an address, and clients get yours.": {
    fr: "À mon salon ou à mon studio maison. Les réservations ne demandent pas d'adresse, et vos clients reçoivent la vôtre.",
    es: "En mi local o estudio en casa. Las reservas no piden dirección y tus clientes reciben la tuya.",
  },
  "Yes, I only travel to clients": { fr: "Oui, je me déplace seulement chez mes clients", es: "Sí, solo voy a domicilio" },
  "Every booking asks for the client's address and shows the travel fee.": {
    fr: "Chaque réservation demande l'adresse du client et affiche les frais de déplacement.",
    es: "Cada reserva pide la dirección del cliente y muestra el cargo por traslado.",
  },
  "Some services at my salon, some at the client's home. You choose which below.": {
    fr: "Certains services à mon salon, d'autres chez le client. Vous choisissez lesquels ci-dessous.",
    es: "Algunos servicios en mi local y otros a domicilio. Eliges cuáles abajo.",
  },
  "Choose one. You can change it any time in the editor.": {
    fr: "Choisissez-en un. Vous pourrez le changer en tout temps dans l'éditeur.",
    es: "Elige una opción. Puedes cambiarla cuando quieras en el editor.",
  },
  "Where do you do each service?": { fr: "Où faites-vous chaque service?", es: "¿Dónde haces cada servicio?" },
  "Client's home: the client enters their address and sees the travel fee. Salon: no address asked, and the client's emails show your salon address (Contact details → Address). Both: the client chooses when booking.": {
    fr: "Chez le client : le client entre son adresse et voit les frais de déplacement. Salon : aucune adresse demandée, et les courriels du client affichent l'adresse de votre salon (coordonnées → adresse). Les deux : le client choisit en réservant.",
    es: "A domicilio: el cliente escribe su dirección y ve el cargo por traslado. Local: no se pide dirección y los correos del cliente muestran la dirección de tu local (datos de contacto → dirección). Ambos: el cliente elige al reservar.",
  },
  "🚐 Client's home": { fr: "🚐 Chez le client", es: "🚐 A domicilio" },
  "🏠 My salon": { fr: "🏠 Mon salon", es: "🏠 Mi local" },
  "🚐/🏠 Both: client chooses": { fr: "🚐/🏠 Les deux : le client choisit", es: "🚐/🏠 Ambos: el cliente elige" },
  "Add your services first, then choose here.": { fr: "Ajoutez d'abord vos services, puis choisissez ici.", es: "Primero agrega tus servicios y luego elige aquí." },
  "Several services booked together: only the places all of them allow.": {
    fr: "Plusieurs services réservés ensemble : seulement les endroits permis pour tous.",
    es: "Varios servicios reservados juntos: solo los lugares que todos permiten.",
  },
  "📍 **Every booking asks for the client's address** (a postal code or neighbourhood is enough) and shows the travel fee. No such booking goes through without it, so your route, drive times and route optimization always work.": {
    fr: "📍 **Chaque réservation demande l'adresse du client** (un code postal ou un quartier suffit) et affiche les frais de déplacement. Aucune réservation ne passe sans elle : votre trajet, vos temps de route et l'optimisation du trajet fonctionnent toujours.",
    es: "📍 **Cada reserva pide la dirección del cliente** (basta el código postal o la colonia) y muestra el cargo por traslado. Ninguna reserva pasa sin ella, así tu ruta, tus tiempos de manejo y la optimización de ruta siempre funcionan.",
  },
  "📍 **Every home-visit booking asks for the client's address** (a postal code or neighbourhood is enough) and shows the travel fee. No such booking goes through without it, so your route, drive times and route optimization always work.": {
    fr: "📍 **Chaque réservation à domicile demande l'adresse du client** (un code postal ou un quartier suffit) et affiche les frais de déplacement. Aucune réservation ne passe sans elle : votre trajet, vos temps de route et l'optimisation du trajet fonctionnent toujours.",
    es: "📍 **Cada reserva a domicilio pide la dirección del cliente** (basta el código postal o la colonia) y muestra el cargo por traslado. Ninguna reserva pasa sin ella, así tu ruta, tus tiempos de manejo y la optimización de ruta siempre funcionan.",
  },
  "Where you drive from": { fr: "D'où vous partez", es: "Desde dónde sales" },
  "Street address or postal code, city": { fr: "Adresse ou code postal, ville", es: "Dirección o código postal, ciudad" },
  "Checking…": { fr: "Vérification…", es: "Revisando…" },
  Check: { fr: "Vérifier", es: "Revisar" },
  "Found:": { fr: "Trouvé :", es: "Encontrado:" },
  "Private: clients never see it, only their distance and fee.": {
    fr: "Privé : vos clients ne la voient jamais, seulement leur distance et les frais.",
    es: "Privado: tus clientes nunca la ven, solo su distancia y el cargo.",
  },
  "Distance in": { fr: "Distance en", es: "Distancia en" },
  miles: { fr: "milles", es: "millas" },
  "Free within": { fr: "Gratuit jusqu'à", es: "Gratis hasta" },
  "Then per": { fr: "Ensuite par", es: "Luego por" },
  "Max distance": { fr: "Distance max.", es: "Distancia máx." },
  "No limit": { fr: "Aucune limite", es: "Sin límite" },
  "“Time to leave” email": { fr: "Courriel « C'est l'heure de partir »", es: "Correo de \"hora de salir\"" },
  "When it's time to leave": { fr: "Quand c'est l'heure de partir", es: "Cuando sea hora de salir" },
  "{n} min before I need to leave": { fr: "{n} min avant mon départ", es: "{n} min antes de que tenga que salir" },
  "Show \"Where we groom\" on my homepage": { fr: "Afficher « Où nous toilettons » sur ma page d'accueil", es: "Mostrar \"Dónde atendemos\" en mi página de inicio" },
  "Your areas and days, plus a box where visitors check if you come to them and their travel fee. Your home base is never shown.": {
    fr: "Vos secteurs et vos jours, plus une case où les visiteurs vérifient si vous vous déplacez chez eux et leurs frais. Votre point de départ n'est jamais affiché.",
    es: "Tus zonas y días, más un cuadro donde los visitantes revisan si vas a su casa y su cargo por traslado. Tu punto de salida nunca se muestra.",
  },
  "Add where you drive from to work out distances and travel fees. Until then, clients still enter their address, and you agree any travel fee with them.": {
    fr: "Ajoutez votre point de départ pour calculer les distances et les frais. D'ici là, vos clients entrent quand même leur adresse, et vous vous entendez avec eux sur les frais.",
    es: "Agrega desde dónde sales para calcular distancias y cargos. Mientras tanto, tus clientes igual escriben su dirección y acuerdas el cargo con ellos.",
  },
  "Clients will see:": { fr: "Vos clients verront :", es: "Tus clientes verán:" },
  "Distances and drive times are estimates (no live traffic).": {
    fr: "Les distances et les temps de route sont des estimations (sans circulation en temps réel).",
    es: "Las distancias y los tiempos de manejo son estimados (sin tráfico en vivo).",
  },
  "Zone days (optional)": { fr: "Jours par secteur (facultatif)", es: "Días por zona (opcional)" },
  "Keep each day in one area: e.g. Burnaby on Tuesdays and Thursdays. Clients inside a zone can only book that zone's days; clients outside every zone can book any day you work.": {
    fr: "Gardez chaque journée dans un secteur : p. ex. Laval les mardis et jeudis. Les clients dans un secteur peuvent réserver seulement ses jours; ceux hors de tous les secteurs peuvent réserver n'importe quel jour où vous travaillez.",
    es: "Mantén cada día en una zona: p. ej. Zapopan los martes y jueves. Los clientes dentro de una zona solo pueden reservar sus días; los de fuera de todas las zonas pueden reservar cualquier día que trabajes.",
  },
  "You can add zones in your editor after creating your website.": {
    fr: "Vous pourrez ajouter des secteurs dans votre éditeur après avoir créé votre site.",
    es: "Puedes agregar zonas en tu editor después de crear tu sitio.",
  },
  "Show my service area on the booking page": { fr: "Afficher mon secteur sur la page de réservation", es: "Mostrar mi zona en la página de reservas" },
  "Clients see a small map of roughly where you work (your exact address is never shown) and your zone days, so they know straight away if you come to them.": {
    fr: "Vos clients voient une petite carte de l'endroit approximatif où vous travaillez (votre adresse exacte n'est jamais affichée) et vos jours par secteur, pour savoir tout de suite si vous vous déplacez chez eux.",
    es: "Tus clientes ven un mapa pequeño de la zona aproximada donde trabajas (tu dirección exacta nunca se muestra) y tus días por zona, para saber de inmediato si vas a su casa.",
  },
  "Optional line above the map, e.g. Based in Burnaby, serving Metro Vancouver": {
    fr: "Ligne facultative au-dessus de la carte, p. ex. Basé à Laval, au service du Grand Montréal",
    es: "Línea opcional arriba del mapa, p. ej. En Zapopan, atendemos toda Guadalajara",
  },

  // Photo of you + gallery
  "Photo of you": { fr: "Votre photo", es: "Tu foto" },
  "Shown at the top of your About page. Clients book more readily when they can see who they'll meet. A clear, smiling head-and-shoulders photo works best.": {
    fr: "Affichée en haut de votre page À propos. Les clients réservent plus facilement quand ils voient qui ils vont rencontrer. Une photo claire et souriante, de la tête aux épaules, fonctionne le mieux.",
    es: "Se muestra arriba en tu página Nosotros. Los clientes reservan con más confianza cuando ven a quién van a conocer. Una foto clara y sonriente, de los hombros para arriba, funciona mejor.",
  },
  "Optimizing…": { fr: "Optimisation…", es: "Optimizando…" },
  "Upload photo": { fr: "Téléverser une photo", es: "Subir foto" },
  "Optimized to {n} KB.": { fr: "Optimisée à {n} Ko.", es: "Optimizada a {n} KB." },
  "Upload failed. Please try again.": { fr: "Le téléversement a échoué. Veuillez réessayer.", es: "No se pudo subir. Inténtalo de nuevo." },
  "Caption, e.g. Sarah, owner & lead groomer": {
    fr: "Légende, p. ex. Sophie, propriétaire et toiletteuse principale",
    es: "Pie de foto, p. ej. Sofía, dueña y estilista principal",
  },
  "Images: JPEG, PNG, or WebP, up to 10 MB before compression.": {
    fr: "Images : JPEG, PNG ou WebP, jusqu'à 10 Mo avant compression.",
    es: "Imágenes: JPEG, PNG o WebP, hasta 10 MB antes de comprimir.",
  },
  "Videos: MP4 or WebM, up to 6 MB.": { fr: "Vidéos : MP4 ou WebM, jusqu'à 6 Mo.", es: "Videos: MP4 o WebM, hasta 6 MB." },
  "{n} of {max} gallery files used": { fr: "{n} fichiers sur {max} utilisés", es: "{n} de {max} archivos usados" },
  "Uploading and processing files...": { fr: "Téléversement et traitement des fichiers...", es: "Subiendo y procesando archivos..." },
  "You have reached the maximum number of gallery files.": {
    fr: "Vous avez atteint le nombre maximal de fichiers dans la galerie.",
    es: "Llegaste al número máximo de archivos en la galería.",
  },
  "Removing...": { fr: "Retrait...", es: "Quitando..." },

  // "You're live" (components/setup/SiteReady.tsx)
  "You're live": { fr: "Vous êtes en ligne", es: "Ya estás en línea" },
  "{name} is ready for bookings": { fr: "{name} est prêt à recevoir des réservations", es: "{name} ya puede recibir reservas" },
  "Your website is ready for bookings": { fr: "Votre site est prêt à recevoir des réservations", es: "Tu sitio ya puede recibir reservas" },
  "Clients can now see your services, pick an open time and request an appointment. You'll get an email for every request, and confirm it with one tap.": {
    fr: "Vos clients peuvent maintenant voir vos services, choisir une heure libre et demander un rendez-vous. Vous recevrez un courriel pour chaque demande, à confirmer d'un seul toucher.",
    es: "Tus clientes ya pueden ver tus servicios, elegir un horario libre y pedir una cita. Recibirás un correo por cada solicitud y la confirmas con un toque.",
  },
  "Your web address": { fr: "Votre adresse web", es: "Tu dirección web" },
  "Copied ✓": { fr: "Copié ✓", es: "Copiado ✓" },
  Copy: { fr: "Copier", es: "Copiar" },
  "Visit website": { fr: "Voir mon site", es: "Ver mi sitio" },
  "Edit website": { fr: "Modifier mon site", es: "Editar mi sitio" },
  "Check your inbox": { fr: "Consultez votre boîte de réception", es: "Revisa tu correo" },
  "We sent a welcome email to **{email}**. Keep it: its **Edit my website** button is your private way back into your editor. Booking requests come from **booking@simplebookme.com**, so add it to your contacts.": {
    fr: "Nous avons envoyé un courriel de bienvenue à **{email}**. Gardez-le : son bouton **Modifier mon site** est votre accès privé à votre éditeur. Les demandes de réservation viennent de **booking@simplebookme.com** : ajoutez-le à vos contacts.",
    es: "Enviamos un correo de bienvenida a **{email}**. Guárdalo: su botón **Editar mi sitio** es tu acceso privado a tu editor. Las solicitudes de reserva llegan de **booking@simplebookme.com**, así que agrégalo a tus contactos.",
  },
  "your email": { fr: "votre courriel", es: "tu correo" },
  "Your first {n} grooms are free": { fr: "Vos {n} premiers toilettages sont gratuits", es: "Tus primeros {n} servicios son gratis" },
  "Every feature is included: client profiles, mobile grooming with travel fees, your route map and more, for your first {n} bookings or {days} days, whichever comes first. No card needed. After that, plans start at {basic}/month (Pro {pro}). Choose one anytime from **Subscription** in your editor.": {
    fr: "Toutes les fonctions sont incluses : fiches clients, toilettage mobile avec frais de déplacement, carte de votre trajet et plus, pour vos {n} premières réservations ou {days} jours, selon ce qui arrive en premier. Aucune carte requise. Ensuite, les forfaits commencent à {basic}/mois (Pro {pro}). Choisissez-en un en tout temps dans **Subscription** dans votre éditeur.",
    es: "Incluye todas las funciones: fichas de clientes, servicio a domicilio con cargo por traslado, mapa de tu ruta y más, en tus primeras {n} reservas o {days} días, lo que pase primero. Sin tarjeta. Después, los planes empiezan en {basic}/mes (Pro {pro}). Elige uno cuando quieras en **Subscription** dentro de tu editor.",
  },
  "Want automatic text reminders? Activate Pro Plus": {
    fr: "Envie de rappels automatiques par texto? Activez Pro Plus",
    es: "¿Quieres recordatorios automáticos por SMS? Activa Pro Plus",
  },
  "Clients who tick \"Text me a reminder\" get a text the day before their groom, sent for you. For grooming businesses in Canada. Tap the button and we'll switch it on for you.": {
    fr: "Les clients qui cochent « Envoyez-moi un rappel par texto » reçoivent un texto la veille de leur toilettage, envoyé pour vous. Pour les entreprises de toilettage au Canada. Touchez le bouton et nous l'activerons pour vous.",
    es: "Los clientes que marcan \"Envíame un recordatorio por SMS\" reciben un SMS un día antes, enviado por ti. Para negocios de estética en Canadá. Toca el botón y lo activamos por ti.",
  },
  "Your next steps": { fr: "Vos prochaines étapes", es: "Tus siguientes pasos" },
  "Check your services and hours": { fr: "Vérifiez vos services et vos heures", es: "Revisa tus servicios y horario" },
  "Set a price and length for each service (a full groom might be 2 hours) and your weekly hours. Booked times block themselves.": {
    fr: "Entrez un prix et une durée pour chaque service (un toilettage complet peut prendre 2 heures) et vos heures de la semaine. Les heures réservées se bloquent toutes seules.",
    es: "Pon precio y duración a cada servicio (un servicio completo puede tardar 2 horas) y tu horario semanal. Los horarios reservados se bloquean solos.",
  },
  "Make it yours": { fr: "Personnalisez-le", es: "Hazlo tuyo" },
  "Add your logo, a photo of you on the About page, and before-and-after photos in the Gallery.": {
    fr: "Ajoutez votre logo, une photo de vous sur la page À propos, et des photos avant-après dans la galerie.",
    es: "Agrega tu logo, una foto tuya en la página Nosotros y fotos de antes y después en la galería.",
  },
  "Do a test booking": { fr: "Faites une réservation test", es: "Haz una reserva de prueba" },
  "Book with another email address, then confirm it from the email you receive, just like a real client.": {
    fr: "Réservez avec une autre adresse courriel, puis confirmez à partir du courriel reçu, comme pour un vrai client.",
    es: "Reserva con otro correo y confírmala desde el correo que recibas, como con un cliente real.",
  },
  "Share your link": { fr: "Partagez votre lien", es: "Comparte tu enlace" },
  "Put it in your Instagram bio, on your van, your Facebook page and your Google Business Profile.": {
    fr: "Mettez-le dans votre bio Instagram, sur votre camionnette, votre page Facebook et votre fiche Google Business.",
    es: "Ponlo en tu bio de Instagram, en tu camioneta, tu página de Facebook y tu perfil de Google Business.",
  },
  "Automatic emails": { fr: "Courriels automatiques", es: "Correos automáticos" },
  "Confirmations, reminders and review requests go out for you.": {
    fr: "Les confirmations, rappels et demandes d'avis partent pour vous.",
    es: "Las confirmaciones, recordatorios y solicitudes de reseña se envían por ti.",
  },
  "Works on any phone": { fr: "Fonctionne sur tous les téléphones", es: "Funciona en cualquier celular" },
  "Your website looks right on mobile, where most clients book.": {
    fr: "Votre site s'affiche bien sur cellulaire, là où la plupart des clients réservent.",
    es: "Tu sitio se ve bien en el celular, donde reserva la mayoría de los clientes.",
  },
  "Only you can edit": { fr: "Vous seul pouvez le modifier", es: "Solo tú puedes editarlo" },
  "Your editor is private. Share only your web address with clients.": {
    fr: "Votre éditeur est privé. Partagez seulement votre adresse web avec vos clients.",
    es: "Tu editor es privado. Comparte solo tu dirección web con tus clientes.",
  },
  "Questions? Write to": { fr: "Des questions? Écrivez à", es: "¿Preguntas? Escribe a" },
  ". We read every message.": { fr: ". Nous lisons tous les messages.", es: ". Leemos todos los mensajes." },
};
