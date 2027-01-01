import type { OwnerDict } from "../owner";

/*
 * French and Spanish for the groomer's offline Today screen (app/today) and
 * the Marketing tools' controls (before/after slides, profile grid). The
 * slide labels and captions themselves follow the client language
 * (app/lib/i18n/text/marketingContent.ts).
 */
export const TOOLS_TODAY_TEXT: OwnerDict = {
  // Today screen
  "deposit paid": { fr: "dépôt payé", es: "anticipo pagado" },
  "No phone": { fr: "Pas de téléphone", es: "Sin teléfono" },
  "💬 Text": { fr: "💬 Texto", es: "💬 Mensaje" },
  "🗺️ Map": { fr: "🗺️ Carte", es: "🗺️ Mapa" },
  Cut: { fr: "Coupe", es: "Corte" },
  "Meds:": { fr: "Médicaments :", es: "Medicamentos:" },
  "Too many wrong PINs, so the saved day was deleted from this phone.": {
    fr: "Trop de NIP erronés : la journée enregistrée a été supprimée de ce téléphone.",
    es: "Demasiados PIN incorrectos, así que el día guardado se borró de este teléfono.",
  },
  "The two PINs don't match.": { fr: "Les deux NIP ne correspondent pas.", es: "Los dos PIN no coinciden." },
  "Choose a 4-digit PIN.": { fr: "Choisissez un NIP à 4 chiffres.", es: "Elige un PIN de 4 dígitos." },
  "Couldn't turn it on. Please try again.": { fr: "Impossible de l'activer. Veuillez réessayer.", es: "No se pudo activar. Inténtalo de nuevo." },
  "Couldn't turn it on.": { fr: "Impossible de l'activer.", es: "No se pudo activar." },
  "Delete your saved day from this phone? You can save it again any time.": {
    fr: "Supprimer la journée enregistrée de ce téléphone? Vous pourrez l'enregistrer de nouveau en tout temps.",
    es: "¿Borrar el día guardado de este teléfono? Puedes guardarlo otra vez cuando quieras.",
  },
  "Lock this phone? It deletes the saved day and you'll need a new email code to open your clients and day here.": {
    fr: "Verrouiller ce téléphone? La journée enregistrée sera supprimée et il vous faudra un nouveau code par courriel pour ouvrir vos clients et votre journée ici.",
    es: "¿Bloquear este teléfono? Se borra el día guardado y necesitarás un nuevo código por correo para abrir tus clientes y tu día aquí.",
  },
  "Loading your day…": { fr: "Chargement de votre journée…", es: "Cargando tu día…" },
  "My day is a Pro feature. Upgrade to Pro in Subscription (in your editor) to use it.": {
    fr: "Ma journée est une fonction Pro. Passez à Pro dans Abonnement (dans votre éditeur) pour l'utiliser.",
    es: "Mi día es una función Pro. Cambia a Pro en Suscripción (en tu editor) para usarla.",
  },
  "This page couldn't be opened.": { fr: "Impossible d'ouvrir cette page.", es: "No se pudo abrir esta página." },
  "No signal, and no day saved": { fr: "Pas de réseau, et aucune journée enregistrée", es: "Sin señal y sin día guardado" },
  "Nothing is saved on this phone for today. Open this screen once with signal to see your day.": {
    fr: "Rien n'est enregistré sur ce téléphone pour aujourd'hui. Ouvrez cet écran une fois avec du réseau pour voir votre journée.",
    es: "No hay nada guardado en este teléfono para hoy. Abre esta pantalla una vez con señal para ver tu día.",
  },
  "Try again": { fr: "Réessayer", es: "Reintentar" },
  "No signal: enter your PIN": { fr: "Pas de réseau : entrez votre NIP", es: "Sin señal: escribe tu PIN" },
  "Your day saved at {time} is locked on this phone.": {
    fr: "Votre journée enregistrée à {time} est verrouillée sur ce téléphone.",
    es: "Tu día guardado a las {time} está bloqueado en este teléfono.",
  },
  "Your 4-digit PIN": { fr: "Votre NIP à 4 chiffres", es: "Tu PIN de 4 dígitos" },
  "Unlocking…": { fr: "Déverrouillage…", es: "Desbloqueando…" },
  Unlock: { fr: "Déverrouiller", es: "Desbloquear" },
  "Check for signal": { fr: "Vérifier le réseau", es: "Buscar señal" },
  "Forgot your PIN? This deletes the saved day from this phone. Open this screen with signal to save it again with a new PIN.": {
    fr: "NIP oublié? La journée enregistrée sera supprimée de ce téléphone. Ouvrez cet écran avec du réseau pour l'enregistrer de nouveau avec un nouveau NIP.",
    es: "¿Olvidaste tu PIN? Esto borra el día guardado de este teléfono. Abre esta pantalla con señal para guardarlo otra vez con un PIN nuevo.",
  },
  "Forgot PIN?": { fr: "NIP oublié?", es: "¿Olvidaste el PIN?" },
  "No signal. Showing your day saved at {time}. Bookings or changes after that won't show. It locks again after 10 minutes unused.": {
    fr: "Pas de réseau. Voici votre journée enregistrée à {time}. Les réservations ou changements faits après n'apparaissent pas. Elle se verrouille après 10 minutes sans utilisation.",
    es: "Sin señal. Mostrando tu día guardado a las {time}. Las reservas o cambios posteriores no aparecen. Se bloquea otra vez tras 10 minutos sin uso.",
  },
  "Up to date, and saved on this phone at {time}. It will open without signal.": {
    fr: "À jour, et enregistrée sur ce téléphone à {time}. Elle s'ouvrira sans réseau.",
    es: "Al día, y guardado en este teléfono a las {time}. Se abrirá sin señal.",
  },
  "No visits this day.": { fr: "Aucune visite ce jour-là.", es: "No hay visitas este día." },
  "📲 Saved on this phone": { fr: "📲 Enregistrée sur ce téléphone", es: "📲 Guardado en este teléfono" },
  "Every time you open this screen with signal, your day is saved again. With no signal, open it the same way and enter your PIN. The saved day deletes itself when the day is over.": {
    fr: "Chaque fois que vous ouvrez cet écran avec du réseau, votre journée est enregistrée de nouveau. Sans réseau, ouvrez-le de la même façon et entrez votre NIP. La journée enregistrée s'efface d'elle-même à la fin de la journée.",
    es: "Cada vez que abres esta pantalla con señal, tu día se guarda de nuevo. Sin señal, ábrela igual y escribe tu PIN. El día guardado se borra solo cuando termina el día.",
  },
  "Stop saving on this phone": { fr: "Ne plus enregistrer sur ce téléphone", es: "Dejar de guardar en este teléfono" },
  "Lock this phone": { fr: "Verrouiller ce téléphone", es: "Bloquear este teléfono" },
  "Choose a 4-digit PIN": { fr: "Choisissez un NIP à 4 chiffres", es: "Elige un PIN de 4 dígitos" },
  "You'll only need it when there's no signal. It protects your clients' details if the phone is lost: without it, the saved day can't be read.": {
    fr: "Vous en aurez besoin seulement sans réseau. Il protège les coordonnées de vos clients si le téléphone est perdu : sans lui, la journée enregistrée est illisible.",
    es: "Solo lo necesitarás cuando no haya señal. Protege los datos de tus clientes si pierdes el teléfono: sin él, el día guardado no se puede leer.",
  },
  "New PIN": { fr: "Nouveau NIP", es: "PIN nuevo" },
  "Type the PIN again": { fr: "Entrez le NIP de nouveau", es: "Escribe el PIN otra vez" },
  "Save my day on this phone": { fr: "Enregistrer ma journée sur ce téléphone", es: "Guardar mi día en este teléfono" },
  "📵 Make this screen work without signal": { fr: "📵 Faire fonctionner cet écran sans réseau", es: "📵 Haz que esta pantalla funcione sin señal" },
  "Save today's and tomorrow's visits on this phone, locked with a PIN. Dead zone or underground parking? Your addresses, phone numbers and pet notes are still here.": {
    fr: "Enregistrez les visites d'aujourd'hui et de demain sur ce téléphone, verrouillées par un NIP. Zone sans réseau ou stationnement souterrain? Vos adresses, numéros de téléphone et notes sur les animaux restent là.",
    es: "Guarda las visitas de hoy y mañana en este teléfono, bloqueadas con un PIN. ¿Zona sin señal o estacionamiento subterráneo? Tus direcciones, teléfonos y notas de mascotas siguen aquí.",
  },
  "Want this screen to work without signal? In your editor, open **Booking & payments → My day** and turn on **Save my day offline**.": {
    fr: "Vous voulez que cet écran fonctionne sans réseau? Dans votre éditeur, ouvrez **Réservations et paiements → Ma journée** et activez **Enregistrer ma journée hors ligne**.",
    es: "¿Quieres que esta pantalla funcione sin señal? En tu editor, abre **Reservas y pagos → Mi día** y activa **Guardar mi día sin conexión**.",
  },
  "✓ Saved. Now add it to your home screen": { fr: "✓ Enregistré. Ajoutez-le maintenant à votre écran d'accueil", es: "✓ Guardado. Ahora agrégalo a tu pantalla de inicio" },
  'Tap the Share button ⬆ at the bottom of Safari, then "Add to Home Screen". Open My day from that icon, even without signal.': {
    fr: "Touchez le bouton Partager ⬆ en bas de Safari, puis « Sur l'écran d'accueil ». Ouvrez Ma journée depuis cette icône, même sans réseau.",
    es: "Toca el botón Compartir ⬆ abajo en Safari y luego \"Agregar a inicio\". Abre Mi día desde ese ícono, incluso sin señal.",
  },
  "So it opens like an app, even without signal.": { fr: "Pour l'ouvrir comme une appli, même sans réseau.", es: "Para que se abra como una app, incluso sin señal." },
  "Add to home screen": { fr: "Ajouter à l'écran d'accueil", es: "Agregar a la pantalla de inicio" },
  Later: { fr: "Plus tard", es: "Más tarde" },
  "Wrong PIN. 1 try left before the saved day is deleted.": {
    fr: "NIP erroné. Il reste 1 essai avant que la journée enregistrée soit supprimée.",
    es: "PIN incorrecto. Queda 1 intento antes de que se borre el día guardado.",
  },
  "Wrong PIN. {n} tries left before the saved day is deleted.": {
    fr: "NIP erroné. Il reste {n} essais avant que la journée enregistrée soit supprimée.",
    es: "PIN incorrecto. Quedan {n} intentos antes de que se borre el día guardado.",
  },
  "Tip: add it to your home screen so it opens like an app (Share ⬆ → Add to Home Screen).": {
    fr: "Astuce : ajoutez-le à votre écran d'accueil pour l'ouvrir comme une appli (Partager ⬆ → Sur l'écran d'accueil).",
    es: "Consejo: agrégalo a tu pantalla de inicio para que se abra como una app (Compartir ⬆ → Agregar a inicio).",
  },
  "Tip: add it to your home screen so it opens like an app (browser menu ⋮ → Add to Home screen).": {
    fr: "Astuce : ajoutez-le à votre écran d'accueil pour l'ouvrir comme une appli (menu du navigateur ⋮ → Ajouter à l'écran d'accueil).",
    es: "Consejo: agrégalo a tu pantalla de inicio para que se abra como una app (menú del navegador ⋮ → Agregar a la pantalla principal).",
  },

  // Time zone dropdown (setup and editor)
  "Choose your time zone": { fr: "Choisissez votre fuseau horaire", es: "Elige tu zona horaria" },
  "Common time zones": { fr: "Fuseaux horaires courants", es: "Zonas horarias comunes" },
  "All time zones": { fr: "Tous les fuseaux horaires", es: "Todas las zonas horarias" },

  // Before/after slides
  "Couldn't open that photo.": { fr: "Impossible d'ouvrir cette photo.", es: "No se pudo abrir esa foto." },
  "Please choose a photo (JPG or PNG).": { fr: "Veuillez choisir une photo (JPG ou PNG).", es: "Elige una foto (JPG o PNG)." },
  "These photos can't be used from here. Save them to your device and upload them instead.": {
    fr: "Ces photos ne peuvent pas être utilisées d'ici. Enregistrez-les sur votre appareil, puis téléversez-les.",
    es: "Estas fotos no se pueden usar desde aquí. Guárdalas en tu dispositivo y súbelas.",
  },
  "These photos can't be saved from here. Save them to your device and upload them instead.": {
    fr: "Ces photos ne peuvent pas être enregistrées d'ici. Enregistrez-les sur votre appareil, puis téléversez-les.",
    es: "Estas fotos no se pueden guardar desde aquí. Guárdalas en tu dispositivo y súbelas.",
  },
  "Done! In Instagram, start a post and pick the {n} photos in order, 1 to {n}. The caption is copied: just paste it.": {
    fr: "C'est fait! Dans Instagram, créez une publication et choisissez les {n} photos dans l'ordre, de 1 à {n}. La légende est copiée : il suffit de la coller.",
    es: "¡Listo! En Instagram, crea una publicación y elige las {n} fotos en orden, de 1 a {n}. El texto está copiado: solo pégalo.",
  },
  "Downloaded a .zip with {n} slides. Post them in order, 1 to {n}.": {
    fr: "Fichier .zip de {n} images téléchargé. Publiez-les dans l'ordre, de 1 à {n}.",
    es: "Se descargó un .zip con {n} imágenes. Publícalas en orden, de 1 a {n}.",
  },
  "1. Your photos": { fr: "1. Vos photos", es: "1. Tus fotos" },
  "👀 These are example photos. Tap **Before** or **After** to use your own.": {
    fr: "👀 Ce sont des photos d'exemple. Touchez **Avant** ou **Après** pour utiliser les vôtres.",
    es: "👀 Estas son fotos de ejemplo. Toca **Antes** o **Después** para usar las tuyas.",
  },
  "Before photo": { fr: "Photo avant", es: "Foto de antes" },
  "After photo": { fr: "Photo après", es: "Foto de después" },
  "Tap to choose": { fr: "Touchez pour choisir", es: "Toca para elegir" },
  "Before · example · use yours": { fr: "Avant · exemple · utilisez la vôtre", es: "Antes · ejemplo · usa la tuya" },
  "Before · change": { fr: "Avant · changer", es: "Antes · cambiar" },
  "After · example · use yours": { fr: "Après · exemple · utilisez la vôtre", es: "Después · ejemplo · usa la tuya" },
  "After · change": { fr: "Après · changer", es: "Después · cambiar" },
  "Or use a pair from your website:": { fr: "Ou utilisez une paire de votre site :", es: "O usa un par de tu sitio:" },
  "Use this before and after": { fr: "Utiliser cet avant-après", es: "Usar este antes y después" },
  "🔒 Your photos stay on your device. Nothing is uploaded.": {
    fr: "🔒 Vos photos restent sur votre appareil. Rien n'est téléversé.",
    es: "🔒 Tus fotos se quedan en tu dispositivo. No se sube nada.",
  },
  "2. Line them up": { fr: "2. Alignez-les", es: "2. Alinéalas" },
  "For the slider effect, the pet should sit in the same spot in both photos. Drag the photo and zoom until the eyes and nose match the see-through one on top.": {
    fr: "Pour l'effet de glissement, l'animal doit être au même endroit sur les deux photos. Faites glisser la photo et zoomez jusqu'à ce que les yeux et le nez correspondent à la photo transparente par-dessus.",
    es: "Para el efecto deslizante, la mascota debe estar en el mismo lugar en ambas fotos. Arrastra la foto y haz zoom hasta que los ojos y la nariz coincidan con la foto transparente de encima.",
  },
  "Drag to move the photo": { fr: "Faites glisser pour déplacer la photo", es: "Arrastra para mover la foto" },
  "Adjust before": { fr: "Ajuster avant", es: "Ajustar antes" },
  "Adjust after": { fr: "Ajuster après", es: "Ajustar después" },
  Zoom: { fr: "Zoom", es: "Zoom" },
  "Show the other photo see-through": { fr: "Afficher l'autre photo en transparence", es: "Mostrar la otra foto transparente" },
  "Reset this photo": { fr: "Réinitialiser cette photo", es: "Restablecer esta foto" },
  "3. Style": { fr: "3. Style", es: "3. Estilo" },
  "Number of slides:": { fr: "Nombre d'images :", es: "Número de imágenes:" },
  "6 feels smooth; Instagram allows up to 20.": { fr: "6, c'est fluide; Instagram en permet jusqu'à 20.", es: "6 se ve fluido; Instagram permite hasta 20." },
  "Business name (optional)": { fr: "Nom de l'entreprise (facultatif)", es: "Nombre del negocio (opcional)" },
  "e.g. Seawall Suds": { fr: "p. ex. Toilettage du Quai", es: "p. ej. Estética Patitas" },
  "Hand-drawn arrow, saying": { fr: "Flèche dessinée à la main, avec le mot", es: "Flecha dibujada a mano, que dice" },
  "“Before” and “After” labels": { fr: "Étiquettes « Avant » et « Après »", es: "Etiquetas “Antes” y “Después”" },
  "Small “Made with SimpleBookMe” on the last slide": {
    fr: "Petit « Fait avec SimpleBookMe » sur la dernière image",
    es: "Pequeño “Hecho con SimpleBookMe” en la última imagen",
  },
  "4. Swipe to preview": { fr: "4. Glissez pour l'aperçu", es: "4. Desliza para ver la vista previa" },
  "This is how it feels on Instagram. Tap a slide to download just that one.": {
    fr: "Voilà ce que ça donne sur Instagram. Touchez une image pour télécharger seulement celle-là.",
    es: "Así se ve en Instagram. Toca una imagen para descargar solo esa.",
  },
  "Download slide {n}": { fr: "Télécharger l'image {n}", es: "Descargar imagen {n}" },
  "Slide {n}": { fr: "Image {n}", es: "Imagen {n}" },
  Caption: { fr: "Légende", es: "Texto de la publicación" },
  "Making your slides…": { fr: "Création de vos images…", es: "Creando tus imágenes…" },
  "Save all {n} slides": { fr: "Enregistrer les {n} images", es: "Guardar las {n} imágenes" },
  "Download .zip": { fr: "Télécharger le .zip", es: "Descargar .zip" },

  // Profile grid / seamless carousel
  "Couldn't open that picture.": { fr: "Impossible d'ouvrir cette image.", es: "No se pudo abrir esa imagen." },
  "Please choose a picture (JPG or PNG).": { fr: "Veuillez choisir une image (JPG ou PNG).", es: "Elige una imagen (JPG o PNG)." },
  "This picture can't be saved from here. Save it to your device and upload it instead.": {
    fr: "Cette image ne peut pas être enregistrée d'ici. Enregistrez-la sur votre appareil, puis téléversez-la.",
    es: "Esta imagen no se puede guardar desde aquí. Guárdala en tu dispositivo y súbela.",
  },
  "Saved! Now post them one at a time as separate posts: 1st, then 2nd, all the way to the last ({n}).": {
    fr: "Enregistré! Publiez-les maintenant une à une, en publications séparées : la 1re, puis la 2e, jusqu'à la dernière ({n}).",
    es: "¡Guardado! Ahora publícalas una por una como publicaciones separadas: la 1.ª, luego la 2.ª, hasta la última ({n}).",
  },
  "Saved! Make one post, tap Select multiple and pick slides 1 to {n} in order.": {
    fr: "Enregistré! Créez une seule publication, touchez Sélectionner plusieurs et choisissez les images 1 à {n} dans l'ordre.",
    es: "¡Guardado! Crea una sola publicación, toca Seleccionar varios y elige las imágenes 1 a {n} en orden.",
  },
  "Downloaded a .zip with {n} pictures, named in the order to post them.": {
    fr: "Fichier .zip de {n} images téléchargé, nommées dans l'ordre de publication.",
    es: "Se descargó un .zip con {n} imágenes, nombradas en el orden para publicarlas.",
  },
  "🔲 Profile grid": { fr: "🔲 Grille de profil", es: "🔲 Cuadrícula del perfil" },
  "One big picture across your profile": { fr: "Une grande image sur tout votre profil", es: "Una imagen grande en todo tu perfil" },
  "↔️ Seamless carousel": { fr: "↔️ Carrousel continu", es: "↔️ Carrusel continuo" },
  "One wide picture you swipe through": { fr: "Une image large qu'on fait défiler", es: "Una imagen ancha que se desliza" },
  "1. Your picture": { fr: "1. Votre image", es: "1. Tu imagen" },
  "👀 This is an example picture. Choose your own below to replace it.": {
    fr: "👀 C'est une image d'exemple. Choisissez la vôtre ci-dessous pour la remplacer.",
    es: "👀 Esta es una imagen de ejemplo. Elige la tuya abajo para reemplazarla.",
  },
  "Choose another picture": { fr: "Choisir une autre image", es: "Elegir otra imagen" },
  "Choose your picture": { fr: "Choisir votre image", es: "Elige tu imagen" },
  "or drop it here. It stays on your device.": { fr: "ou déposez-la ici. Elle reste sur votre appareil.", es: "o suéltala aquí. Se queda en tu dispositivo." },
  "2. Size and position": { fr: "2. Taille et position", es: "2. Tamaño y posición" },
  "{n} posts": { fr: "{n} publications", es: "{n} publicaciones" },
  "Instagram's profile grid uses tall 3:4 tiles": { fr: "La grille de profil d'Instagram utilise des tuiles hautes 3:4", es: "La cuadrícula del perfil de Instagram usa mosaicos altos 3:4" },
  "Tiles: tall 3:4 (current Instagram)": { fr: "Tuiles : hautes 3:4 (Instagram actuel)", es: "Mosaicos: altos 3:4 (Instagram actual)" },
  "Tiles: square (classic)": { fr: "Tuiles : carrées (classique)", es: "Mosaicos: cuadrados (clásico)" },
  "{n} slides": { fr: "{n} images", es: "{n} imágenes" },
  "Slides: portrait 4:5": { fr: "Images : portrait 4:5", es: "Imágenes: vertical 4:5" },
  "Slides: square": { fr: "Images : carrées", es: "Imágenes: cuadradas" },
  "Drag to move the picture": { fr: "Faites glisser pour déplacer l'image", es: "Arrastra para mover la imagen" },
  "Drag the picture to choose what shows. Keep faces and text away from the white lines: each piece is a separate post.": {
    fr: "Faites glisser l'image pour choisir ce qui s'affiche. Gardez les visages et le texte loin des lignes blanches : chaque morceau est une publication séparée.",
    es: "Arrastra la imagen para elegir qué se ve. Mantén caras y texto lejos de las líneas blancas: cada pieza es una publicación separada.",
  },
  "Drag the picture to choose what shows. Keep faces and text away from the white lines.": {
    fr: "Faites glisser l'image pour choisir ce qui s'affiche. Gardez les visages et le texte loin des lignes blanches.",
    es: "Arrastra la imagen para elegir qué se ve. Mantén caras y texto lejos de las líneas blancas.",
  },
  "3. Save and post": { fr: "3. Enregistrer et publier", es: "3. Guardar y publicar" },
  "Save all {n} pictures. They're numbered in the order to post them (**1st** is the bottom-right piece).": {
    fr: "Enregistrez les {n} images. Elles sont numérotées dans l'ordre de publication (la **1re** est le morceau en bas à droite).",
    es: "Guarda las {n} imágenes. Están numeradas en el orden para publicarlas (la **1.ª** es la pieza de abajo a la derecha).",
  },
  "Post them as **{n} separate posts**, one after another: 1st, 2nd, 3rd… Don't pick several at once, or Instagram makes one carousel.": {
    fr: "Publiez-les en **{n} publications séparées**, l'une après l'autre : 1re, 2e, 3e… N'en choisissez pas plusieurs à la fois, sinon Instagram en fait un carrousel.",
    es: "Publícalas como **{n} publicaciones separadas**, una tras otra: 1.ª, 2.ª, 3.ª… No elijas varias a la vez, o Instagram hace un carrusel.",
  },
  "Open your profile: the picture comes together as the last piece goes up.": {
    fr: "Ouvrez votre profil : l'image se forme quand le dernier morceau est publié.",
    es: "Abre tu perfil: la imagen se completa cuando se publica la última pieza.",
  },
  "Save all {n} slides.": { fr: "Enregistrez les {n} images.", es: "Guarda las {n} imágenes." },
  "Make **one post**, tap **Select multiple** and pick slides 1 to {n} in order.": {
    fr: "Créez **une seule publication**, touchez **Sélectionner plusieurs** et choisissez les images 1 à {n} dans l'ordre.",
    es: "Crea **una sola publicación**, toca **Seleccionar varios** y elige las imágenes 1 a {n} en orden.",
  },
  "As people swipe, the picture carries on from one slide to the next.": {
    fr: "Quand on fait défiler, l'image continue d'une diapositive à l'autre.",
    es: "Al deslizar, la imagen continúa de una diapositiva a la siguiente.",
  },
  "Cutting your picture…": { fr: "Découpage de votre image…", es: "Cortando tu imagen…" },
  "Save all {n} pictures": { fr: "Enregistrer les {n} images", es: "Guardar las {n} imágenes" },
  "Good to know: each new post moves everything one place, so the picture only stays together if you post in threes (a full row) afterwards. Pinned posts sit above it. Posting {n} times in a row also fills followers' feeds, so a 3 × 1 or 3 × 2 is often enough.": {
    fr: "Bon à savoir : chaque nouvelle publication décale tout d'une place, donc l'image ne reste entière que si vous publiez ensuite par trois (une rangée complète). Les publications épinglées restent au-dessus. Publier {n} fois de suite remplit aussi le fil de vos abonnés : un 3 × 1 ou 3 × 2 suffit souvent.",
    es: "Bueno saberlo: cada nueva publicación mueve todo un lugar, así que la imagen solo se mantiene si después publicas de tres en tres (una fila completa). Las publicaciones fijadas quedan arriba. Publicar {n} veces seguidas también llena el feed de tus seguidores, así que un 3 × 1 o 3 × 2 suele bastar.",
  },
};
