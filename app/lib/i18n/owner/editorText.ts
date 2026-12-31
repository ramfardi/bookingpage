import type { OwnerDict } from "../owner";

/* The website editor (app/site/[siteId]/page.tsx) in French (Quebec, "vous") and Spanish ("tú"). */
export const EDITOR_TEXT: OwnerDict = {
  // Toolbar, header, save
  "Loading editor…": { fr: "Chargement de l'éditeur…", es: "Cargando el editor…" },
  "← Sections": { fr: "← Sections", es: "← Secciones" },
  Preview: { fr: "Aperçu", es: "Vista previa" },
  Save: { fr: "Enregistrer", es: "Guardar" },
  "Saved ✓": { fr: "Enregistré ✓", es: "Guardado ✓" },
  "Unsaved changes": { fr: "Modifications non enregistrées", es: "Cambios sin guardar" },
  "Edit your website": { fr: "Modifier votre site", es: "Edita tu sitio" },
  "✏️ Edit your website": { fr: "✏️ Modifier votre site", es: "✏️ Edita tu sitio" },
  "Book an appointment for a client": { fr: "Réserver un rendez-vous pour un client", es: "Agendar una cita para un cliente" },
  "Pro feature": { fr: "Fonction Pro", es: "Función Pro" },
  "📅 Book client": { fr: "📅 Réserver", es: "📅 Agendar cita" },
  Clients: { fr: "Clients", es: "Clientes" },
  Upcoming: { fr: "À venir", es: "Próximas" },
  "What you earned per week, month or year": { fr: "Vos revenus par semaine, mois ou année", es: "Lo que ganaste por semana, mes o año" },
  "💰 Earnings": { fr: "💰 Revenus", es: "💰 Ganancias" },
  Route: { fr: "Trajet", es: "Ruta" },
  "Find a shorter driving order and propose new times to clients": {
    fr: "Trouver un ordre de trajet plus court et proposer de nouvelles heures aux clients",
    es: "Encontrar un orden de manejo más corto y proponer nuevos horarios a los clientes",
  },
  "✨ Optimize route": { fr: "✨ Optimiser le trajet", es: "✨ Optimizar ruta" },
  "Client replies to your reminder texts, and your answers": {
    fr: "Les réponses des clients à vos textos de rappel, et les vôtres",
    es: "Las respuestas de los clientes a tus SMS de recordatorio, y las tuyas",
  },
  "💬 Texts": { fr: "💬 Textos", es: "💬 SMS" },
  "Make Instagram posts from your services, prices and open times": {
    fr: "Créer des publications Instagram avec vos services, vos prix et vos disponibilités",
    es: "Crear publicaciones de Instagram con tus servicios, precios y horarios libres",
  },
  "📣 Marketing": { fr: "📣 Marketing", es: "📣 Marketing" },
  "Save changes": { fr: "Enregistrer", es: "Guardar cambios" },
  "👁 Preview": { fr: "👁 Aperçu", es: "👁 Vista previa" },
  "🧾 Subscription": { fr: "🧾 Abonnement", es: "🧾 Suscripción" },
  "You have unsaved changes. Refresh anyway? They'll be lost.": {
    fr: "Vous avez des modifications non enregistrées. Actualiser quand même? Elles seront perdues.",
    es: "Tienes cambios sin guardar. ¿Actualizar de todos modos? Se perderán.",
  },
  "Load the latest version of your editor": { fr: "Charger la dernière version de votre éditeur", es: "Cargar la última versión de tu editor" },
  "↻ Refresh": { fr: "↻ Actualiser", es: "↻ Actualizar" },
  'Search settings, e.g. "logo", "location", "deposit"': {
    fr: "Chercher un réglage, p. ex. « logo », « adresse », « dépôt »",
    es: "Buscar un ajuste, p. ej. \"logo\", \"dirección\", \"anticipo\"",
  },
  'Search, e.g. "logo", "deposit"': { fr: "Chercher, p. ex. « logo », « dépôt »", es: "Buscar, p. ej. \"logo\", \"anticipo\"" },
  "Search settings": { fr: "Chercher un réglage", es: "Buscar ajustes" },
  "Clear search": { fr: "Effacer la recherche", es: "Borrar búsqueda" },
  "Settings sections": { fr: "Sections des réglages", es: "Secciones de ajustes" },
  "No settings match “{q}”. Try another word.": { fr: "Aucun réglage ne correspond à « {q} ». Essayez un autre mot.", es: "Ningún ajuste coincide con \"{q}\". Prueba otra palabra." },
  "Showing 1 matching section. Highlighted tabs have results.": {
    fr: "1 section correspond. Les onglets en surbrillance ont des résultats.",
    es: "1 sección coincide. Las pestañas resaltadas tienen resultados.",
  },
  "Showing {n} matching sections. Highlighted tabs have results.": {
    fr: "{n} sections correspondent. Les onglets en surbrillance ont des résultats.",
    es: "{n} secciones coinciden. Las pestañas resaltadas tienen resultados.",
  },
  "1 matching section below.": { fr: "1 section correspond ci-dessous.", es: "1 sección coincide abajo." },
  "{n} matching sections below.": { fr: "{n} sections correspondent ci-dessous.", es: "{n} secciones coinciden abajo." },
  "● You have unsaved changes": { fr: "● Modifications non enregistrées", es: "● Tienes cambios sin guardar" },
  "✓ All changes saved": { fr: "✓ Tout est enregistré", es: "✓ Todo está guardado" },
  "Confirm it's you": { fr: "Confirmez que c'est vous", es: "Confirma que eres tú" },
  "This keeps your bookings, client texts and payments safe if someone else gets your edit link.": {
    fr: "Ça protège vos réservations, vos textos clients et vos paiements si quelqu'un d'autre obtient votre lien de modification.",
    es: "Así proteges tus reservas, los SMS de tus clientes y tus pagos si alguien más consigue tu enlace de edición.",
  },
  "This change needs a quick check that it's you.": {
    fr: "Ce changement demande une vérification rapide que c'est bien vous.",
    es: "Este cambio necesita una verificación rápida de que eres tú.",
  },
  Cancel: { fr: "Annuler", es: "Cancelar" },
  Dismiss: { fr: "Fermer", es: "Cerrar" },
  "✎ Back to editor": { fr: "✎ Retour à l'éditeur", es: "✎ Volver al editor" },

  // Messages (toasts, alerts)
  "Please add your business name (Branding) before saving.": {
    fr: "Ajoutez le nom de votre entreprise (Image de marque) avant d'enregistrer.",
    es: "Agrega el nombre de tu negocio (Marca) antes de guardar.",
  },
  "A website can have a maximum of {n} gallery files.": {
    fr: "Un site peut avoir au maximum {n} fichiers dans la galerie.",
    es: "Un sitio puede tener como máximo {n} archivos en la galería.",
  },
  "Upload failed. Please try again.": { fr: "Le téléversement a échoué. Veuillez réessayer.", es: "No se pudo subir. Inténtalo de nuevo." },
  "Photo upload failed. Please try again.": { fr: "Le téléversement de la photo a échoué. Veuillez réessayer.", es: "No se pudo subir la foto. Inténtalo de nuevo." },
  "Logo upload failed. Please try again.": { fr: "Le téléversement du logo a échoué. Veuillez réessayer.", es: "No se pudo subir el logo. Inténtalo de nuevo." },
  "Hero image upload failed. Please try again.": { fr: "Le téléversement de la photo a échoué. Veuillez réessayer.", es: "No se pudo subir la foto. Inténtalo de nuevo." },
  "This photo may look slightly blurry on large screens. For best results, use an image at least 1200px wide.": {
    fr: "Cette photo pourrait paraître un peu floue sur les grands écrans. Pour un meilleur résultat, utilisez une image d'au moins 1200 px de large.",
    es: "Esta foto podría verse algo borrosa en pantallas grandes. Para un mejor resultado, usa una imagen de al menos 1200 px de ancho.",
  },
  "Please enter a valid business time zone, such as America/Vancouver.": {
    fr: "Entrez un fuseau horaire valide, comme America/Toronto.",
    es: "Escribe una zona horaria válida, como America/Mexico_City.",
  },
  "Your edit link is out of date. Request a new one to keep editing.": {
    fr: "Votre lien de modification n'est plus valide. Demandez-en un nouveau pour continuer.",
    es: "Tu enlace de edición ya no es válido. Pide uno nuevo para seguir editando.",
  },
  "Couldn't save your changes. Please try again.": { fr: "Impossible d'enregistrer vos modifications. Veuillez réessayer.", es: "No se pudieron guardar tus cambios. Inténtalo de nuevo." },
  "Changes saved. Your website is updated.": { fr: "Modifications enregistrées. Votre site est à jour.", es: "Cambios guardados. Tu sitio está actualizado." },
  "Could not detect your time zone. Please enter it manually.": {
    fr: "Impossible de détecter votre fuseau horaire. Entrez-le à la main.",
    es: "No pudimos detectar tu zona horaria. Escríbela a mano.",
  },

  // Section tabs (EDITOR_TABS)
  "Services & prices": { fr: "Services et prix", es: "Servicios y precios" },
  "Booking & payments": { fr: "Réservations et paiements", es: "Reservas y pagos" },
  Team: { fr: "Équipe", es: "Equipo" },
  "Service rules": { fr: "Règles de service", es: "Reglas de servicio" },
  "Mobile & area": { fr: "Mobile et secteur", es: "Domicilio y zona" },
  Shop: { fr: "Boutique", es: "Tienda" },
  About: { fr: "À propos", es: "Nosotros" },
  Gallery: { fr: "Galerie", es: "Galería" },
  Reviews: { fr: "Avis", es: "Reseñas" },
  Contact: { fr: "Coordonnées", es: "Contacto" },
  Schedule: { fr: "Horaire", es: "Horario" },
  "Account & data": { fr: "Compte et données", es: "Cuenta y datos" },

  // Branding
  "Upload your business logo and add a service area such as “Serving North Vancouver”.": {
    fr: "Téléversez le logo de votre entreprise et ajoutez un secteur, comme « Au service de Laval ».",
    es: "Sube el logo de tu negocio y agrega una zona, como \"Atendemos en Guadalajara\".",
  },
  "e.g. Seawall Suds Mobile Grooming": { fr: "p. ex. Toilettage mobile Bella", es: "p. ej. Huellitas Estética Canina" },
  "Shown on your website, booking page, emails, texts and in Google. Your web address ({address}) stays the same.": {
    fr: "Affiché sur votre site, votre page de réservation, vos courriels, vos textos et dans Google. Votre adresse web ({address}) reste la même.",
    es: "Se muestra en tu sitio, tu página de reservas, tus correos, tus SMS y en Google. Tu dirección web ({address}) sigue igual.",
  },
  "Add your business name.": { fr: "Ajoutez le nom de votre entreprise.", es: "Agrega el nombre de tu negocio." },
  "Language your clients see": { fr: "Langue que voient vos clients", es: "Idioma que ven tus clientes" },
  "Buttons, labels, the booking page and the emails your clients get use this language. What you type (services, About text, FAQ) is shown as you wrote it, so write it in this language too.": {
    fr: "Les boutons, les libellés, la page de réservation et les courriels de vos clients utilisent cette langue. Ce que vous écrivez (services, À propos, questions) s'affiche tel quel : écrivez-le aussi dans cette langue.",
    es: "Los botones, etiquetas, la página de reservas y los correos de tus clientes usan este idioma. Lo que escribes (servicios, Nosotros, preguntas) se muestra tal cual, así que escríbelo también en este idioma.",
  },
  "Language of your editor": { fr: "Langue de votre éditeur", es: "Idioma de tu editor" },
  "For you only: this editor and the emails we send you. Your clients see the language above. Click Save changes to keep it.": {
    fr: "Pour vous seulement : cet éditeur et les courriels que nous vous envoyons. Vos clients voient la langue ci-dessus. Cliquez sur Enregistrer pour la garder.",
    es: "Solo para ti: este editor y los correos que te enviamos. Tus clientes ven el idioma de arriba. Haz clic en Guardar cambios para conservarlo.",
  },
  "Business logo preview": { fr: "Aperçu du logo", es: "Vista previa del logo" },
  "Remove logo": { fr: "Retirer le logo", es: "Quitar logo" },
  "Serving city / area": { fr: "Ville ou secteur desservi", es: "Ciudad o zona que atiendes" },
  "North Vancouver": { fr: "Laval", es: "Guadalajara" },
  "Example: Serving North Vancouver": { fr: "Exemple : Au service de Laval", es: "Ejemplo: Atendemos en Guadalajara" },

  // Hero
  Hero: { fr: "Accueil", es: "Portada" },
  "Customize the homepage photo and headline.": { fr: "Personnalisez la photo et le titre de la page d'accueil.", es: "Personaliza la foto y el título de tu página de inicio." },
  "Homepage hero preview": { fr: "Aperçu de la photo d'accueil", es: "Vista previa de la portada" },
  "Recommended: landscape photo at least 1200px wide. Large images are optimized automatically.": {
    fr: "Recommandé : photo horizontale d'au moins 1200 px de large. Les grandes images sont optimisées automatiquement.",
    es: "Recomendado: foto horizontal de al menos 1200 px de ancho. Las imágenes grandes se optimizan solas.",
  },
  "Main headline": { fr: "Titre principal", es: "Título principal" },
  "Second headline": { fr: "Deuxième titre", es: "Segundo título" },
  "Subheader line 1": { fr: "Sous-titre, ligne 1", es: "Subtítulo, línea 1" },
  "Subheader line 2": { fr: "Sous-titre, ligne 2", es: "Subtítulo, línea 2" },

  // Services
  "Choose…": { fr: "Choisir…", es: "Elegir…" },
  "Changes the currency of all your prices below (the amounts stay the same).": {
    fr: "Change la devise de tous vos prix ci-dessous (les montants restent les mêmes).",
    es: "Cambia la moneda de todos tus precios de abajo (los montos no cambian).",
  },
  "Add some services first.": { fr: "Ajoutez d'abord des services.", es: "Primero agrega algunos servicios." },
  "Booked separately: {amount}. Set your package price below.": {
    fr: "Réservés séparément : {amount}. Entrez le prix du forfait ci-dessous.",
    es: "Por separado: {amount}. Escribe el precio del paquete abajo.",
  },
  "Service description": { fr: "Description du service", es: "Descripción del servicio" },
  "Use your own photo with Pro.": { fr: "Utilisez votre propre photo avec Pro.", es: "Usa tu propia foto con Pro." },
  "📷 Service photos are part of Pro.": { fr: "📷 Les photos de services font partie de Pro.", es: "📷 Las fotos de servicios son parte de Pro." },
  "Price (e.g. $50)": { fr: "Prix (p. ex. 50 $)", es: "Precio (p. ej. $500)" },
  Duration: { fr: "Durée", es: "Duración" },
  "How long this service takes (blocks that time when booked)": {
    fr: "Durée de ce service (bloque ce temps quand il est réservé)",
    es: "Cuánto dura este servicio (bloquea ese tiempo al reservarse)",
  },
  "Remove this service?": { fr: "Retirer ce service?", es: "¿Quitar este servicio?" },
  "Sale paused: sale prices are part of Pro.": { fr: "Rabais en pause : les rabais font partie de Pro.", es: "Oferta en pausa: las ofertas son parte de Pro." },
  "Sale prices are part of Pro.": { fr: "Les rabais font partie de Pro.", es: "Las ofertas son parte de Pro." },
  "New package": { fr: "Nouveau forfait", es: "Nuevo paquete" },
  "Clients see these on your Services page, add any number of them and book them together. A package bundles services at your own price.": {
    fr: "Vos clients les voient sur votre page Services, en ajoutent autant qu'ils veulent et les réservent ensemble. Un forfait regroupe des services à votre prix.",
    es: "Tus clientes los ven en tu página de Servicios, agregan los que quieran y los reservan juntos. Un paquete junta servicios a tu precio.",
  },
  "Optional. Show an Instant Quote button below Book appointment so customers can send a short message asking about price, availability, or service details.": {
    fr: "Facultatif. Affiche un bouton Soumission rapide sous Réserver pour que vos clients puissent vous écrire au sujet du prix, des disponibilités ou d'un service.",
    es: "Opcional. Muestra un botón de Cotización rápida debajo de Reservar para que tus clientes te escriban sobre precios, horarios o servicios.",
  },
  "Enable Instant Quote button": { fr: "Activer le bouton Soumission rapide", es: "Activar el botón de Cotización rápida" },
  "Instant Quote is enabled. It will appear below the Book appointment button on your homepage.": {
    fr: "La soumission rapide est activée. Elle apparaîtra sous le bouton Réserver sur votre page d'accueil.",
    es: "La Cotización rápida está activada. Aparecerá debajo del botón Reservar en tu página de inicio.",
  },

  // Booking + mobile
  "Mobile service & area": { fr: "Service mobile et secteur", es: "Servicio a domicilio y zona" },
  "✨ Optimize my route": { fr: "✨ Optimiser mon trajet", es: "✨ Optimizar mi ruta" },
  "Pro 🔒": { fr: "Pro 🔒", es: "Pro 🔒" },
  "Clients booked all over town, so you drive back and forth? Pick a day at least 3 days ahead and we'll find a shorter driving order, with new times that fit it.": {
    fr: "Des clients partout en ville, et vous faites des allers-retours? Choisissez une journée au moins 3 jours à l'avance et nous trouverons un ordre de trajet plus court, avec de nouvelles heures qui y correspondent.",
    es: "¿Clientes por toda la ciudad y manejas de ida y vuelta? Elige un día con al menos 3 días de anticipación y encontramos un orden de manejo más corto, con nuevos horarios que encajen.",
  },
  "We show how much driving you'd save: **green** is worth it, **amber** is a small saving, **grey** isn't worth asking clients.": {
    fr: "Nous montrons combien de route vous épargneriez : **vert**, ça vaut la peine; **orange**, petite économie; **gris**, pas la peine de déranger vos clients.",
    es: "Te mostramos cuánto manejo ahorrarías: **verde** vale la pena, **ámbar** es un ahorro pequeño, **gris** no vale la pena molestar a tus clientes.",
  },
  "You review every change and untick anyone whose time should stay. Nothing is sent until you press Send.": {
    fr: "Vous vérifiez chaque changement et décochez les clients dont l'heure doit rester. Rien n'est envoyé avant que vous touchiez Envoyer.",
    es: "Revisas cada cambio y desmarcas a quien deba conservar su horario. No se envía nada hasta que tocas Enviar.",
  },
  "Each client gets one email: \"Yes, move it\" or \"Keep my time\". Nobody is asked to move more than 2 hours.": {
    fr: "Chaque client reçoit un seul courriel : « Oui, déplacez-le » ou « Je garde mon heure ». Personne n'est déplacé de plus de 2 heures.",
    es: "Cada cliente recibe un solo correo: \"Sí, muévela\" o \"Mantener mi horario\". A nadie se le pide moverse más de 2 horas.",
  },
  "Accepted times update Upcoming, Route, reminders, texts and your calendar automatically. Travel fees stay as booked, so invoices stay right.": {
    fr: "Les heures acceptées mettent à jour À venir, Trajet, les rappels, les textos et votre calendrier automatiquement. Les frais de déplacement restent ceux réservés : les factures restent justes.",
    es: "Los horarios aceptados actualizan Próximas, Ruta, recordatorios, SMS y tu calendario automáticamente. Los cargos por traslado quedan como se reservaron, así los cobros salen bien.",
  },
  "Upgrade to Pro to optimize routes": { fr: "Passez à Pro pour optimiser vos trajets", es: "Cambia a Pro para optimizar rutas" },

  // About, FAQ, amenities
  "Show About us on my homepage, under the Book Now button": {
    fr: "Afficher À propos sur ma page d'accueil, sous le bouton Réserver",
    es: "Mostrar Nosotros en mi página de inicio, debajo del botón Reservar",
  },
  "Questions & answers": { fr: "Questions et réponses", es: "Preguntas y respuestas" },
  "Optional. Add up to {n} questions clients often ask. They show at the end of your homepage; clients tap the + to read the answer. A question shows only when it has an answer.": {
    fr: "Facultatif. Ajoutez jusqu'à {n} questions que vos clients posent souvent. Elles apparaissent à la fin de votre page d'accueil; les clients touchent le + pour lire la réponse. Une question s'affiche seulement si elle a une réponse.",
    es: "Opcional. Agrega hasta {n} preguntas que tus clientes hacen seguido. Aparecen al final de tu página de inicio; tus clientes tocan el + para leer la respuesta. Una pregunta solo se muestra si tiene respuesta.",
  },
  Question: { fr: "Question", es: "Pregunta" },
  "Your answer": { fr: "Votre réponse", es: "Tu respuesta" },
  "+ Add a question": { fr: "+ Ajouter une question", es: "+ Agregar una pregunta" },
  Amenities: { fr: "Commodités", es: "Comodidades" },
  "Optional. Tick what applies to you; it shows on your homepage under your prices.": {
    fr: "Facultatif. Cochez ce qui s'applique à vous; ça s'affiche sur votre page d'accueil sous vos prix.",
    es: "Opcional. Marca lo que aplica para ti; se muestra en tu página de inicio debajo de tus precios.",
  },
  "Pet care": { fr: "Soins", es: "Cuidado" },
  Business: { fr: "Entreprise", es: "Negocio" },
  Payments: { fr: "Paiements", es: "Pagos" },
  "Cage-free": { fr: "Sans cage", es: "Sin jaulas" },
  "One-on-one grooming": { fr: "Toilettage individuel", es: "Atención uno a uno" },
  "Fear Free certified": { fr: "Certifié Fear Free", es: "Certificación Fear Free" },
  "Certified groomer": { fr: "Toiletteur certifié", es: "Estilista certificado" },
  "Cats welcome": { fr: "Chats bienvenus", es: "Gatos bienvenidos" },
  "Senior & special-needs pets": { fr: "Animaux âgés ou à besoins particuliers", es: "Mascotas mayores o con necesidades especiales" },
  "Natural, gentle products": { fr: "Produits naturels et doux", es: "Productos naturales y suaves" },
  "Hand drying, no cage dryers": { fr: "Séchage à la main, sans séchoir en cage", es: "Secado a mano, sin secadoras de jaula" },
  "Locally owned": { fr: "Entreprise locale", es: "Negocio local" },
  "Comes to your door": { fr: "Se déplace chez vous", es: "Va a tu puerta" },
  "Parking lot": { fr: "Stationnement", es: "Estacionamiento" },
  "Wheelchair accessible": { fr: "Accessible en fauteuil roulant", es: "Accesible en silla de ruedas" },
  "Pet supplies for sale": { fr: "Produits pour animaux en vente", es: "Venta de productos para mascotas" },
  Insured: { fr: "Assuré", es: "Asegurado" },
  "Weekend appointments": { fr: "Rendez-vous la fin de semaine", es: "Citas en fin de semana" },
  "Evening appointments": { fr: "Rendez-vous en soirée", es: "Citas por la tarde-noche" },
  "Accepts credit cards": { fr: "Cartes de crédit acceptées", es: "Acepta tarjetas de crédito" },
  "Accepts debit": { fr: "Débit accepté", es: "Acepta débito" },
  "Accepts Apple Pay": { fr: "Apple Pay accepté", es: "Acepta Apple Pay" },
  "Accepts Google Pay / Android Pay": { fr: "Google Pay / Android Pay acceptés", es: "Acepta Google Pay / Android Pay" },
  "Accepts e-Transfer": { fr: "Virement Interac accepté", es: "Acepta transferencias" },
  "Accepts cash": { fr: "Comptant accepté", es: "Acepta efectivo" },

  // Gallery, before/after
  "Add a description under each photo with Pro.": { fr: "Ajoutez une description sous chaque photo avec Pro.", es: "Agrega una descripción debajo de cada foto con Pro." },
  "Select Before / After Photos": { fr: "Choisir les photos avant / après", es: "Elegir fotos de antes / después" },
  "Drag photos into the Before and After boxes, or use the buttons below each photo. As soon as both are picked, the before/after slider is added to your Gallery.": {
    fr: "Glissez les photos dans les cases Avant et Après, ou utilisez les boutons sous chaque photo. Dès que les deux sont choisies, le curseur avant/après est ajouté à votre galerie.",
    es: "Arrastra fotos a los cuadros Antes y Después, o usa los botones debajo de cada foto. En cuanto elijas las dos, el deslizador antes/después se agrega a tu galería.",
  },
  "Set Before": { fr: "Mettre en Avant", es: "Poner como Antes" },
  "Set After": { fr: "Mettre en Après", es: "Poner como Después" },
  "Before / After Creator": { fr: "Créateur avant / après", es: "Creador de antes / después" },
  "Drag two gallery photos into the boxes, or tap Set Before and Set After above on mobile or tablet.": {
    fr: "Glissez deux photos de la galerie dans les cases, ou touchez Mettre en Avant et Mettre en Après ci-dessus sur cellulaire ou tablette.",
    es: "Arrastra dos fotos de la galería a los cuadros, o toca Poner como Antes y Poner como Después arriba en celular o tableta.",
  },
  "Before selected": { fr: "Photo avant choisie", es: "Foto de antes elegida" },
  "Drop BEFORE photo here": { fr: "Déposez la photo AVANT ici", es: "Suelta aquí la foto de ANTES" },
  "After selected": { fr: "Photo après choisie", es: "Foto de después elegida" },
  "Drop AFTER photo here": { fr: "Déposez la photo APRÈS ici", es: "Suelta aquí la foto de DESPUÉS" },
  "Choose two different photos for the best before-and-after result.": {
    fr: "Choisissez deux photos différentes pour un meilleur résultat avant-après.",
    es: "Elige dos fotos distintas para un mejor resultado de antes y después.",
  },
  "Clear Selection": { fr: "Effacer la sélection", es: "Borrar selección" },
  "✓ Slider added to your gallery. Click Save changes to publish it.": {
    fr: "✓ Curseur ajouté à votre galerie. Cliquez sur Enregistrer pour le publier.",
    es: "✓ Deslizador agregado a tu galería. Haz clic en Guardar cambios para publicarlo.",
  },
  "Saved Before / After Sliders": { fr: "Curseurs avant / après enregistrés", es: "Deslizadores antes / después guardados" },
  Before: { fr: "Avant", es: "Antes" },
  After: { fr: "Après", es: "Después" },
  "Remove this before/after slider?": { fr: "Retirer ce curseur avant/après?", es: "¿Quitar este deslizador antes/después?" },
  "Remove Slider": { fr: "Retirer le curseur", es: "Quitar deslizador" },
  "Click Save changes after adding or removing a slider.": {
    fr: "Cliquez sur Enregistrer après avoir ajouté ou retiré un curseur.",
    es: "Haz clic en Guardar cambios después de agregar o quitar un deslizador.",
  },

  // Reviews, contact, social, time zone, schedule
  "Enable testimonials section": { fr: "Activer la section Témoignages", es: "Activar la sección de testimonios" },
  "Review #{n}": { fr: "Avis no {n}", es: "Reseña #{n}" },
  "Customer name": { fr: "Nom du client", es: "Nombre del cliente" },
  "Customer review": { fr: "Avis du client", es: "Reseña del cliente" },
  "Remove review": { fr: "Retirer l'avis", es: "Quitar reseña" },
  Address: { fr: "Adresse", es: "Dirección" },
  Phone: { fr: "Téléphone", es: "Teléfono" },
  "Use WhatsApp for messages": { fr: "Utiliser WhatsApp pour les messages", es: "Usar WhatsApp para mensajes" },
  "Your website's Message button opens a WhatsApp chat with this number, and your one-tap messages to clients (on my way, reminders...) open in WhatsApp instead of your texting app. Enter the full number with the country code, e.g. +34 612 345 678.": {
    fr: "Le bouton Message de votre site ouvre une conversation WhatsApp avec ce numéro, et vos messages rapides aux clients (en route, rappels...) s'ouvrent dans WhatsApp au lieu de votre application de textos. Entrez le numéro complet avec l'indicatif du pays, p. ex. +1 514 555 0100.",
    es: "El botón Mensaje de tu sitio abre un chat de WhatsApp con este número, y tus mensajes rápidos a clientes (voy en camino, recordatorios...) se abren en WhatsApp en lugar de tu app de SMS. Escribe el número completo con la clave del país, p. ej. +52 33 1234 5678.",
  },
  "Optional. These links will appear below your contact information.": {
    fr: "Facultatif. Ces liens apparaîtront sous vos coordonnées.",
    es: "Opcional. Estos enlaces aparecerán debajo de tus datos de contacto.",
  },
  "Time zone": { fr: "Fuseau horaire", es: "Zona horaria" },
  "Use my device’s time zone": { fr: "Utiliser le fuseau horaire de mon appareil", es: "Usar la zona horaria de mi dispositivo" },
  "Choose the time zone where your business operates, even if you are currently somewhere else.": {
    fr: "Choisissez le fuseau horaire où votre entreprise travaille, même si vous êtes ailleurs en ce moment.",
    es: "Elige la zona horaria donde trabaja tu negocio, aunque ahora estés en otro lugar.",
  },
  "Set weekly availability for your schedule page.": { fr: "Indiquez vos disponibilités de la semaine pour votre page d'horaire.", es: "Indica tu disponibilidad semanal para tu página de horario." },
  "Enable schedule page": { fr: "Activer la page d'horaire", es: "Activar la página de horario" },
  "Click the time blocks when you are available. Green means available.": {
    fr: "Cliquez sur les plages où vous êtes disponible. Vert veut dire disponible.",
    es: "Haz clic en los horarios en que estás disponible. Verde significa disponible.",
  },
  Clear: { fr: "Effacer", es: "Borrar" },

  // Search words per section (BLOCK_KEYWORDS): extra words in the groomer's language.
  "branding logo colour color colours theme accent brand business name font look style language languages client language spanish español portuguese português german deutsch french français translate translation": {
    fr: "image de marque logo couleur thème marque nom entreprise police style langue langues anglais espagnol français traduction",
    es: "marca logo color tema nombre negocio fuente estilo idioma idiomas inglés español francés traducción",
  },
  "hero header headline title banner background cover image photo picture subheader subtitle animation animate typing top of page": {
    fr: "accueil en-tête titre bannière fond couverture image photo sous-titre animation haut de page",
    es: "portada encabezado título banner fondo imagen foto subtítulo animación parte de arriba",
  },
  "services prices pricing price list menu packages package duration time length description photo picture sale discount percent off": {
    fr: "services prix tarifs liste de prix menu forfaits forfait durée temps description photo rabais réduction pourcentage",
    es: "servicios precios lista de precios menú paquetes paquete duración tiempo descripción foto oferta descuento porcentaje",
  },
  "instant quote ask the groomer question message enquiry inquiry": { fr: "soumission rapide question message demande", es: "cotización rápida pregunta mensaje consulta" },
  "dogs cats dog cat pets which pets dogs only cats only how you get paid payment methods cash card machine reader terminal e-transfer etransfer interac paypal payment link my day morning email offline no signal today daily schedule phone pin dead zone booking rebook reminder price estimate quote calculator deposit agreement policy terms waiver text sms reminders payments pay stripe invoice tips taxes tax card": {
    fr: "chiens chats chien chat animaux paiement méthodes comptant carte terminal virement interac lien de paiement journée courriel réservation rappel estimation prix calculateur dépôt entente politique conditions texto textos rappels paiements payer facture pourboire taxes",
    es: "perros gatos perro gato mascotas pago métodos efectivo tarjeta terminal transferencia enlace de pago día correo reserva recordatorio cotizador precio anticipo acuerdo política condiciones sms recordatorios pagos cobro propina impuestos",
  },
  "mobile van location address base home where travel fee distance km miles zones area service area map radius drive driving route optimize optimise neighbourhood neighborhood": {
    fr: "mobile camionnette adresse point de départ maison déplacement frais distance km milles secteurs secteur carte rayon route trajet optimiser quartier",
    es: "domicilio camioneta dirección punto de salida casa traslado cargo distancia km millas zonas zona mapa radio manejo ruta optimizar colonia",
  },
  "shop store products sell retail accessories shampoo bandana treats items buy": { fr: "boutique magasin produits vendre accessoires shampooing bandana gâteries articles acheter", es: "tienda productos vender accesorios champú bandana premios artículos comprar" },
  "about bio story description highlights owner groomer photo picture team homepage about us": {
    fr: "à propos bio histoire description points forts propriétaire toiletteur photo équipe accueil",
    es: "nosotros biografía historia descripción puntos destacados dueño estilista foto equipo inicio",
  },
  "team staff groomers employees groomer stylist bather assistant hire people workers seats calendar colour color who": {
    fr: "équipe personnel toiletteurs employés toiletteur baigneur assistant sièges calendrier couleur qui",
    es: "equipo personal estilistas empleados estilista bañador asistente lugares calendario color quién",
  },
  "service rules new pet first time questions breed weight size coat matted matting puppy kitten senior age aggressive bite biting anxiety behaviour behavior dog cat allow block restrict": {
    fr: "règles de service nouvel animal première fois questions race poids taille pelage nœuds chiot chaton âgé âge agressif mord anxiété comportement chien chat permettre bloquer",
    es: "reglas de servicio mascota nueva primera vez preguntas raza peso tamaño pelaje nudos cachorro gatito mayor edad agresivo muerde ansiedad comportamiento perro gato permitir bloquear",
  },
  "faq questions answers frequently asked q&a help": { fr: "questions réponses fréquentes aide", es: "preguntas respuestas frecuentes ayuda" },
  "amenities features cage free cage-free parking locally owned supplies apple pay google pay android pay credit card debit cash e-transfer accessible certified fear free cats": {
    fr: "commodités sans cage stationnement local produits apple pay google pay carte de crédit débit comptant virement accessible certifié chats",
    es: "comodidades sin jaulas estacionamiento local productos apple pay google pay tarjeta de crédito débito efectivo transferencia accesible certificado gatos",
  },
  "gallery photos pictures images videos before after slider captions portfolio work": { fr: "galerie photos images vidéos avant après curseur descriptions réalisations", es: "galería fotos imágenes videos antes después deslizador descripciones trabajos" },
  "reviews testimonials google review link qr stars ratings feedback": { fr: "avis témoignages lien google code qr étoiles évaluations", es: "reseñas testimonios enlace google código qr estrellas calificaciones" },
  "contact phone number email address location map hide address city whatsapp whats app messages": {
    fr: "coordonnées téléphone numéro courriel adresse emplacement carte cacher l'adresse ville whatsapp messages",
    es: "contacto teléfono número correo dirección ubicación mapa ocultar dirección ciudad whatsapp mensajes",
  },
  "social media instagram facebook tiktok youtube links": { fr: "réseaux sociaux instagram facebook tiktok youtube liens", es: "redes sociales instagram facebook tiktok youtube enlaces" },
  "time zone timezone clock region": { fr: "fuseau horaire heure région", es: "zona horaria hora región" },
  "schedule hours opening hours availability available working days open closed weekly calendar": {
    fr: "horaire heures heures d'ouverture disponibilités disponible jours de travail ouvert fermé semaine calendrier",
    es: "horario horas horario de atención disponibilidad disponible días laborales abierto cerrado semanal calendario",
  },
  "account delete remove close cancel data export download csv backup privacy gdpr personal information": {
    fr: "compte supprimer fermer annuler données exporter télécharger csv sauvegarde confidentialité renseignements personnels",
    es: "cuenta eliminar borrar cerrar cancelar datos exportar descargar csv respaldo privacidad información personal",
  },
};
