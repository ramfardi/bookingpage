import type { OwnerDict } from "../owner";

/*
 * Setup page (app/setup/SetupClient.tsx) in French (Quebec, "vous") and
 * Spanish (Latin America, "tú"). Keys are the English texts, exactly as in
 * the code; {name} parts are filled in by t().
 */
export const SETUP_TEXT: OwnerDict = {
  // Steps
  basic: { fr: "infos", es: "datos" },
  content: { fr: "contenu", es: "contenido" },
  services: { fr: "services", es: "servicios" },
  booking: { fr: "réservation", es: "reservas" },
  schedule: { fr: "horaire", es: "horario" },
  review: { fr: "vérification", es: "revisión" },

  // Score card
  Score: { fr: "Score", es: "Puntaje" },
  "AI site score": { fr: "Score IA du site", es: "Puntaje IA del sitio" },
  Website: { fr: "Site web", es: "Sitio web" },
  "This step": { fr: "Cette étape", es: "Este paso" },
  "Next improvement": { fr: "Prochaine amélioration", es: "Siguiente mejora" },
  complete: { fr: "complétés", es: "completos" },
  Next: { fr: "Ensuite", es: "Siguiente" },
  "Add business name, email, and website name.": {
    fr: "Ajoutez le nom de votre entreprise, votre courriel et le nom de votre site.",
    es: "Agrega el nombre de tu negocio, tu correo y el nombre de tu sitio.",
  },
  "Select at least one service and add pricing.": {
    fr: "Choisissez au moins un service et ajoutez vos prix.",
    es: "Elige al menos un servicio y agrega precios.",
  },
  "Use built-in booking or add a valid external booking link.": {
    fr: "Utilisez la réservation intégrée ou ajoutez un lien de réservation externe valide.",
    es: "Usa las reservas integradas o agrega un enlace de reservas externo válido.",
  },
  "Add city, province/state, country, and serving area.": {
    fr: "Ajoutez la ville, la province, le pays et votre secteur desservi.",
    es: "Agrega ciudad, estado, país y zona que atiendes.",
  },
  "Upload at least 3 gallery photos or videos.": {
    fr: "Téléversez au moins 3 photos ou vidéos dans la galerie.",
    es: "Sube al menos 3 fotos o videos a la galería.",
  },
  "Enable testimonials and add at least one real review.": {
    fr: "Activez les témoignages et ajoutez au moins un vrai avis.",
    es: "Activa los testimonios y agrega al menos una reseña real.",
  },
  "Select available time slots in your weekly schedule.": {
    fr: "Choisissez vos plages disponibles dans votre horaire de la semaine.",
    es: "Elige tus horarios disponibles en tu horario semanal.",
  },
  "Add a logo or at least one social media link.": {
    fr: "Ajoutez un logo ou au moins un lien vers vos réseaux sociaux.",
    es: "Agrega un logo o al menos un enlace a tus redes sociales.",
  },

  // Page
  "Set up your booking site": { fr: "Créez votre site de réservation", es: "Crea tu sitio de reservas" },
  "You have an unfinished setup": { fr: "Vous avez une création de site non terminée", es: "Tienes una configuración sin terminar" },
  for: { fr: "pour", es: "para" },
  from: { fr: "du", es: "del" },
  "Continue where I left off": { fr: "Continuer où j'étais", es: "Continuar donde lo dejé" },
  "Start over": { fr: "Recommencer", es: "Empezar de nuevo" },
  "This website was already created. Check your email for its links, or start a new one below.": {
    fr: "Ce site a déjà été créé. Consultez vos courriels pour trouver ses liens, ou créez-en un nouveau ci-dessous.",
    es: "Este sitio ya fue creado. Revisa tu correo para ver sus enlaces, o crea uno nuevo abajo.",
  },
  "Welcome back! Everything you entered is here. Carry on where you left off.": {
    fr: "Bon retour! Tout ce que vous aviez entré est ici. Continuez où vous étiez.",
    es: "¡Qué bueno verte de nuevo! Todo lo que escribiste está aquí. Sigue donde lo dejaste.",
  },
  "This link has expired. Please start again.": {
    fr: "Ce lien a expiré. Veuillez recommencer.",
    es: "Este enlace venció. Empieza de nuevo, por favor.",
  },
  "Couldn't load your saved setup. Please try the link again.": {
    fr: "Impossible de charger votre configuration enregistrée. Réessayez le lien.",
    es: "No pudimos cargar tu configuración guardada. Intenta abrir el enlace otra vez.",
  },
  "Couldn't save. Please try again.": { fr: "Impossible d'enregistrer. Veuillez réessayer.", es: "No se pudo guardar. Inténtalo de nuevo." },
  "Couldn't save. Please check your connection and try again.": {
    fr: "Impossible d'enregistrer. Vérifiez votre connexion et réessayez.",
    es: "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.",
  },
  "Saved! We emailed a link to {email}. Open it any time to finish where you left off. You can close this page.": {
    fr: "Enregistré! Nous avons envoyé un lien à {email}. Ouvrez-le quand vous voulez pour terminer où vous étiez. Vous pouvez fermer cette page.",
    es: "¡Guardado! Enviamos un enlace a {email}. Ábrelo cuando quieras para terminar donde lo dejaste. Ya puedes cerrar esta página.",
  },
  "Saved! Use the link we already emailed you to come back.": {
    fr: "Enregistré! Utilisez le lien que nous vous avons déjà envoyé par courriel pour revenir.",
    es: "¡Guardado! Usa el enlace que ya te enviamos por correo para volver.",
  },

  // Basic
  "Basic information": { fr: "Informations de base", es: "Información básica" },
  "This information is used to create your website and receive bookings.": {
    fr: "Ces informations servent à créer votre site et à recevoir vos réservations.",
    es: "Usamos esta información para crear tu sitio y recibir reservas.",
  },
  "Hair Salon": { fr: "Salon de coiffure", es: "Peluquería" },
  Cleaning: { fr: "Ménage", es: "Limpieza" },
  Beauty: { fr: "Beauté", es: "Belleza" },
  Fitness: { fr: "Entraînement", es: "Fitness" },
  "Home Services": { fr: "Services à domicile", es: "Servicios para el hogar" },
  "Automotive Services": { fr: "Services automobiles", es: "Servicios automotrices" },
  "Accounting Services": { fr: "Services comptables", es: "Servicios de contabilidad" },
  "Pet Grooming": { fr: "Toilettage d'animaux", es: "Estética canina y felina" },
  // Client language menu: "Français (French: France, Quebec and Belgium)"
  English: { fr: "anglais", es: "inglés" },
  Spanish: { fr: "espagnol", es: "español" },
  Portuguese: { fr: "portugais", es: "portugués" },
  German: { fr: "allemand", es: "alemán" },
  French: { fr: "français", es: "francés" },
  Arabic: { fr: "arabe", es: "árabe" },
  "Spain, Mexico and Latin America": { fr: "Espagne, Mexique et Amérique latine", es: "España, México y Latinoamérica" },
  "Brazil and Portugal": { fr: "Brésil et Portugal", es: "Brasil y Portugal" },
  "Germany, Austria and Switzerland": { fr: "Allemagne, Autriche et Suisse", es: "Alemania, Austria y Suiza" },
  "France, Quebec and Belgium": { fr: "France, Québec et Belgique", es: "Francia, Quebec y Bélgica" },
  "UAE, Saudi Arabia, Qatar, Oman and the Arab world": {
    fr: "Émirats, Arabie saoudite, Qatar, Oman et le monde arabe",
    es: "Emiratos, Arabia Saudita, Catar, Omán y el mundo árabe",
  },
  "Pet Services": { fr: "Toilettage et services pour animaux", es: "Estética y servicios para mascotas" },
  "Photography Services": { fr: "Photographie", es: "Fotografía" },
  "What language do your clients speak?": { fr: "Quelle langue parlent vos clients?", es: "¿Qué idioma hablan tus clientes?" },
  "Your website, booking page and the emails your clients get will be in this language. Your editor stays in English.": {
    fr: "Votre site, votre page de réservation et les courriels de vos clients seront dans cette langue. Votre éditeur, lui, suit la langue choisie en haut de la page.",
    es: "Tu sitio, tu página de reservas y los correos que reciben tus clientes estarán en este idioma. Tu editor sigue el idioma que elegiste arriba.",
  },
  "We've filled in your starter texts and services in this language; change anything you like.": {
    fr: "Nous avons rempli vos textes de départ et vos services dans cette langue; modifiez ce que vous voulez.",
    es: "Ya llenamos tus textos iniciales y servicios en este idioma; cambia lo que quieras.",
  },
  "Business name": { fr: "Nom de l'entreprise", es: "Nombre del negocio" },
  "this name will appear on your website and booking pages": {
    fr: "ce nom apparaîtra sur votre site et vos pages de réservation",
    es: "este nombre aparecerá en tu sitio y en tus páginas de reservas",
  },
  "Booking email": { fr: "Courriel pour les réservations", es: "Correo para reservas" },
  "customers booking requests will be sent to this email": {
    fr: "les demandes de réservation de vos clients seront envoyées à ce courriel",
    es: "las solicitudes de reserva de tus clientes llegarán a este correo",
  },
  "CC email (optional)": { fr: "Courriel en copie (facultatif)", es: "Correo en copia (opcional)" },
  "also gets your website links (welcome email and edit link), e.g. a partner or your assistant. Booking requests still go to the booking email.": {
    fr: "reçoit aussi les liens de votre site (courriel de bienvenue et lien de modification), p. ex. un associé ou votre adjoint. Les demandes de réservation vont quand même au courriel des réservations.",
    es: "también recibe los enlaces de tu sitio (correo de bienvenida y enlace de edición), por ejemplo tu socio o asistente. Las solicitudes de reserva siguen llegando al correo de reservas.",
  },
  "Check this email address.": { fr: "Vérifiez cette adresse courriel.", es: "Revisa este correo." },
  "Will be live at:": { fr: "Sera en ligne à :", es: "Estará en línea en:" },
  "Only letters (a-z), numbers (0-9), and hyphens (-) are allowed. No spaces or special characters.": {
    fr: "Seulement des lettres (a-z), des chiffres (0-9) et des traits d'union (-). Pas d'espaces ni de caractères spéciaux.",
    es: "Solo letras (a-z), números (0-9) y guiones (-). Sin espacios ni caracteres especiales.",
  },

  // Content
  "Hero & About": { fr: "Accueil et À propos", es: "Portada y Nosotros" },
  "This content appears on your homepage and About page.": {
    fr: "Ce contenu apparaît sur votre page d'accueil et votre page À propos.",
    es: "Este contenido aparece en tu página de inicio y en la página Nosotros.",
  },
  "Use default hero text": { fr: "Utiliser le texte d'accueil suggéré", es: "Usar el texto de portada sugerido" },
  "Animate the subheader (types itself out when someone visits)": {
    fr: "Animer le sous-titre (il s'écrit tout seul quand quelqu'un visite)",
    es: "Animar el subtítulo (se escribe solo cuando alguien visita)",
  },
  "Homepage photo": { fr: "Photo de la page d'accueil", es: "Foto de la página de inicio" },
  "Use the template photo or upload your own business photo. Landscape photos work best.": {
    fr: "Utilisez la photo du modèle ou téléversez une photo de votre entreprise. Les photos à l'horizontale fonctionnent le mieux.",
    es: "Usa la foto de la plantilla o sube una foto de tu negocio. Las fotos horizontales se ven mejor.",
  },
  "Upload your own photo": { fr: "Téléverser votre photo", es: "Subir tu propia foto" },
  "Recommended: landscape image at least 1200px wide. Large images are optimized automatically.": {
    fr: "Recommandé : image horizontale d'au moins 1200 px de large. Les grandes images sont optimisées automatiquement.",
    es: "Recomendado: imagen horizontal de al menos 1200 px de ancho. Las imágenes grandes se optimizan solas.",
  },
  "This image may look slightly blurry on large screens. For best results, use an image at least 1200px wide.": {
    fr: "Cette image pourrait paraître un peu floue sur les grands écrans. Pour un meilleur résultat, utilisez une image d'au moins 1200 px de large.",
    es: "Esta imagen podría verse algo borrosa en pantallas grandes. Para un mejor resultado, usa una imagen de al menos 1200 px de ancho.",
  },
  "Use template photo instead": { fr: "Utiliser plutôt la photo du modèle", es: "Usar la foto de la plantilla" },
  "Use default About content": { fr: "Utiliser le texte À propos suggéré", es: "Usar el texto de Nosotros sugerido" },
  "About title": { fr: "Titre de la page À propos", es: "Título de Nosotros" },
  "About description": { fr: "Description À propos", es: "Descripción de Nosotros" },
  "Bullet points": { fr: "Points forts", es: "Puntos destacados" },
  "Example: 10+ years experience": { fr: "Exemple : plus de 10 ans d'expérience", es: "Ejemplo: más de 10 años de experiencia" },
  Remove: { fr: "Retirer", es: "Quitar" },
  "+ Add bullet point": { fr: "+ Ajouter un point", es: "+ Agregar un punto" },
  Branding: { fr: "Image de marque", es: "Marca" },
  "Optional. Add a logo and service area to make the website feel personalized.": {
    fr: "Facultatif. Ajoutez un logo et votre secteur pour personnaliser votre site.",
    es: "Opcional. Agrega un logo y tu zona para que el sitio se sienta tuyo.",
  },
  "Business logo": { fr: "Logo de l'entreprise", es: "Logo del negocio" },
  "Serving city, e.g. North Vancouver": { fr: "Ville desservie, p. ex. Laval", es: "Ciudad que atiendes, p. ej. Guadalajara" },
  "This can appear above the homepage title, for example: Serving North Vancouver": {
    fr: "Peut apparaître au-dessus du titre de la page d'accueil, par exemple : Au service de Laval",
    es: "Puede aparecer arriba del título de inicio, por ejemplo: Atendemos en Guadalajara",
  },
  "Show logo above homepage title": { fr: "Afficher le logo au-dessus du titre de l'accueil", es: "Mostrar el logo arriba del título de inicio" },
  "Sample work gallery": { fr: "Galerie de vos réalisations", es: "Galería de trabajos" },
  "Upload photos or short clips showing your work, portfolio, completed projects, business space, or services.": {
    fr: "Téléversez des photos ou de courtes vidéos de votre travail, de vos toilettages, de votre salon ou de vos services.",
    es: "Sube fotos o videos cortos de tu trabajo, tus cortes, tu local o tus servicios.",
  },
  "File type, file size, and maximum gallery limits are applied automatically.": {
    fr: "Le type de fichier, la taille et le nombre maximal de fichiers sont vérifiés automatiquement.",
    es: "El tipo, el tamaño y el número máximo de archivos se revisan automáticamente.",
  },
  "Photo descriptions": { fr: "Descriptions des photos", es: "Descripciones de las fotos" },
  "(Pro, free for your first 100 grooms)": { fr: "(Pro, gratuit pour vos 100 premiers toilettages)", es: "(Pro, gratis en tus primeros 100 servicios)" },
  "Optional. Shown under the photo on your Gallery page and homepage.": {
    fr: "Facultatif. Affichée sous la photo dans votre galerie et sur l'accueil.",
    es: "Opcional. Se muestra debajo de la foto en tu galería y en tu página de inicio.",
  },
  "e.g. Bella's summer teddy-bear cut": { fr: "p. ex. La coupe ourson d'été de Bella", es: "p. ej. El corte osito de verano de Luna" },

  // Services
  "Services & Pricing": { fr: "Services et prix", es: "Servicios y precios" },
  "Select services you offer, enter prices and how long each takes. Booked appointments block that much time on your calendar.": {
    fr: "Choisissez vos services, entrez vos prix et la durée de chacun. Chaque rendez-vous bloque ce temps dans votre calendrier.",
    es: "Elige los servicios que ofreces, escribe precios y cuánto dura cada uno. Cada cita reservada bloquea ese tiempo en tu calendario.",
  },
  "Clients see each one as a card on your Services page and can book several together.": {
    fr: "Vos clients voient chacun sous forme de carte sur votre page Services et peuvent en réserver plusieurs à la fois.",
    es: "Tus clientes ven cada uno como una tarjeta en tu página de Servicios y pueden reservar varios juntos.",
  },
  "Package name": { fr: "Nom du forfait", es: "Nombre del paquete" },
  "Service name": { fr: "Nom du service", es: "Nombre del servicio" },
  Price: { fr: "Prix", es: "Precio" },
  "📦 Package: tick the services it includes": { fr: "📦 Forfait : cochez les services inclus", es: "📦 Paquete: marca los servicios que incluye" },
  "Tick some services above first.": { fr: "Cochez d'abord des services ci-dessus.", es: "Primero marca algunos servicios arriba." },
  "Booked separately: ${amount}. Set your package price above (lower shows clients the saving).": {
    fr: "Réservés séparément : {amount} $. Entrez le prix du forfait ci-dessus (un prix plus bas montre l'économie à vos clients).",
    es: "Por separado: ${amount}. Escribe el precio del paquete arriba (si es menor, tus clientes ven el ahorro).",
  },
  "Package description (optional)": { fr: "Description du forfait (facultatif)", es: "Descripción del paquete (opcional)" },
  "Service description (optional)": { fr: "Description du service (facultatif)", es: "Descripción del servicio (opcional)" },
  "Change photo": { fr: "Changer la photo", es: "Cambiar foto" },
  "Add a photo (optional)": { fr: "Ajouter une photo (facultatif)", es: "Agregar una foto (opcional)" },
  "Remove photo": { fr: "Retirer la photo", es: "Quitar foto" },
  "Pro, free for your first 100 grooms": { fr: "Pro, gratuit pour vos 100 premiers toilettages", es: "Pro, gratis en tus primeros 100 servicios" },
  "🏷 Sale": { fr: "🏷 Rabais", es: "🏷 Oferta" },
  "No sale": { fr: "Aucun rabais", es: "Sin oferta" },
  "{p}% off": { fr: "{p} % de rabais", es: "{p}% de descuento" },
  "Shows as": { fr: "Affiché :", es: "Se ve así:" },
  "Add a price to show the sale.": { fr: "Ajoutez un prix pour afficher le rabais.", es: "Agrega un precio para mostrar la oferta." },
  "+ Add service": { fr: "+ Ajouter un service", es: "+ Agregar servicio" },
  "📦 + Create a package": { fr: "📦 + Créer un forfait", es: "📦 + Crear un paquete" },
  "Show the price list on my homepage": { fr: "Afficher la liste de prix sur ma page d'accueil", es: "Mostrar la lista de precios en mi página de inicio" },
  "A package bundles services at your own price, e.g. bath + nails + de-shedding.": {
    fr: "Un forfait regroupe des services à votre prix, p. ex. bain + griffes + démêlage.",
    es: "Un paquete junta servicios a tu precio, p. ej. baño + uñas + deslanado.",
  },

  // Booking
  Booking: { fr: "Réservation", es: "Reservas" },
  "Choose how clients book appointments.": { fr: "Choisissez comment vos clients réservent.", es: "Elige cómo reservan tus clientes." },
  "Built-in booking (email-based)": { fr: "Réservation intégrée (par courriel)", es: "Reservas integradas (por correo)" },
  "External booking link (Vagaro, Fresha, Calendly, etc.)": {
    fr: "Lien de réservation externe (Vagaro, Fresha, Calendly, etc.)",
    es: "Enlace de reservas externo (Vagaro, Fresha, Calendly, etc.)",
  },
  "Instant Quote": { fr: "Soumission rapide", es: "Cotización rápida" },
  "Optional. Add an Instant Quote button below Book Now so customers can send a short message asking about price, availability, or service details.": {
    fr: "Facultatif. Ajoute un bouton Soumission rapide sous Réserver pour que vos clients puissent vous écrire au sujet du prix, des disponibilités ou d'un service.",
    es: "Opcional. Agrega un botón de Cotización rápida debajo de Reservar para que tus clientes te escriban sobre precios, horarios o servicios.",
  },
  "Enable Instant Quote button on my website": { fr: "Activer le bouton Soumission rapide sur mon site", es: "Activar el botón de Cotización rápida en mi sitio" },
  "Instant Quote will appear as a second button below Book Now. Customers can send a short quote request, and it will be emailed to you.": {
    fr: "Soumission rapide apparaîtra comme deuxième bouton sous Réserver. Vos clients envoient une courte demande, et vous la recevez par courriel.",
    es: "La Cotización rápida aparecerá como un segundo botón debajo de Reservar. Tus clientes envían una solicitud corta y te llega por correo.",
  },
  "Please choose at least one way clients can pay you.": {
    fr: "Choisissez au moins une façon dont vos clients peuvent vous payer.",
    es: "Elige al menos una forma en que tus clientes te pueden pagar.",
  },
  "Add your payment link (starting with https://), or untick \"My own payment link\".": {
    fr: "Ajoutez votre lien de paiement (commençant par https://), ou décochez « Mon propre lien de paiement ».",
    es: "Agrega tu enlace de pago (que empiece con https://), o desmarca \"Mi propio enlace de pago\".",
  },
  "Pet grooming tools": { fr: "Outils de toilettage", es: "Herramientas de estética canina" },

  // Schedule
  "Weekly schedule": { fr: "Horaire de la semaine", es: "Horario semanal" },
  "Business time zone": { fr: "Fuseau horaire de l'entreprise", es: "Zona horaria del negocio" },
  "Example: America/Vancouver": { fr: "Exemple : America/Toronto", es: "Ejemplo: America/Mexico_City" },
  "Prefilled from your device. Check that it matches your business location, especially if you are travelling or setting up for someone else.": {
    fr: "Rempli à partir de votre appareil. Vérifiez qu'il correspond à l'endroit de votre entreprise, surtout si vous êtes en voyage ou si vous créez le site pour quelqu'un d'autre.",
    es: "Se llenó con la de tu dispositivo. Revisa que coincida con la ubicación de tu negocio, sobre todo si estás de viaje o creas el sitio para otra persona.",
  },
  "Select the time blocks when you are available. Green means available.": {
    fr: "Choisissez les plages où vous êtes disponible. Vert veut dire disponible.",
    es: "Elige los horarios en que estás disponible. Verde significa disponible.",
  },
  "Show schedule page on my website": { fr: "Afficher la page d'horaire sur mon site", es: "Mostrar la página de horario en mi sitio" },
  "Start time": { fr: "Heure de début", es: "Hora de inicio" },
  "End time": { fr: "Heure de fin", es: "Hora de cierre" },
  Mon: { fr: "Lun", es: "Lun" },
  Tue: { fr: "Mar", es: "Mar" },
  Wed: { fr: "Mer", es: "Mié" },
  Thu: { fr: "Jeu", es: "Jue" },
  Fri: { fr: "Ven", es: "Vie" },
  Sat: { fr: "Sam", es: "Sáb" },
  Sun: { fr: "Dim", es: "Dom" },
  "Select all": { fr: "Tout choisir", es: "Elegir todo" },
  "Clear {day}": { fr: "Effacer {day}", es: "Borrar {day}" },
  "How many groomers work with you (not counting you)?": {
    fr: "Combien de toiletteurs travaillent avec vous (sans vous compter)?",
    es: "¿Cuántos estilistas trabajan contigo (sin contarte a ti)?",
  },
  "None, I work alone": { fr: "Aucun, je travaille seul(e)", es: "Ninguno, trabajo solo(a)" },
  "Clients can choose a groomer when they book, and each groomer gets their own calendar. They start with your hours and every service; change that later in the editor (Team tab). Up to {n} groomers are free during your free start.": {
    fr: "Vos clients peuvent choisir un toiletteur en réservant, et chaque toiletteur a son propre calendrier. Ils commencent avec vos heures et tous vos services; changez-le plus tard dans l'éditeur (onglet Team). Jusqu'à {n} toiletteurs sont gratuits pendant votre départ gratuit.",
    es: "Tus clientes pueden elegir estilista al reservar, y cada uno tiene su propio calendario. Empiezan con tu horario y todos tus servicios; cámbialo después en el editor (pestaña Team). Hasta {n} estilistas son gratis durante tu inicio gratuito.",
  },
  "Groomer {n} name": { fr: "Nom du toiletteur {n}", es: "Nombre del estilista {n}" },

  // Testimonials, contact, social
  Testimonials: { fr: "Témoignages", es: "Testimonios" },
  "Show testimonials on my homepage": { fr: "Afficher les témoignages sur ma page d'accueil", es: "Mostrar testimonios en mi página de inicio" },
  "Google review link": { fr: "Lien vers vos avis Google", es: "Enlace a tus reseñas de Google" },
  "Reviewer name": { fr: "Nom du client", es: "Nombre del cliente" },
  "Review text": { fr: "Texte de l'avis", es: "Texto de la reseña" },
  "Contact information": { fr: "Coordonnées", es: "Datos de contacto" },
  "Optional. City and Province help customers find your website on Google and improve local SEO.": {
    fr: "Facultatif. La ville et la province aident vos clients à trouver votre site sur Google.",
    es: "Opcional. La ciudad y el estado ayudan a que tus clientes encuentren tu sitio en Google.",
  },
  "🌐 **Shown publicly on your website**: the address, phone and email here are visible to anyone. Want a number only for clients' text replies? Use **Your cell for clients' text replies (private)** in Bookings, emails and texts. To keep your street address off the site, tick “Don't show my address”.": {
    fr: "🌐 **Affiché publiquement sur votre site** : l'adresse, le téléphone et le courriel ici sont visibles par tout le monde. Vous voulez un numéro seulement pour les réponses par texto de vos clients? Utilisez **Votre cellulaire pour les réponses par texto (privé)** dans Réservations, courriels et textos. Pour ne pas afficher votre adresse, cochez « Ne pas afficher mon adresse ».",
    es: "🌐 **Se muestra públicamente en tu sitio**: la dirección, el teléfono y el correo de aquí los puede ver cualquiera. ¿Quieres un número solo para las respuestas por SMS de tus clientes? Usa **Tu celular para las respuestas por SMS (privado)** en Reservas, correos y SMS. Para no mostrar tu dirección, marca \"No mostrar mi dirección\".",
  },
  "Business address": { fr: "Adresse de l'entreprise", es: "Dirección del negocio" },
  "Don't show my address or a map on my website": {
    fr: "Ne pas afficher mon adresse ni de carte sur mon site",
    es: "No mostrar mi dirección ni un mapa en mi sitio",
  },
  "Only your city / area is shown. Good if you work from home or travel to clients.": {
    fr: "Seuls votre ville ou votre secteur sont affichés. Idéal si vous travaillez de la maison ou vous déplacez chez vos clients.",
    es: "Solo se muestra tu ciudad o zona. Ideal si trabajas desde casa o vas a domicilio.",
  },
  City: { fr: "Ville", es: "Ciudad" },
  "Province / State": { fr: "Province / État", es: "Estado / Provincia" },
  Country: { fr: "Pays", es: "País" },
  "Contact email": { fr: "Courriel de contact", es: "Correo de contacto" },
  "Phone number": { fr: "Numéro de téléphone", es: "Teléfono" },
  "Social media links": { fr: "Réseaux sociaux", es: "Redes sociales" },
  "Optional. Add your social media links so visitors can follow or contact you.": {
    fr: "Facultatif. Ajoutez vos réseaux sociaux pour que les visiteurs puissent vous suivre ou vous joindre.",
    es: "Opcional. Agrega tus redes sociales para que los visitantes te sigan o te contacten.",
  },
  "Instagram URL": { fr: "Lien Instagram", es: "Enlace de Instagram" },
  "TikTok URL": { fr: "Lien TikTok", es: "Enlace de TikTok" },
  "X / Twitter URL": { fr: "Lien X / Twitter", es: "Enlace de X / Twitter" },
  "LinkedIn URL": { fr: "Lien LinkedIn", es: "Enlace de LinkedIn" },

  // Review + navigation
  Review: { fr: "Vérification", es: "Revisión" },
  "Business:": { fr: "Entreprise :", es: "Negocio:" },
  "Website:": { fr: "Site web :", es: "Sitio web:" },
  "Services:": { fr: "Services :", es: "Servicios:" },
  "Instant Quote:": { fr: "Soumission rapide :", es: "Cotización rápida:" },
  Enabled: { fr: "Activée", es: "Activada" },
  Disabled: { fr: "Désactivée", es: "Desactivada" },
  "← Back": { fr: "← Retour", es: "← Atrás" },
  "Next →": { fr: "Suivant →", es: "Siguiente →" },
  "Create website": { fr: "Créer mon site", es: "Crear mi sitio" },
  "Saving…": { fr: "Enregistrement…", es: "Guardando…" },
  "💾 Save and finish later": { fr: "💾 Enregistrer et terminer plus tard", es: "💾 Guardar y terminar después" },
  "We'll email you a link to pick up right here.": {
    fr: "Nous vous enverrons un lien par courriel pour reprendre ici.",
    es: "Te enviaremos un enlace por correo para seguir justo aquí.",
  },

  // Alerts
  "Upload failed": { fr: "Le téléversement a échoué", es: "No se pudo subir" },
  "Logo upload failed": { fr: "Le téléversement du logo a échoué", es: "No se pudo subir el logo" },
  "Please select an image file.": { fr: "Choisissez un fichier image.", es: "Elige un archivo de imagen." },
  "Hero image upload failed.": { fr: "Le téléversement de la photo a échoué.", es: "No se pudo subir la foto." },
  "Unable to upload this image.": { fr: "Impossible de téléverser cette image.", es: "No se pudo subir esta imagen." },
  "Photo upload failed.": { fr: "Le téléversement de la photo a échoué.", es: "No se pudo subir la foto." },
  "Unable to upload this photo.": { fr: "Impossible de téléverser cette photo.", es: "No se pudo subir esta foto." },
  "Please choose a valid business time zone, such as America/Vancouver.": {
    fr: "Choisissez un fuseau horaire valide, comme America/Toronto.",
    es: "Elige una zona horaria válida, como America/Mexico_City.",
  },
  "Subdomain must be between 3 and 25 characters.": {
    fr: "Le nom du site doit avoir entre 3 et 25 caractères.",
    es: "El nombre del sitio debe tener entre 3 y 25 caracteres.",
  },
  "Please enter a valid email address.": { fr: "Entrez une adresse courriel valide.", es: "Escribe un correo válido." },
  "This subdomain is already taken. Please choose another one.": {
    fr: "Ce nom de site est déjà pris. Choisissez-en un autre.",
    es: "Ese nombre de sitio ya está ocupado. Elige otro.",
  },
  "Failed to create website. Please try again.": {
    fr: "Impossible de créer le site. Veuillez réessayer.",
    es: "No se pudo crear el sitio. Inténtalo de nuevo.",
  },
};
