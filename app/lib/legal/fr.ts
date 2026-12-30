import type { LegalDoc, LegalKind } from "./index";

const EMAIL = "support@simplebookme.com";

export const fr: Record<LegalKind, LegalDoc> = {
  terms: {
    title: "Conditions d'utilisation",
    description: "Les conditions d'utilisation de SimpleBookMe : votre compte, votre contenu et les données de vos clients, les forfaits et paiements, et nos responsabilités.",
    intro: [
      "Ces conditions s'appliquent lorsque vous utilisez SimpleBookMe : notre créateur de sites, nos outils de réservation, nos outils gratuits et les services connexes (le « Service »). SimpleBookMe est exploité par son fondateur depuis la Colombie-Britannique, au Canada (« SimpleBookMe », « nous »). En créant un site ou en utilisant le Service, vous acceptez ces conditions. Si vous l'utilisez pour une entreprise, vous les acceptez au nom de celle-ci.",
      "En cas de différence entre cette traduction et la version anglaise, la version anglaise prévaut, sauf si la loi applicable en exige autrement.",
    ],
    sections: [
      {
        h: "1. Le Service",
        p: [
          "SimpleBookMe permet aux entreprises de créer un site Web, de présenter leurs services et leurs prix, de recevoir des demandes de réservation et de gérer rendez-vous, clients, paiements, rappels et outils connexes. Certaines fonctionnalités dépendent de votre forfait. Les outils gratuits (calculateurs, codes QR, affiches, etc.) s'utilisent sans compte.",
        ],
      },
      {
        h: "2. Votre compte et votre lien de modification",
        list: [
          "Vous devez avoir au moins 18 ans et utiliser le Service pour une véritable activité professionnelle.",
          "Votre lien privé de modification fonctionne comme un mot de passe. Gardez-le en sécurité. Certaines données privées (comme vos clients) exigent aussi un code envoyé à votre courriel.",
          "Vous êtes responsable de ce qui se fait au moyen de votre lien et de garder votre courriel à jour.",
          "Si vous pensez qu'une autre personne a votre lien, écrivez-nous et nous vous aiderons à sécuriser votre compte.",
        ],
      },
      {
        h: "3. Votre contenu et les données de vos clients",
        p: [
          "Vous restez propriétaire de tout ce que vous ajoutez : textes, photos, prix et renseignements sur vos clients et leurs animaux. Vous nous permettez de les conserver, de les afficher et de les traiter uniquement dans la mesure nécessaire pour vous fournir le Service (par exemple, afficher votre site, envoyer vos courriels de réservation et vos rappels, et faire des sauvegardes).",
          "Vous êtes responsable de votre relation avec vos clients. Vous confirmez notamment avoir le droit de recueillir et d'utiliser leurs renseignements, les informer de l'usage que vous en faites (votre propre avis de confidentialité), obtenir leur consentement lorsque la loi l'exige (par exemple, avant de leur envoyer des textos) et offrir des services, prix et politiques conformes à la loi.",
          "Nous traitons les renseignements de vos clients pour votre compte, selon notre Politique de confidentialité. Nous ne les vendons pas et ne les utilisons pas pour leur faire de la publicité.",
        ],
      },
      {
        h: "4. Utilisation acceptable",
        p: ["Vous vous engagez à ne pas utiliser le Service pour :"],
        list: [
          "enfreindre une loi ou les droits d'autrui (y compris le droit d'auteur et la vie privée);",
          "envoyer des pourriels ou des messages non consentis;",
          "vous faire passer pour une autre personne ou entreprise, ou tromper des clients;",
          "téléverser des logiciels malveillants ou tenter d'accéder à des comptes ou données qui ne sont pas les vôtres;",
          "surcharger, extraire massivement ou perturber le Service, ou contourner ses limites.",
        ],
      },
      {
        h: "5. Forfaits, facturation et annulation",
        list: [
          "Les nouveaux sites profitent d'un départ gratuit (actuellement vos 100 premières réservations, pendant au plus 90 jours). Ensuite, la réservation en ligne est suspendue jusqu'au choix d'un forfait payant; votre site reste en ligne.",
          "Les forfaits payants (et les options comme les membres d'équipe supplémentaires) sont facturés mensuellement d'avance, en dollars américains ou canadiens, taxes en sus, par notre processeur de paiement Stripe. Les prix courants figurent sur notre page de tarifs.",
          "Vous pouvez annuler en tout temps dans Subscription (Abonnement). Votre forfait reste actif jusqu'à la fin de la période payée. Les mois partiels ne sont pas remboursés, sauf si la loi l'exige.",
          "Les changements de forfait ou de places d'équipe sont calculés au prorata par Stripe.",
          "Nous pouvons modifier nos prix. Nous vous aviserons au moins 30 jours avant qu'un changement touche votre forfait.",
        ],
      },
      {
        h: "6. Paiements de vos clients",
        p: [
          "Si vous acceptez des paiements par carte, des dépôts ou des pourboires, l'argent va dans votre propre compte Stripe, selon les conditions convenues entre vous et Stripe. SimpleBookMe n'est pas partie à ces paiements et ne détient pas vos fonds. Les remboursements, contestations et taxes sur ces paiements relèvent de vous.",
        ],
      },
      {
        h: "7. Courriels et textos",
        p: [
          "Nous envoyons des courriels de réservation et, selon votre forfait, des textos en votre nom. Des limites mensuelles s'appliquent. La livraison dépend des fournisseurs de courriel et de téléphonie; nous ne pouvons donc pas garantir que chaque message arrive, ni à temps.",
        ],
      },
      {
        h: "8. Disponibilité et sauvegardes",
        p: [
          "Nous travaillons à garder le Service disponible et vos données en sécurité, mais il est fourni « tel quel » et « selon sa disponibilité », sans garantie de fonctionnement ininterrompu ou sans erreur. Les sites de toilettage peuvent télécharger leurs données en tout temps (Account & data); nous vous recommandons de le faire régulièrement.",
        ],
      },
      {
        h: "9. Suppression du compte; suspension",
        list: [
          "Vous pouvez supprimer votre compte en tout temps dans votre éditeur (Account & data). Vous avez 7 jours pour changer d'avis; ensuite, votre site et ses données sont supprimés, comme le décrit notre Politique de confidentialité.",
          "Nous pouvons suspendre ou fermer un compte qui enfreint ces conditions, met d'autres personnes à risque ou demeure impayé. Lorsque c'est raisonnable, nous vous avertirons d'abord et vous permettrons de télécharger vos données.",
        ],
      },
      {
        h: "10. Limitation de responsabilité",
        p: [
          "Dans la mesure permise par la loi, SimpleBookMe n'est pas responsable des pertes indirectes (comme la perte de profits, de réservations ou de données), et notre responsabilité totale pour toute réclamation liée au Service est limitée au montant que vous nous avez payé au cours des 12 mois précédant la réclamation, ou à 100 $ CA si ce montant est plus élevé. Rien dans ces conditions ne limite une responsabilité que la loi ne permet pas de limiter.",
        ],
      },
      {
        h: "11. Indemnisation",
        p: [
          "Vous acceptez de couvrir les frais raisonnables de SimpleBookMe si une réclamation est faite contre nous en raison de votre contenu, de vos services, de votre usage des renseignements de vos clients ou d'un manquement à ces conditions.",
        ],
      },
      {
        h: "12. Modifications",
        p: [
          "Nous pouvons mettre à jour ces conditions. Si un changement est important, nous vous en informerons par courriel ou dans votre éditeur avant son entrée en vigueur. Continuer d'utiliser le Service par la suite signifie que vous acceptez les conditions mises à jour.",
        ],
      },
      {
        h: "13. Droit applicable",
        p: [
          "Ces conditions sont régies par les lois de la Colombie-Britannique et les lois fédérales du Canada qui s'y appliquent. Tout litige relève des tribunaux de la Colombie-Britannique, sauf si la loi de votre lieu de résidence vous donne le droit de vous adresser à vos tribunaux locaux.",
        ],
      },
      {
        h: "14. Nous joindre",
        p: [`Questions sur ces conditions : ${EMAIL}.`],
      },
    ],
  },

  privacy: {
    title: "Politique de confidentialité",
    description: "Les renseignements personnels que SimpleBookMe recueille, pourquoi, qui les traite, combien de temps nous les gardons et comment y accéder, les exporter ou les supprimer.",
    intro: [
      "Cette politique explique comment SimpleBookMe traite les renseignements personnels : ce que nous recueillons, pourquoi, qui nous aide à les traiter, combien de temps nous les conservons et vos choix. SimpleBookMe est exploité par son fondateur depuis la Colombie-Britannique, au Canada.",
      `La personne responsable de la protection des renseignements personnels est le fondateur de SimpleBookMe. Vous pouvez la joindre à ${EMAIL}.`,
      "En cas de différence entre cette traduction et la version anglaise, la version anglaise prévaut, sauf si la loi applicable en exige autrement.",
    ],
    sections: [
      {
        h: "1. Deux types de renseignements, deux rôles",
        list: [
          "Propriétaires d'entreprise (nos clients) : lorsque vous créez et gérez un site, nous sommes responsables de vos renseignements.",
          "Vos clients (par exemple, les propriétaires d'animaux qui réservent chez vous) : lorsqu'ils réservent sur votre site ou que vous les ajoutez, nous conservons et traitons leurs renseignements pour votre compte, selon vos instructions. Vous décidez de ce que vous recueillez et de l'usage que vous en faites, et vous en êtes responsable envers eux. Si un client nous écrit au sujet de ses données, nous le dirigerons vers vous et vous aiderons à répondre.",
        ],
      },
      {
        h: "2. Ce que nous recueillons",
        p: ["Au sujet des propriétaires d'entreprise :"],
        list: [
          "compte et site : nom de l'entreprise, courriel et téléphone, adresse ou zone desservie, logo, photos, services, prix, horaires et paramètres;",
          "membres d'équipe ajoutés : noms, photos, courriels, horaires et taux de commission;",
          "facturation : votre forfait, votre pays de facturation et l'état du paiement. Les numéros de carte sont traités par Stripe; nous ne les voyons ni ne les conservons;",
          "vos messages, et des renseignements techniques comme l'adresse IP, le navigateur et les journaux, utilisés pour la sécurité et pour corriger des problèmes.",
        ],
      },
      {
        h: "",
        p: ["Au sujet de vos clients (conservés pour vous) :"],
        list: [
          "nom, courriel, téléphone et, pour les visites à domicile, adresse et emplacement approximatif;",
          "détails sur l'animal fournis par vous ou par eux : nom, espèce, race, taille, pelage, préférences, vaccins, santé, comportement et notes de soins;",
          "historique des réservations, messages, bulletins de toilettage, factures, paiements et pourboires, liste d'attente et historique des textos;",
          "consentements donnés, comme l'acceptation de votre politique de toilettage ou la demande de rappels par texto.",
        ],
      },
      {
        h: "3. Pourquoi nous les utilisons",
        list: [
          "faire fonctionner le Service : afficher votre site, prendre les réservations et envoyer confirmations, rappels, factures et autres messages en votre nom;",
          "facturer votre forfait et vous offrir du soutien;",
          "assurer la sécurité du Service, prévenir les abus et corriger les problèmes;",
          "améliorer le Service à l'aide de statistiques agrégées et non identifiantes;",
          "envoyer aux propriétaires d'entreprise des avis importants sur leur compte et, à l'occasion, des nouvelles du produit. Vous pouvez refuser les nouvelles en tout temps.",
        ],
        p: ["Nous ne vendons pas de renseignements personnels et n'utilisons pas les renseignements de vos clients pour leur faire de la publicité."],
      },
      {
        h: "4. Témoins et statistiques",
        list: [
          "Sur les pages de SimpleBookMe (par exemple, notre accueil et nos tarifs), nous utilisons la balise Google Ads pour mesurer si nos publicités mènent à des inscriptions. Elle peut déposer des témoins. Elle n'est pas chargée sur votre site destiné à vos clients ni sur les pages privées comme votre éditeur.",
          "Nous utilisons Vercel Web Analytics et Speed Insights pour des statistiques agrégées de visites et de performance, sans témoins.",
          "Votre navigateur peut garder de petits éléments localement (par exemple, une configuration non terminée ou le toiletteur choisi) pour que les pages fonctionnent comme prévu.",
        ],
      },
      {
        h: "5. Qui traite les données pour nous",
        p: ["Nous faisons appel à des fournisseurs de confiance, qui traitent les données uniquement pour nous fournir leur service :"],
        list: [
          "Supabase : base de données et stockage des photos;",
          "Vercel : hébergement du site;",
          "Resend : envoi des courriels;",
          "Twilio : envoi et réception des textos;",
          "Stripe : facturation des forfaits, et paiements par carte aux entreprises qui connectent leur propre compte Stripe;",
          "Google : mesure publicitaire sur nos propres pages;",
          "services OpenStreetMap (Nominatim, Photon et tuiles de carte) : recherche d'adresses et affichage de cartes.",
        ],
      },
      {
        h: "",
        p: [
          "Certains de ces fournisseurs conservent ou traitent des renseignements à l'extérieur du Canada et du Québec, notamment aux États-Unis, où ils peuvent être soumis aux lois de ce pays. Nous choisissons des fournisseurs aux pratiques de sécurité solides.",
        ],
      },
      {
        h: "6. Durée de conservation",
        list: [
          "Tant que votre compte est ouvert, nous conservons les données de votre site pour que le Service fonctionne.",
          "Lorsque vous supprimez votre compte, vous avez 7 jours pour changer d'avis. Ensuite, votre site, vos réservations, clients, animaux, photos et paramètres sont supprimés de notre base de données et de notre stockage. Les copies de sauvegarde sont écrasées dans les 30 jours.",
          "Stripe conserve ses propres dossiers de facturation et de paiement comme l'exige la loi. Les courriels et textos déjà livrés restent dans la boîte des destinataires.",
          "Les journaux de sécurité sont conservés pour une durée limitée.",
        ],
      },
      {
        h: "7. Sécurité",
        p: [
          "Les données sont chiffrées en transit (HTTPS). Seuls nos serveurs peuvent lire la base de données : les parties publiques de notre site n'y ont pas accès. Les pages privées exigent votre lien privé, et les données des clients exigent aussi un code envoyé à votre courriel. Aucun système n'est parfaitement sûr; si un incident présente un risque de préjudice grave, nous vous aviserons, ainsi que les autorités, comme l'exige la loi.",
        ],
      },
      {
        h: "8. Vos droits et choix",
        list: [
          `Accès et rectification : consultez et modifiez vos renseignements dans votre éditeur, ou écrivez-nous à ${EMAIL}.`,
          "Exportation : les sites de toilettage peuvent télécharger toutes leurs données en fichiers CSV (Account & data → Download my data).",
          "Suppression : supprimez votre compte dans Account & data, ou demandez-le-nous.",
          "Retrait du consentement : vous pouvez cesser les courriels facultatifs en tout temps; certains traitements sont nécessaires au Service.",
          "Vos clients : ils peuvent vous demander, à vous l'entreprise, d'accéder à leurs renseignements, de les corriger ou de les supprimer. Vous pouvez le faire dans Clients, et nous vous aiderons au besoin.",
        ],
        p: [
          "Nous répondons aux demandes dans un délai de 30 jours. Si vous n'êtes pas satisfait, vous pouvez vous adresser au Commissariat à l'information et à la protection de la vie privée de la Colombie-Britannique, au Commissariat à la protection de la vie privée du Canada ou, au Québec, à la Commission d'accès à l'information.",
        ],
      },
      {
        h: "9. Enfants",
        p: ["Le Service s'adresse aux entreprises et non aux enfants. Nous ne recueillons pas sciemment de renseignements sur des enfants de moins de 16 ans, sauf ceux qu'une entreprise saisit pour ses propres clients."],
      },
      {
        h: "10. Modifications",
        p: ["Nous pouvons mettre à jour cette politique. Si un changement est important, nous en informerons les propriétaires d'entreprise par courriel ou dans l'éditeur avant son application. La date en haut indique la version la plus récente."],
      },
      {
        h: "11. Nous joindre",
        p: [`Questions ou demandes sur la confidentialité : ${EMAIL}.`],
      },
    ],
  },

  security: {
    title: "Divulgation responsable",
    description: "Comment signaler une vulnérabilité de sécurité dans SimpleBookMe, ce qui est visé, et notre engagement envers la recherche de bonne foi.",
    intro: [
      `La sécurité des données de nos clients et de leurs propres clients nous tient à cœur. Si vous croyez avoir trouvé une vulnérabilité dans SimpleBookMe, écrivez-nous à ${EMAIL} en indiquant « Sécurité » dans l'objet. Merci de votre aide.`,
    ],
    sections: [
      {
        h: "Comment signaler",
        list: [
          "Décrivez le problème, son emplacement (URL ou fonctionnalité) et les étapes pour le reproduire. Des captures d'écran ou une courte vidéo aident.",
          "Indiquez l'impact que vous estimez.",
          "Précisez comment vous joindre et si vous souhaitez être remercié publiquement.",
        ],
      },
      {
        h: "Notre engagement",
        list: [
          "Confirmer la réception de votre signalement dans les 3 jours ouvrables.",
          "Enquêter, vous tenir informé et corriger les problèmes confirmés aussi vite que possible selon leur gravité.",
          "Vous aviser de la correction et vous remercier publiquement si vous le souhaitez.",
        ],
      },
      {
        h: "Nous vous demandons",
        list: [
          "De tester uniquement sur un site que vous avez créé vous-même. N'accédez jamais aux données d'autrui, ne les modifiez ni ne les supprimez au-delà du strict minimum pour démontrer le problème. Si vous atteignez les données de quelqu'un d'autre, arrêtez et prévenez-nous.",
          "De ne pas faire de tests de déni de service, d'envoi de pourriels, d'ingénierie sociale ni d'attaques physiques.",
          "De nous laisser un délai raisonnable pour corriger (jusqu'à 90 jours) avant de publier des détails.",
        ],
      },
      {
        h: "Protection de la recherche de bonne foi",
        p: ["Si vous agissez de bonne foi et respectez cette politique, nous n'intenterons aucune poursuite contre vous et ne demanderons à personne de le faire; nous considérerons votre recherche comme autorisée."],
      },
      {
        h: "Hors du champ d'application",
        list: [
          "les rapports de scanneurs automatiques sans impact démontré;",
          "les en-têtes de sécurité manquants, les réglages SPF/DKIM/DMARC ou les suggestions de bonnes pratiques sans risque réel;",
          "le détournement de clic sur des pages sans action sensible, le self-XSS ou le CSRF de déconnexion;",
          "l'absence de limitation de débit sur des actions non sensibles;",
          "les problèmes dans les services tiers que nous utilisons (signalez-les directement à ces services);",
          "les liens de partage publics qu'une entreprise envoie volontairement à ses clients (par exemple, les profils d'animaux), sauf si vous démontrez une façon de les deviner ou d'en abuser.",
        ],
      },
      {
        h: "Récompenses",
        p: ["Nous sommes une petite entreprise et n'offrons pas de prime aux bogues pour le moment, mais nous vous serons reconnaissants et heureux de vous remercier publiquement."],
      },
    ],
  },
};
