import type { OwnerDict } from "../owner";

/* Welcome email for pet grooming sites (app/lib/email/onboardingEmail.ts) in French and Spanish. */
export const WELCOME_EMAIL_TEXT: OwnerDict = {
  "your business": { fr: "votre entreprise", es: "tu negocio" },
  "{business} can take bookings now. Your first {n} grooms are free, with every Pro feature.": {
    fr: "{business} peut maintenant recevoir des réservations. Vos {n} premiers toilettages sont gratuits, avec toutes les fonctions Pro.",
    es: "{business} ya puede recibir reservas. Tus primeros {n} servicios son gratis, con todas las funciones Pro.",
  },
  "{business} is ready for bookings": { fr: "{business} est prêt à recevoir des réservations", es: "{business} ya puede recibir reservas" },
  "Congratulations! Your grooming booking page for **{business}** is live. Pet owners can now see your services, pick a time and book you directly.": {
    fr: "Félicitations! La page de réservation de **{business}** est en ligne. Les propriétaires d'animaux peuvent maintenant voir vos services, choisir une heure et réserver directement.",
    es: "¡Felicidades! La página de reservas de **{business}** ya está en línea. Los dueños de mascotas ya pueden ver tus servicios, elegir un horario y reservar contigo directamente.",
  },
  "View my website": { fr: "Voir mon site", es: "Ver mi sitio" },
  "Edit my website": { fr: "Modifier mon site", es: "Editar mi sitio" },
  "The **Edit my website** button is your private key to your editor: anyone with it can change your website and see your bookings. **Don't share it or forward this email**, not even with your groomers (they get their own My day link). Share only your website with clients.": {
    fr: "Le bouton **Modifier mon site** est votre clé privée pour votre éditeur : toute personne qui l'a peut modifier votre site et voir vos réservations. **Ne le partagez pas et ne transférez pas ce courriel**, même pas à vos toiletteurs (ils ont leur propre lien My day). Partagez seulement votre site avec vos clients.",
    es: "El botón **Editar mi sitio** es tu llave privada a tu editor: cualquiera que lo tenga puede cambiar tu sitio y ver tus reservas. **No lo compartas ni reenvíes este correo**, ni siquiera a tus estilistas (ellos tienen su propio enlace My day). Comparte solo tu sitio con tus clientes.",
  },
  "Keep your edit link private": { fr: "Gardez votre lien de modification privé", es: "Mantén privado tu enlace de edición" },
  "Put your editor on your phone's home screen": {
    fr: "Mettez votre éditeur sur l'écran d'accueil de votre téléphone",
    es: "Pon tu editor en la pantalla de inicio de tu celular",
  },
  "Open your editor with one tap, like an app. Do this on your phone:": {
    fr: "Ouvrez votre éditeur d'un seul toucher, comme une application. Faites ceci sur votre téléphone :",
    es: "Abre tu editor con un toque, como una app. Haz esto en tu celular:",
  },
  "First, tap the **Edit my website** button above. Your editor opens.": {
    fr: "D'abord, touchez le bouton **Modifier mon site** ci-dessus. Votre éditeur s'ouvre.",
    es: "Primero, toca el botón **Editar mi sitio** de arriba. Se abre tu editor.",
  },
  "If it opened inside your email app, tap the **Safari** (compass) icon or **Open in Safari**.": {
    fr: "S'il s'est ouvert dans votre application de courriel, touchez l'icône **Safari** (la boussole) ou **Ouvrir dans Safari**.",
    es: "Si se abrió dentro de tu app de correo, toca el ícono de **Safari** (la brújula) o **Abrir en Safari**.",
  },
  "Tap the **Share** button (the square with an arrow, at the bottom or top of the screen).": {
    fr: "Touchez le bouton **Partager** (le carré avec une flèche, en bas ou en haut de l'écran).",
    es: "Toca el botón **Compartir** (el cuadro con una flecha, abajo o arriba de la pantalla).",
  },
  "Scroll down and tap **Add to Home Screen**, then **Add**.": {
    fr: "Faites défiler et touchez **Sur l'écran d'accueil**, puis **Ajouter**.",
    es: "Desliza hacia abajo y toca **Agregar a inicio**, luego **Agregar**.",
  },
  "If it opened inside your email app, tap **⋮** and **Open in Chrome**.": {
    fr: "S'il s'est ouvert dans votre application de courriel, touchez **⋮** puis **Ouvrir dans Chrome**.",
    es: "Si se abrió dentro de tu app de correo, toca **⋮** y **Abrir en Chrome**.",
  },
  "Tap the **⋮** menu at the top right.": { fr: "Touchez le menu **⋮** en haut à droite.", es: "Toca el menú **⋮** arriba a la derecha." },
  "Tap **Add to Home screen** (or **Install app**), then **Add**.": {
    fr: "Touchez **Ajouter à l'écran d'accueil** (ou **Installer l'application**), puis **Ajouter**.",
    es: "Toca **Agregar a la pantalla principal** (o **Instalar app**), luego **Agregar**.",
  },
  "When we add something new, tap ↻ Refresh in your editor to get the latest version. The home-screen icon is private too: it opens your editor without asking for a password, so keep your phone locked.": {
    fr: "Quand nous ajoutons quelque chose de nouveau, touchez ↻ Refresh dans votre éditeur pour avoir la dernière version. L'icône sur l'écran d'accueil est privée aussi : elle ouvre votre éditeur sans mot de passe, alors gardez votre téléphone verrouillé.",
    es: "Cuando agreguemos algo nuevo, toca ↻ Refresh en tu editor para tener la última versión. El ícono en la pantalla de inicio también es privado: abre tu editor sin contraseña, así que mantén tu celular bloqueado.",
  },
  "Your editor is in English for now. Your website and everything your clients see are in your clients' language.": {
    fr: "Votre éditeur est en anglais pour l'instant. Votre site et tout ce que voient vos clients sont dans la langue de vos clients.",
    es: "Por ahora tu editor está en inglés. Tu sitio y todo lo que ven tus clientes está en el idioma de tus clientes.",
  },
  "Your **first {n} bookings are free** with every Pro feature, for up to {days} days, no card needed. Choose a plan anytime to keep taking bookings after that: **Basic {basic}/month** or **Pro {pro}/month** (USD or CAD, plus tax). Cancel anytime.": {
    fr: "Vos **{n} premières réservations sont gratuites** avec toutes les fonctions Pro, pendant un maximum de {days} jours, sans carte. Choisissez un forfait en tout temps pour continuer à recevoir des réservations ensuite : **Basic {basic}/mois** ou **Pro {pro}/mois** (USD ou CAD, plus taxes). Annulez en tout temps.",
    es: "Tus **primeras {n} reservas son gratis** con todas las funciones Pro, por hasta {days} días, sin tarjeta. Elige un plan cuando quieras para seguir recibiendo reservas después: **Basic {basic}/mes** o **Pro {pro}/mes** (USD, más impuestos). Cancela cuando quieras.",
  },
  "Choose Pro · {price}/mo": { fr: "Choisir Pro · {price}/mois", es: "Elegir Pro · {price}/mes" },
  "Choose Basic · {price}/mo": { fr: "Choisir Basic · {price}/mois", es: "Elegir Basic · {price}/mes" },
  "See everything each plan includes: {url}": { fr: "Voyez tout ce que comprend chaque forfait : {url}", es: "Mira todo lo que incluye cada plan: {url}" },
  "**Pro Plus · {price}/month** adds automatic text reminders and two-way texts with your clients (businesses in Canada). Have groomers? Clients' text replies can go to the groomer they booked: **${seat}/month per groomer** (forwarded to their phone, they call or text back) or **${replySeat}/month per groomer** (they reply right from their phone). Tap an option and we'll switch it on for you, free during your free start.": {
    fr: "**Pro Plus · {price}/mois** ajoute les rappels automatiques par texto et les textos dans les deux sens avec vos clients (entreprises au Canada). Vous avez des toiletteurs? Les réponses par texto de vos clients peuvent aller au toiletteur réservé : **{seat} $/mois par toiletteur** (transférées sur son téléphone, il rappelle ou répond par texto) ou **{replySeat} $/mois par toiletteur** (il répond directement de son téléphone). Touchez une option et nous l'activerons pour vous, gratuitement pendant votre départ gratuit.",
    es: "**Pro Plus · {price}/mes** agrega recordatorios automáticos por SMS y mensajes de ida y vuelta con tus clientes (negocios en Canadá). ¿Tienes estilistas? Las respuestas por SMS de tus clientes pueden ir al estilista que reservaron: **${seat}/mes por estilista** (se reenvían a su celular y llama o escribe de vuelta) o **${replySeat}/mes por estilista** (responde directo desde su celular). Toca una opción y la activamos por ti, gratis durante tu inicio gratuito.",
  },
  "Want text reminders? Ask for Pro Plus": { fr: "Envie de rappels par texto? Demandez Pro Plus", es: "¿Quieres recordatorios por SMS? Pide Pro Plus" },
  "Ask for Pro Plus (just me)": { fr: "Demander Pro Plus (juste moi)", es: "Pedir Pro Plus (solo yo)" },
  "Pro Plus + groomers at ${price}": { fr: "Pro Plus + toiletteurs à {price} $", es: "Pro Plus + estilistas a ${price}" },
  "Mobile grooming is on for your site. Set where you drive from, your travel fee and your zone days in the editor under Pet grooming tools → Mobile services. Have a salon instead? Just untick \"I travel to clients\".": {
    fr: "Le toilettage mobile est activé pour votre site. Entrez votre point de départ, vos frais de déplacement et vos jours par secteur dans l'éditeur, sous Pet grooming tools → Mobile services. Vous avez plutôt un salon? Décochez simplement « I travel to clients ».",
    es: "El servicio a domicilio está activo en tu sitio. Pon desde dónde sales, tu cargo por traslado y tus días por zona en el editor, en Pet grooming tools → Mobile services. ¿Tienes local? Solo desmarca \"I travel to clients\".",
  },
  "No plan when your free bookings run out? Your website stays online, and online booking pauses until you choose one. Optional tools such as deposits and mobile grooming are off until you turn them on in the editor.": {
    fr: "Pas de forfait quand vos réservations gratuites sont épuisées? Votre site reste en ligne, et la réservation en ligne est en pause jusqu'à ce que vous en choisissiez un. Les outils facultatifs comme les dépôts et le toilettage mobile sont désactivés jusqu'à ce que vous les activiez dans l'éditeur.",
    es: "¿Sin plan cuando se acaben tus reservas gratis? Tu sitio sigue en línea y las reservas en línea se pausan hasta que elijas uno. Las herramientas opcionales como anticipos y servicio a domicilio están apagadas hasta que las actives en el editor.",
  },
  "Get your first groom booked": { fr: "Obtenez votre premier rendez-vous", es: "Consigue tu primera cita" },
  "**Check your services and times.** In the editor, set a price and how long each service takes (a full groom might be 2 hours), and your weekly hours.": {
    fr: "**Vérifiez vos services et vos heures.** Dans l'éditeur, entrez un prix et la durée de chaque service (un toilettage complet peut prendre 2 heures), et vos heures de la semaine.",
    es: "**Revisa tus servicios y horarios.** En el editor, pon precio y duración a cada servicio (un servicio completo puede tardar 2 horas) y tu horario semanal.",
  },
  "**Pick your extras.** Turn on deposits or mobile grooming if you use them, and adjust your rebook reminder interval.": {
    fr: "**Choisissez vos extras.** Activez les dépôts ou le toilettage mobile si vous les utilisez, et ajustez l'intervalle de vos rappels.",
    es: "**Elige tus extras.** Activa anticipos o servicio a domicilio si los usas, y ajusta cada cuánto se envían los recordatorios.",
  },
  "**Share your link everywhere.** ": { fr: "**Partagez votre lien partout.** ", es: "**Comparte tu enlace en todos lados.** " },
  "Add it to your Instagram bio, your van, your Facebook page and your Google Business Profile (": {
    fr: "Ajoutez-le à votre bio Instagram, à votre camionnette, à votre page Facebook et à votre fiche Google Business (",
    es: "Ponlo en tu bio de Instagram, tu camioneta, tu página de Facebook y tu perfil de Google Business (",
  },
  "free guide": { fr: "guide gratuit, en anglais", es: "guía gratis, en inglés" },
  "**Do a test booking** with a different email address, then confirm it from the email you receive.": {
    fr: "**Faites une réservation test** avec une autre adresse courriel, puis confirmez-la à partir du courriel reçu.",
    es: "**Haz una reserva de prueba** con otro correo y confírmala desde el correo que recibas.",
  },
  "Booking requests come from ": { fr: "Les demandes de réservation viennent de ", es: "Las solicitudes de reserva llegan de " },
  ". Add it to your contacts so they always reach your inbox. If one lands in Spam, mark it as Not spam.": {
    fr: ". Ajoutez cette adresse à vos contacts pour qu'elles arrivent toujours dans votre boîte de réception. Si l'une se retrouve dans les indésirables, marquez-la comme « Pas un pourriel ».",
    es: ". Agrégalo a tus contactos para que siempre lleguen a tu bandeja de entrada. Si alguna cae en Spam, márcala como \"No es spam\".",
  },
  "Make sure you see every booking": { fr: "Ne manquez aucune réservation", es: "No te pierdas ninguna reserva" },
  "Questions? Just reply to this email or write to ": { fr: "Des questions? Répondez simplement à ce courriel ou écrivez à ", es: "¿Preguntas? Solo responde este correo o escribe a " },
  "Welcome aboard,\nThe SimpleBookMe team": { fr: "Bienvenue parmi nous,\nL'équipe SimpleBookMe", es: "¡Bienvenido!\nEl equipo de SimpleBookMe" },
  "{business} is ready for bookings – your first {n} grooms are free": {
    fr: "{business} est prêt à recevoir des réservations – vos {n} premiers toilettages sont gratuits",
    es: "{business} ya puede recibir reservas: tus primeros {n} servicios son gratis",
  },
  "You're receiving this because you created a booking website on SimpleBookMe.": {
    fr: "Vous recevez ce courriel parce que vous avez créé un site de réservation sur SimpleBookMe.",
    es: "Recibes este correo porque creaste un sitio de reservas en SimpleBookMe.",
  },
};
