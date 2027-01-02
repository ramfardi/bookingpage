import type { OwnerDict } from "../owner";

/*
 * French (Quebec) and Spanish (Mexico) for Earnings & accounting: team pay,
 * expenses, profit, set aside for taxes, sales tax (simple estimate and the
 * Canada invoice report), the year-end pack and email, and manual hours on
 * the Team tab. Also the expense categories, tax places, tax names and
 * registration notes (app/lib/expenseCategories.ts, app/lib/salesTaxSimple.ts).
 */
export const ACCOUNTING_TEXT: OwnerDict = {
  // Earnings: where the money goes
  "📊 Where the money goes": { fr: "📊 Où va l’argent", es: "📊 A dónde se va el dinero" },
  "Total earned": { fr: "Total gagné", es: "Total ganado" },
  "Team pay": { fr: "Paie de l’équipe", es: "Pago del equipo" },
  Expenses: { fr: "Dépenses", es: "Gastos" },
  Profit: { fr: "Profit", es: "Utilidad" },
  "Set aside for taxes ({n}% of profit)": { fr: "À mettre de côté pour l’impôt ({n} % du profit)", es: "Apartar para impuestos ({n}% de la utilidad)" },
  "Yours to spend": { fr: "À vous de dépenser", es: "Lo que te queda" },
  "Set aside for income tax:": { fr: "Mettre de côté pour l’impôt :", es: "Apartar para impuestos:" },
  "Percent of profit": { fr: "Pourcentage du profit", es: "Porcentaje de la utilidad" },
  "% of profit": { fr: "% du profit", es: "% de la utilidad" },
  "Self-employed? Putting part of each month's profit aside means no surprise at tax time. Many set aside 20–30%; ask your accountant what fits you. 0 turns it off.": {
    fr: "Travailleur autonome? Mettre une part du profit de côté chaque mois évite les surprises au moment des impôts. Plusieurs mettent 20 à 30 % de côté; demandez à votre comptable ce qui vous convient. 0 désactive cette option.",
    es: "¿Trabajas por tu cuenta? Apartar una parte de la utilidad cada mes evita sorpresas a la hora de pagar impuestos. Muchos apartan entre 20 y 30%; pregúntale a tu contador qué te conviene. 0 lo desactiva.",
  },
  "👥 Team pay": { fr: "👥 Paie de l’équipe", es: "👥 Pago del equipo" },
  "Share of total": { fr: "Part du total", es: "Parte del total" },
  "Team pay: each groomer's commission on their visits (at their rate that day), hourly pay for their hours (clocked in, or added under Hours worked in Team), and their card tips. Set rates in Team. Your own visits stay with you.": {
    fr: "Paie de l’équipe : la commission de chaque toiletteur sur ses visites (à son taux ce jour-là), la paie horaire de ses heures (pointées, ou ajoutées dans Heures travaillées sous Équipe) et ses pourboires par carte. Réglez les taux dans Équipe. Vos propres visites restent à vous.",
    es: "Pago del equipo: la comisión de cada groomer por sus visitas (a su tarifa de ese día), el pago por hora de sus horas (registradas con entrada y salida, o agregadas en Horas trabajadas en Equipo) y sus propinas con tarjeta. Define las tarifas en Equipo. Tus propias visitas son tuyas.",
  },
  "No groomer visits or hours in this period yet.": { fr: "Aucune visite ni heure de toiletteur pour cette période.", es: "Todavía no hay visitas ni horas de groomers en este periodo." },
  "After team pay and expenses": { fr: "Après la paie de l’équipe et les dépenses", es: "Después del pago del equipo y los gastos" },
  "After expenses": { fr: "Après les dépenses", es: "Después de los gastos" },
  "Profit this week": { fr: "Profit cette semaine", es: "Utilidad esta semana" },
  "Profit this month": { fr: "Profit ce mois-ci", es: "Utilidad este mes" },
  "Profit this year": { fr: "Profit cette année", es: "Utilidad este año" },
  Hours: { fr: "Heures", es: "Horas" },
  "Hourly pay": { fr: "Paie horaire", es: "Pago por hora" },
  Tips: { fr: "Pourboires", es: "Propinas" },
  "To pay": { fr: "À payer", es: "A pagar" },
  Groomer: { fr: "Toiletteur", es: "Groomer" },

  // Expenses
  "🧾 Expenses": { fr: "🧾 Dépenses", es: "🧾 Gastos" },
  "What you spend to run the business. It comes off your earnings to show your real profit.": {
    fr: "Ce que vous dépensez pour faire rouler l’entreprise. C’est soustrait de vos revenus pour montrer votre vrai profit.",
    es: "Lo que gastas para operar el negocio. Se resta de tus ingresos para mostrar tu utilidad real.",
  },
  "Amount paid": { fr: "Montant payé", es: "Monto pagado" },
  Category: { fr: "Catégorie", es: "Categoría" },
  "e.g. Shampoo order": { fr: "ex. Commande de shampoing", es: "ej. Pedido de shampoo" },
  "GST/HST included (optional)": { fr: "TPS/TVH incluse (facultatif)", es: "GST/HST incluido (opcional)" },
  "QST included (optional)": { fr: "TVQ incluse (facultatif)", es: "QST incluido (opcional)" },
  "Repeats every month (rent, insurance, a loan…)": { fr: "Revient chaque mois (loyer, assurances, un prêt…)", es: "Se repite cada mes (renta, seguros, un préstamo…)" },
  "Add expense": { fr: "Ajouter la dépense", es: "Agregar gasto" },
  "The tax part of a receipt can be claimed back on your sales tax return if you're registered. It's used in the sales tax report below.": {
    fr: "La partie taxes d’un reçu peut être récupérée dans votre déclaration de taxes si vous êtes inscrit. Elle sert au rapport de taxes de vente plus bas.",
    es: "La parte de impuestos de un recibo se puede recuperar en tu declaración si estás registrado. Se usa en el reporte de impuestos más abajo.",
  },
  "monthly, stopped {date}": { fr: "mensuelle, arrêtée le {date}", es: "mensual, detenido el {date}" },
  "every month": { fr: "chaque mois", es: "cada mes" },
  "Stop this monthly expense from today? Past months still count.": {
    fr: "Arrêter cette dépense mensuelle à partir d’aujourd’hui? Les mois passés comptent toujours.",
    es: "¿Detener este gasto mensual a partir de hoy? Los meses anteriores siguen contando.",
  },
  Stop: { fr: "Arrêter", es: "Detener" },
  "Delete this monthly expense and all its past months?": { fr: "Supprimer cette dépense mensuelle et tous ses mois passés?", es: "¿Borrar este gasto mensual y todos sus meses anteriores?" },
  "Delete this expense?": { fr: "Supprimer cette dépense?", es: "¿Borrar este gasto?" },
  Delete: { fr: "Supprimer", es: "Borrar" },
  "Show fewer": { fr: "Afficher moins", es: "Mostrar menos" },
  "Show all {n}": { fr: "Afficher les {n}", es: "Mostrar los {n}" },
  "Shampoo & products": { fr: "Shampoing et produits", es: "Shampoo y productos" },
  Fuel: { fr: "Essence", es: "Gasolina" },
  "Van & vehicle": { fr: "Camion et véhicule", es: "Camioneta y vehículo" },
  "Rent & utilities": { fr: "Loyer et services", es: "Renta y servicios" },
  Insurance: { fr: "Assurances", es: "Seguros" },
  "Tools & equipment": { fr: "Outils et équipement", es: "Herramientas y equipo" },
  "Software & phone": { fr: "Logiciels et téléphone", es: "Software y teléfono" },
  Marketing: { fr: "Marketing", es: "Publicidad" },
  "Bank & card fees": { fr: "Frais bancaires et de carte", es: "Comisiones bancarias y de tarjeta" },
  Other: { fr: "Autre", es: "Otros" },
  "Choose a date.": { fr: "Choisissez une date.", es: "Elige una fecha." },
  "Enter the amount you paid.": { fr: "Entrez le montant payé.", es: "Escribe el monto que pagaste." },
  "Enter the tax you paid, or leave it empty.": { fr: "Entrez la taxe payée, ou laissez vide.", es: "Escribe el impuesto que pagaste, o déjalo vacío." },
  "The tax can't be more than the amount.": { fr: "La taxe ne peut pas dépasser le montant.", es: "El impuesto no puede ser mayor que el monto." },
  "Run supabase/accounting.sql in Supabase first.": { fr: "Exécutez d’abord supabase/accounting.sql dans Supabase.", es: "Primero ejecuta supabase/accounting.sql en Supabase." },

  // Sales tax: common
  "Simple estimate": { fr: "Estimation simple", es: "Estimación simple" },
  "From my invoices": { fr: "Selon mes factures", es: "Según mis facturas" },
  "I file": { fr: "Je produis", es: "Declaro" },
  Monthly: { fr: "Mensuellement", es: "Cada mes" },
  Quarterly: { fr: "Trimestriellement", es: "Cada trimestre" },
  Yearly: { fr: "Annuellement", es: "Cada año" },
  Period: { fr: "Période", es: "Periodo" },

  // Sales tax: Canada, from invoices
  Province: { fr: "Province", es: "Provincia" },
  "Choose your province": { fr: "Choisissez votre province", es: "Elige tu provincia" },
  "Choose your province.": { fr: "Choisissez votre province.", es: "Elige tu provincia." },
  "Sales tax report": { fr: "Rapport de taxes de vente", es: "Reporte de impuestos sobre ventas" },
  "Choose your province to see the GST/HST (and PST or QST) you collected and what you owe, ready for your return.": {
    fr: "Choisissez votre province pour voir la TPS/TVH (et la TVP ou la TVQ) perçue et ce que vous devez, prêt pour votre déclaration.",
    es: "Elige tu provincia para ver el GST/HST (y el PST o QST) que cobraste y lo que debes, listo para tu declaración.",
  },
  "{province}: {taxes}. Collected = the tax on invoices you sent to clients. Paid = the tax you noted on expenses (input tax credits).": {
    fr: "{province} : {taxes}. Perçue = la taxe sur les factures envoyées à vos clients. Payée = la taxe notée sur vos dépenses (crédits de taxe sur les intrants).",
    es: "{province}: {taxes}. Cobrado = el impuesto en las facturas que enviaste a tus clientes. Pagado = el impuesto que anotaste en tus gastos (créditos de impuesto).",
  },
  "Your invoices don't add any sales tax yet. If you're registered, add {taxes} in Payments → Sales taxes.": {
    fr: "Vos factures n’ajoutent encore aucune taxe. Si vous êtes inscrit, ajoutez {taxes} dans Paiements → Taxes de vente.",
    es: "Tus facturas todavía no agregan impuestos. Si estás registrado, agrega {taxes} en Pagos → Impuestos.",
  },
  "Your invoices add {now}, but {province} uses {taxes}. Check Payments → Sales taxes.": {
    fr: "Vos factures ajoutent {now}, mais {province} utilise {taxes}. Vérifiez Paiements → Taxes de vente.",
    es: "Tus facturas agregan {now}, pero {province} usa {taxes}. Revisa Pagos → Impuestos.",
  },
  "{tax} collected": { fr: "{tax} perçue", es: "{tax} cobrado" },
  "{tax} paid": { fr: "{tax} payée", es: "{tax} pagado" },
  "{tax} to remit": { fr: "{tax} à remettre", es: "{tax} a pagar" },
  "QST collected": { fr: "TVQ perçue", es: "QST cobrado" },
  "QST paid": { fr: "TVQ payée", es: "QST pagado" },
  "QST to remit": { fr: "TVQ à remettre", es: "QST a pagar" },
  "A negative amount means a refund. Invoices count in the month they were sent. Only what's on your SimpleBookMe invoices and expenses is included: add anything else yourself, and check with your accountant before you file.": {
    fr: "Un montant négatif signifie un remboursement. Les factures comptent dans le mois où elles ont été envoyées. Seul ce qui figure sur vos factures et dépenses SimpleBookMe est inclus : ajoutez le reste vous-même et validez avec votre comptable avant de produire votre déclaration.",
    es: "Un monto negativo significa un reembolso. Las facturas cuentan en el mes en que se enviaron. Solo se incluye lo que está en tus facturas y gastos de SimpleBookMe: agrega lo demás tú mismo y revisa con tu contador antes de declarar.",
  },
  "{tax} is filed with your province and can't be claimed back on expenses.": {
    fr: "La {tax} se déclare à votre province et ne peut pas être récupérée sur les dépenses.",
    es: "El {tax} se declara a tu provincia y no se puede recuperar en los gastos.",
  },
  "1 invoice": { fr: "1 facture", es: "1 factura" },
  "{n} invoices": { fr: "{n} factures", es: "{n} facturas" },

  // Sales tax: simple estimate
  "Sales tax estimate": { fr: "Estimation des taxes de vente", es: "Estimación de impuestos sobre ventas" },
  "Where you're based": { fr: "Où vous êtes établi", es: "Dónde está tu negocio" },
  "Choose…": { fr: "Choisir…", es: "Elegir…" },
  "Other countries": { fr: "Autres pays", es: "Otros países" },
  "Add your country and province in Contact info to use Automatic.": {
    fr: "Ajoutez votre pays et votre province dans Coordonnées pour utiliser le mode automatique.",
    es: "Agrega tu país y estado o provincia en Datos de contacto para usar el modo automático.",
  },
  Automatic: { fr: "Automatique", es: "Automático" },
  Manual: { fr: "Manuel", es: "Manual" },
  "From your Contact info: {place}": { fr: "Selon vos coordonnées : {place}", es: "Según tus datos de contacto: {place}" },
  "Choose where your business is based. We'll use its sales tax rates to estimate the tax on your earnings and what you can claim back on expenses.": {
    fr: "Choisissez où votre entreprise est établie. Nous utiliserons ses taux de taxes pour estimer la taxe sur vos revenus et ce que vous pouvez récupérer sur vos dépenses.",
    es: "Elige dónde está tu negocio. Usaremos sus tasas de impuestos para estimar el impuesto sobre tus ingresos y lo que puedes recuperar de tus gastos.",
  },
  "We guessed {place} from where you signed up. Confirm it, or choose your place.": {
    fr: "Nous avons deviné {place} selon l’endroit où vous vous êtes inscrit. Confirmez-le ou choisissez votre endroit.",
    es: "Supusimos {place} según desde dónde te registraste. Confírmalo o elige tu ubicación.",
  },
  "Confirm {place}": { fr: "Confirmer {place}", es: "Confirmar {place}" },
  "Rates used": { fr: "Taux utilisés", es: "Tasas usadas" },
  "Save rates": { fr: "Enregistrer les taux", es: "Guardar tasas" },
  "Reset to {place} rates ({rates})": { fr: "Revenir aux taux de {place} ({rates})", es: "Volver a las tasas de {place} ({rates})" },
  "{place} rates as of 2026. If a rate has changed, switch to Manual to update it.": {
    fr: "Taux de {place} en 2026. Si un taux a changé, passez en mode manuel pour le mettre à jour.",
    es: "Tasas de {place} en 2026. Si una tasa cambió, cambia a Manual para actualizarla.",
  },
  "You changed these rates. {place} default: {rates}.": { fr: "Vous avez modifié ces taux. Par défaut pour {place} : {rates}.", es: "Cambiaste estas tasas. Predeterminadas para {place}: {rates}." },
  "{place} rates as of 2026. Rates can change: update them here if yours are different.": {
    fr: "Taux de {place} en 2026. Les taux peuvent changer : mettez-les à jour ici si les vôtres sont différents.",
    es: "Tasas de {place} en 2026. Las tasas pueden cambiar: actualízalas aquí si las tuyas son diferentes.",
  },
  "My prices already include tax": { fr: "Mes prix incluent déjà les taxes", es: "Mis precios ya incluyen impuestos" },
  "Your rate is 0%, so there's no sales tax to estimate. Enter your rate above if you charge one.": {
    fr: "Votre taux est de 0 %, il n’y a donc aucune taxe à estimer. Entrez votre taux plus haut si vous en facturez une.",
    es: "Tu tasa es 0%, así que no hay impuesto que estimar. Escribe tu tasa arriba si cobras uno.",
  },
  "Sales before tax": { fr: "Ventes avant taxes", es: "Ventas antes de impuestos" },
  "Tax on sales": { fr: "Taxes sur les ventes", es: "Impuesto sobre ventas" },
  "Tax in expenses": { fr: "Taxes dans les dépenses", es: "Impuesto en gastos" },
  "An estimate to plan with. Sales: your services, travel fees and shop items from visits that took place (tips and amounts added by hand aren't taxed). Tax in expenses: worked out from your expenses, except insurance and bank fees, for taxes you can claim back. A negative amount means a refund. Check with your accountant before you file.": {
    fr: "Une estimation pour planifier. Ventes : vos services, frais de déplacement et articles de la boutique des visites qui ont eu lieu (les pourboires et les montants ajoutés à la main ne sont pas taxés). Taxes dans les dépenses : calculées à partir de vos dépenses, sauf les assurances et les frais bancaires, pour les taxes récupérables. Un montant négatif signifie un remboursement. Validez avec votre comptable avant de produire votre déclaration.",
    es: "Una estimación para planear. Ventas: tus servicios, cargos de traslado y productos de la tienda de las visitas que ya ocurrieron (las propinas y los montos agregados a mano no llevan impuesto). Impuesto en gastos: calculado de tus gastos, excepto seguros y comisiones bancarias, para los impuestos que puedes recuperar. Un monto negativo significa un reembolso. Revisa con tu contador antes de declarar.",
  },
  "{taxes} can't be claimed back on expenses.": { fr: "La {taxes} ne peut pas être récupérée sur les dépenses.", es: "El {taxes} no se puede recuperar en los gastos." },
  "Choose where you're based.": { fr: "Choisissez où vous êtes établi.", es: "Elige dónde está tu negocio." },
  "Enter each rate as a percentage from 0 to 30.": { fr: "Entrez chaque taux en pourcentage, de 0 à 30.", es: "Escribe cada tasa como porcentaje, de 0 a 30." },
  "Choose a percentage from 0 to 60.": { fr: "Choisissez un pourcentage de 0 à 60.", es: "Elige un porcentaje de 0 a 60." },

  // Tax names
  GST: { fr: "TPS", es: "GST" },
  HST: { fr: "TVH", es: "HST" },
  QST: { fr: "TVQ", es: "QST" },
  PST: { fr: "TVP", es: "PST" },
  RST: { fr: "TVD", es: "RST" },
  "GST/HST": { fr: "TPS/TVH", es: "GST/HST" },
  VAT: { fr: "TVA", es: "IVA" },
  "Sales tax": { fr: "Taxe de vente", es: "Impuesto sobre ventas" },

  // Place groups and names
  Canada: { fr: "Canada", es: "Canadá" },
  "English-speaking countries": { fr: "Pays anglophones", es: "Países de habla inglesa" },
  "Latin America": { fr: "Amérique latine", es: "América Latina" },
  Europe: { fr: "Europe", es: "Europa" },
  Alberta: { fr: "Alberta", es: "Alberta" },
  "British Columbia": { fr: "Colombie-Britannique", es: "Columbia Británica" },
  Manitoba: { fr: "Manitoba", es: "Manitoba" },
  "New Brunswick": { fr: "Nouveau-Brunswick", es: "Nuevo Brunswick" },
  "Newfoundland and Labrador": { fr: "Terre-Neuve-et-Labrador", es: "Terranova y Labrador" },
  "Nova Scotia": { fr: "Nouvelle-Écosse", es: "Nueva Escocia" },
  "Northwest Territories": { fr: "Territoires du Nord-Ouest", es: "Territorios del Noroeste" },
  Nunavut: { fr: "Nunavut", es: "Nunavut" },
  Ontario: { fr: "Ontario", es: "Ontario" },
  "Prince Edward Island": { fr: "Île-du-Prince-Édouard", es: "Isla del Príncipe Eduardo" },
  Quebec: { fr: "Québec", es: "Quebec" },
  Saskatchewan: { fr: "Saskatchewan", es: "Saskatchewan" },
  Yukon: { fr: "Yukon", es: "Yukón" },
  "United Kingdom": { fr: "Royaume-Uni", es: "Reino Unido" },
  Ireland: { fr: "Irlande", es: "Irlanda" },
  Australia: { fr: "Australie", es: "Australia" },
  "New Zealand": { fr: "Nouvelle-Zélande", es: "Nueva Zelanda" },
  "South Africa": { fr: "Afrique du Sud", es: "Sudáfrica" },
  "United States": { fr: "États-Unis", es: "Estados Unidos" },
  Mexico: { fr: "Mexique", es: "México" },
  "Puerto Rico": { fr: "Porto Rico", es: "Puerto Rico" },
  Colombia: { fr: "Colombie", es: "Colombia" },
  Chile: { fr: "Chili", es: "Chile" },
  "Costa Rica": { fr: "Costa Rica", es: "Costa Rica" },
  Panama: { fr: "Panama", es: "Panamá" },
  Peru: { fr: "Pérou", es: "Perú" },
  "Dominican Republic": { fr: "République dominicaine", es: "República Dominicana" },
  Argentina: { fr: "Argentine", es: "Argentina" },
  Ecuador: { fr: "Équateur", es: "Ecuador" },
  Guatemala: { fr: "Guatemala", es: "Guatemala" },
  Uruguay: { fr: "Uruguay", es: "Uruguay" },
  Spain: { fr: "Espagne", es: "España" },
  France: { fr: "France", es: "Francia" },
  "Somewhere else": { fr: "Ailleurs", es: "En otro lugar" },

  // Registration notes
  "You only charge GST/HST once you're registered (required above $30,000 in sales over four quarters).": {
    fr: "Vous facturez la TPS/TVH seulement une fois inscrit (obligatoire au-delà de 30 000 $ de ventes sur quatre trimestres).",
    es: "Solo cobras GST/HST cuando estás registrado (obligatorio a partir de $30,000 en ventas en cuatro trimestres).",
  },
  "You only charge GST/HST once you're registered (required above $30,000 in sales over four quarters). QST registration follows the same $30,000 rule.": {
    fr: "Vous facturez la TPS et la TVQ seulement une fois inscrit (obligatoire au-delà de 30 000 $ de ventes sur quatre trimestres, pour chacune).",
    es: "Solo cobras GST y QST cuando estás registrado (obligatorio a partir de $30,000 en ventas en cuatro trimestres, para cada uno).",
  },
  "You only charge VAT once you're VAT-registered (required above £90,000 in taxable sales a year).": {
    fr: "Vous facturez la TVA seulement une fois immatriculé (obligatoire au-delà de 90 000 £ de ventes taxables par année).",
    es: "Solo cobras IVA (VAT) cuando estás registrado (obligatorio a partir de £90,000 en ventas gravables al año).",
  },
  "You only charge VAT once you're registered (required above the services threshold).": {
    fr: "Vous facturez la TVA seulement une fois immatriculé (obligatoire au-delà du seuil pour les services).",
    es: "Solo cobras IVA (VAT) cuando estás registrado (obligatorio a partir del límite para servicios).",
  },
  "You only charge GST once you're registered (required above $75,000 in turnover a year).": {
    fr: "Vous facturez la GST seulement une fois inscrit (obligatoire au-delà de 75 000 $ de chiffre d’affaires par année).",
    es: "Solo cobras GST cuando estás registrado (obligatorio a partir de $75,000 de facturación al año).",
  },
  "You only charge GST once you're registered (required above $60,000 in sales a year).": {
    fr: "Vous facturez la GST seulement une fois inscrit (obligatoire au-delà de 60 000 $ de ventes par année).",
    es: "Solo cobras GST cuando estás registrado (obligatorio a partir de $60,000 en ventas al año).",
  },
  "You only charge VAT once you're a registered vendor (required above R1 million in sales a year).": {
    fr: "Vous facturez la TVA seulement une fois inscrit (obligatoire au-delà de 1 million de rands de ventes par année).",
    es: "Solo cobras IVA (VAT) cuando estás registrado (obligatorio a partir de R1 millón en ventas al año).",
  },
  "Pet grooming is taxed in only some states and cities. If you charge sales tax, enter your state + local rate.": {
    fr: "Le toilettage est taxé seulement dans certains États et certaines villes. Si vous facturez une taxe de vente, entrez le taux de l’État + le taux local.",
    es: "La estética canina solo paga impuesto en algunos estados y ciudades. Si cobras impuesto sobre ventas, escribe la tasa estatal + local.",
  },
  "In the northern and southern border regions the IVA rate can be 8%: change it here if that's you.": {
    fr: "Dans les régions frontalières du nord et du sud, le taux d’IVA peut être de 8 % : modifiez-le ici si c’est votre cas.",
    es: "En la región fronteriza norte y sur la tasa de IVA puede ser del 8%: cámbiala aquí si es tu caso.",
  },
  "IVU: 10.5% state + 1% municipal, usually added on top of the price.": {
    fr: "IVU : 10,5 % de l’État + 1 % municipal, habituellement ajouté au prix.",
    es: "IVU: 10.5% estatal + 1% municipal, normalmente se suma al precio.",
  },
  "You only charge IVA if you're responsible for IVA (small businesses under the threshold usually aren't).": {
    fr: "Vous facturez l’IVA seulement si vous y êtes assujetti (les petites entreprises sous le seuil ne le sont généralement pas).",
    es: "Solo cobras IVA si eres responsable de IVA (los negocios pequeños por debajo del tope normalmente no lo son).",
  },
  "Monotributo taxpayers don't charge IVA: set the rate to 0% if that's you.": {
    fr: "Les contribuables au Monotributo ne facturent pas l’IVA : mettez le taux à 0 % si c’est votre cas.",
    es: "Si estás en el Monotributo no cobras IVA: pon la tasa en 0% si es tu caso.",
  },
  "Under the VAT exemption for small businesses (franchise en base), you don't charge VAT: set the rate to 0%.": {
    fr: "En franchise en base de TVA, vous ne facturez pas la TVA : mettez le taux à 0 %.",
    es: "Con la franquicia del IVA para pequeños negocios (franchise en base) no cobras IVA: pon la tasa en 0%.",
  },
  "Enter the sales tax or VAT rate you charge, if any.": {
    fr: "Entrez le taux de taxe de vente ou de TVA que vous facturez, s’il y a lieu.",
    es: "Escribe la tasa de impuesto sobre ventas o IVA que cobras, si aplica.",
  },

  // Year-end pack
  "📁 Year-end pack for your accountant": { fr: "📁 Dossier de fin d’année pour votre comptable", es: "📁 Paquete de fin de año para tu contador" },
  "One file with the whole year: income by category, team pay, expenses by category, profit, sales tax and distance driven, plus month by month. Opens in Excel, Numbers or Google Sheets.": {
    fr: "Un seul fichier avec toute l’année : revenus par catégorie, paie de l’équipe, dépenses par catégorie, profit, taxes de vente et distance parcourue, plus le détail mois par mois. S’ouvre dans Excel, Numbers ou Google Sheets.",
    es: "Un solo archivo con todo el año: ingresos por categoría, pago del equipo, gastos por categoría, utilidad, impuestos sobre ventas y distancia recorrida, además del detalle mes por mes. Se abre en Excel, Numbers o Google Sheets.",
  },
  Year: { fr: "Année", es: "Año" },
  "Preparing…": { fr: "Préparation…", es: "Preparando…" },
  "Couldn't build the year-end pack. Please try again.": { fr: "Impossible de préparer le dossier de fin d’année. Veuillez réessayer.", es: "No se pudo preparar el paquete de fin de año. Inténtalo de nuevo." },
  "Choose a year.": { fr: "Choisissez une année.", es: "Elige un año." },
  "Your {year} in numbers, ready for your accountant.": { fr: "Votre année {year} en chiffres, prête pour votre comptable.", es: "Tu {year} en números, listo para tu contador." },
  "{business}: your {year} in numbers": { fr: "{business} : votre année {year} en chiffres", es: "{business}: tu {year} en números" },
  "Happy New Year! Here's what {business} did in {year}, from your bookings in SimpleBookMe.": {
    fr: "Bonne année! Voici ce que {business} a accompli en {year}, d’après vos réservations dans SimpleBookMe.",
    es: "¡Feliz año nuevo! Esto es lo que logró {business} en {year}, según tus citas en SimpleBookMe.",
  },
  "Set aside for taxes ({n}%)": { fr: "À mettre de côté pour l’impôt ({n} %)", es: "Apartar para impuestos ({n}%)" },
  "Distance driven": { fr: "Distance parcourue", es: "Distancia recorrida" },
  "Open **💰 Earnings → Year-end pack** in your editor to download the full summary for your accountant: income, expenses by category, team pay, sales tax and month by month.": {
    fr: "Ouvrez **💰 Revenus → Dossier de fin d’année** dans votre éditeur pour télécharger le résumé complet pour votre comptable : revenus, dépenses par catégorie, paie de l’équipe, taxes de vente et détail mois par mois.",
    es: "Abre **💰 Ganancias → Paquete de fin de año** en tu editor para descargar el resumen completo para tu contador: ingresos, gastos por categoría, pago del equipo, impuestos y el detalle mes por mes.",
  },
  "Ready for tax time": { fr: "Prêt pour les impôts", es: "Listo para los impuestos" },
  "Open my earnings": { fr: "Ouvrir mes revenus", es: "Abrir mis ganancias" },
  "Tip: add your expenses (products, fuel, rent…) in Earnings to see your real profit.": {
    fr: "Astuce : ajoutez vos dépenses (produits, essence, loyer…) dans Revenus pour voir votre vrai profit.",
    es: "Consejo: agrega tus gastos (productos, gasolina, renta…) en Ganancias para ver tu utilidad real.",
  },
  "These numbers come from your bookings and what you entered. Check them with your accountant.": {
    fr: "Ces chiffres proviennent de vos réservations et de ce que vous avez entré. Validez-les avec votre comptable.",
    es: "Estos números salen de tus citas y de lo que registraste. Revísalos con tu contador.",
  },
  "Your {year} in numbers – {business}": { fr: "Votre année {year} en chiffres – {business}", es: "Tu {year} en números – {business}" },
  "You're receiving this because you use SimpleBookMe Pro for {business}.": {
    fr: "Vous recevez ce courriel parce que vous utilisez SimpleBookMe Pro pour {business}.",
    es: "Recibes este correo porque usas SimpleBookMe Pro para {business}.",
  },

  // Services: the same service offered with one groomer only
  "Only {name} can be booked for this service.": { fr: "Seul {name} peut être réservé pour ce service.", es: "Solo se puede agendar con {name} para este servicio." },
  "this groomer": { fr: "ce toiletteur", es: "este groomer" },
  "The groomer for this service was removed, so clients don't see it.": {
    fr: "Le toiletteur de ce service a été retiré : les clients ne le voient plus.",
    es: "El groomer de este servicio fue eliminado, así que los clientes ya no lo ven.",
  },
  "Offer to every groomer": { fr: "Offrir avec tous les toiletteurs", es: "Ofrecer con todos los groomers" },
  "👤 Same service with one groomer:": { fr: "👤 Même service avec un seul toiletteur :", es: "👤 Mismo servicio con un solo groomer:" },
  "There's already a service called “{label}”.": { fr: "Il y a déjà un service appelé « {label} ».", es: "Ya hay un servicio llamado “{label}”." },
  "Choose a groomer…": { fr: "Choisir un toiletteur…", es: "Elegir un groomer…" },
  "Adds a copy clients can book only with them, e.g. at a sale price.": {
    fr: "Ajoute une copie que les clients peuvent réserver seulement avec cette personne, par exemple à prix réduit.",
    es: "Agrega una copia que los clientes solo pueden agendar con esa persona, por ejemplo con descuento.",
  },

  // Team tab: hours entered by hand, hourly pay
  "⏱ Hours worked": { fr: "⏱ Heures travaillées", es: "⏱ Horas trabajadas" },
  "For groomers paid by the hour: add the hours they worked, and their hourly pay shows in Earnings and the payroll CSV. Every change you make is kept.": {
    fr: "Pour les toiletteurs payés à l’heure : ajoutez les heures travaillées, et leur paie horaire apparaît dans Revenus et dans le CSV de paie. Chaque modification est conservée.",
    es: "Para groomers que cobran por hora: agrega las horas que trabajaron y su pago por hora aparece en Ganancias y en el CSV de nómina. Cada cambio queda guardado.",
  },
  "+ Add hours": { fr: "+ Ajouter des heures", es: "+ Agregar horas" },
  "Add hours": { fr: "Ajouter des heures", es: "Agregar horas" },
  "End date": { fr: "Date de fin", es: "Fecha de fin" },
  End: { fr: "Fin", es: "Fin" },
  "e.g. Covered Saturday": { fr: "ex. A remplacé samedi", es: "ej. Cubrió el sábado" },
  "Optional. Paid on the hours you add under Hours worked, on top of any commission. Leave empty for commission only.": {
    fr: "Facultatif. Payé sur les heures que vous ajoutez dans Heures travaillées, en plus de toute commission. Laissez vide pour la commission seulement.",
    es: "Opcional. Se paga por las horas que agregas en Horas trabajadas, además de cualquier comisión. Déjalo vacío si solo paga comisión.",
  },
  "1 service": { fr: "1 service", es: "1 servicio" },
  "{n} services": { fr: "{n} services", es: "{n} servicios" },
  "Hours are the ones you added under Hours worked; “To pay” includes hourly pay.": {
    fr: "Les heures sont celles ajoutées dans Heures travaillées; « À payer » inclut la paie horaire.",
    es: "Las horas son las que agregaste en Horas trabajadas; “A pagar” incluye el pago por hora.",
  },
};
