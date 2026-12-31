import type { ClientLanguage } from "../languages";
import type { StarterTexts } from "./setupDefaults";

/*
 * Starting homepage headings and About text for a pet grooming SALON (the
 * groomer answered "No, clients come to me", or "Both"), in each client
 * language. No van, no "we come to you": those starter texts
 * (app/templates/pet/grooming.ts, setupDefaults.ts) are for mobile-only
 * groomers. app/setup/SetupClient.tsx picks one or the other.
 */
export const salonStarter: Record<ClientLanguage, Pick<StarterTexts, "landing" | "about">> = {
  en: {
    landing: {
      header1: "Gentle Grooming",
      header2: "for Dogs and Cats",
      subheader1: "Stress-free grooming in a calm, clean salon, one pet at a time.",
      subheader2: "Book your pet's next groom online in minutes",
    },
    about: {
      title: "One Groomer, One Pet, One Calm Salon",
      description:
        "Our salon is calm and quiet, so your pet never has to wait in a noisy room full of barking dogs. We groom one pet at a time with warm water, quiet dryers and plenty of treats, and have them ready for pick-up in about two hours. Seniors, anxious rescues and first-time puppies are always welcome.",
      highlights: ["One pet at a time, no cages", "Gentle, patient handling", "Hypoallergenic and oatmeal shampoos", "Calm, spotless salon"],
    },
  },
  es: {
    landing: {
      header1: "Grooming con cariño",
      header2: "para perros y gatos",
      subheader1: "Baño y corte sin estrés en un salón tranquilo y limpio, una mascota a la vez.",
      subheader2: "Reserva en línea el próximo arreglo de tu mascota en minutos",
    },
    about: {
      title: "Un groomer, una mascota, un salón tranquilo",
      description:
        "Nuestro salón es tranquilo y silencioso, para que tu mascota no tenga que esperar en un lugar ruidoso lleno de ladridos. Atendemos a una mascota a la vez, con agua tibia, secadores silenciosos y muchos premios, y en unas dos horas está lista para recogerla. Mascotas mayores, rescatadas nerviosas y cachorros primerizos siempre son bienvenidos.",
      highlights: ["Una mascota a la vez, sin jaulas", "Trato suave y paciente", "Champús hipoalergénicos y de avena", "Salón tranquilo y impecable"],
    },
  },
  pt: {
    landing: {
      header1: "Banho e tosa com carinho",
      header2: "para cães e gatos",
      subheader1: "Banho e tosa sem estresse em um espaço calmo e limpo, um pet por vez.",
      subheader2: "Agende on-line o próximo banho e tosa do seu pet em minutos",
    },
    about: {
      title: "Um groomer, um pet, um espaço tranquilo",
      description:
        "Nosso espaço é calmo e silencioso, para que seu pet não precise esperar em um lugar barulhento cheio de latidos. Atendemos um pet por vez, com água morna, secadores silenciosos e muitos petiscos, e em cerca de duas horas ele está pronto para ir para casa. Pets idosos, resgatados ansiosos e filhotes de primeira viagem são sempre bem-vindos.",
      highlights: ["Um pet por vez, sem gaiolas", "Manuseio gentil e paciente", "Shampoos hipoalergênicos e de aveia", "Espaço calmo e impecável"],
    },
  },
  de: {
    landing: {
      header1: "Sanfte Pflege",
      header2: "für Hund und Katze",
      subheader1: "Stressfreie Pflege in einem ruhigen, sauberen Salon, immer nur ein Tier.",
      subheader2: "Buchen Sie den nächsten Pflegetermin Ihres Tieres in wenigen Minuten online",
    },
    about: {
      title: "Ein Groomer, ein Tier, ein ruhiger Salon",
      description:
        "Unser Salon ist ruhig und leise, damit Ihr Tier nicht in einem lauten Raum voller bellender Hunde warten muss. Wir pflegen immer nur ein Tier, mit warmem Wasser, leisen Föhnen und vielen Leckerlis, und nach etwa zwei Stunden können Sie es abholen. Senioren, ängstliche Tierschutzhunde und Welpen beim ersten Mal sind immer willkommen.",
      highlights: ["Immer nur ein Tier, keine Boxen", "Sanfter, geduldiger Umgang", "Hypoallergene und Hafer-Shampoos", "Ruhiger, blitzsauberer Salon"],
    },
  },
  fr: {
    landing: {
      header1: "Un toilettage tout en douceur",
      header2: "pour chiens et chats",
      subheader1: "Toilettage sans stress dans un salon calme et propre, un animal à la fois.",
      subheader2: "Réservez en ligne le prochain toilettage de votre animal en quelques minutes",
    },
    about: {
      title: "Un toiletteur, un animal, un salon calme",
      description:
        "Notre salon est calme et silencieux, pour que votre animal n’ait pas à attendre dans une pièce bruyante pleine de jappements. Nous toilettons un seul animal à la fois, avec de l’eau tiède, des séchoirs silencieux et plein de gâteries, et il est prêt à repartir en environ deux heures. Les aînés, les animaux adoptés anxieux et les chiots pour une première fois sont toujours les bienvenus.",
      highlights: ["Un animal à la fois, sans cage", "Manipulation douce et patiente", "Shampoings hypoallergéniques et à l’avoine", "Salon calme et impeccable"],
    },
  },
  ar: {
    landing: {
      header1: "تجميل لطيف",
      header2: "للكلاب والقطط",
      subheader1: "استحمام وقص بدون توتر في صالون هادئ ونظيف، حيوان واحد في كل مرة.",
      subheader2: "احجز موعد التجميل القادم لحيوانك الأليف عبر الإنترنت في دقائق",
    },
    about: {
      title: "مصفف واحد، حيوان واحد، صالون هادئ",
      description:
        "صالوننا هادئ ومريح، حتى لا ينتظر حيوانك الأليف في مكان مزدحم مليء بالنباح. نعتني بحيوان واحد في كل مرة، بماء دافئ ومجففات هادئة والكثير من المكافآت، ويكون جاهزًا للاستلام خلال ساعتين تقريبًا. الحيوانات الكبيرة في السن والخائفة والجراء في أول زيارة مرحب بها دائمًا.",
      highlights: ["حيوان واحد في كل مرة، بدون أقفاص", "تعامل لطيف وصبور", "شامبو مضاد للحساسية وبالشوفان", "صالون هادئ ونظيف تمامًا"],
    },
  },
};
