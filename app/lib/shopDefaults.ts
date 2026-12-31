import type { CustomerConfig } from "./customerConfig";
import type { ShopConfig, ShopItem } from "./shop";
import { clientLanguage, type ClientLanguage } from "./i18n";
import { currencySymbol } from "./servicePrice";

/*
 * Starter products for a new shop (pet grooming): filled in when the groomer
 * ticks "Shop" and has no products yet. The same five as the demo site
 * (seawallsuds), in the site's client language, priced in its currency,
 * with photos from simplebookme.com/images/pet/shop/ (full https addresses, so they also show in emails). The groomer edits or deletes
 * them like any product. Cat-only sites skip the dog-only items.
 * Pure, safe in the browser.
 */

type Key = "shampoo" | "bandana" | "brush" | "balm" | "chews";
type Texts = { title: string; intro: (business: string) => string; items: Record<Key, { name: string; description: string }> };

/* Prices in US / Canadian dollars, euros or pounds. Other currencies: scaled below. */
const BASE: Record<Key, number> = { shampoo: 22, bandana: 14, brush: 28, balm: 16, chews: 18 };
const DOG_ONLY: Key[] = ["bandana", "chews"];
const IMAGE: Record<Key, string> = {
  shampoo: "https://simplebookme.com/images/pet/shop/shampoo.webp",
  bandana: "https://simplebookme.com/images/pet/shop/bandana.webp",
  brush: "https://simplebookme.com/images/pet/shop/brush.webp",
  balm: "https://simplebookme.com/images/pet/shop/balm.webp",
  chews: "https://simplebookme.com/images/pet/shop/dental-chews.webp",
};

const TEXTS: Record<ClientLanguage, Texts> = {
  en: {
    title: "Accessories",
    intro: (b) => `Products ${b} uses and loves. Add them to your next groom and we'll have them ready for you.`,
    items: {
      shampoo: {
        name: "Oatmeal & Aloe Soothing Shampoo",
        description:
          "The same gentle shampoo we use on your pet. Soap-free oatmeal and aloe calm itchy, dry skin and leave coats soft. Safe for puppies and sensitive skin. 500 ml, lasts about 8 baths.",
      },
      bandana: {
        name: "Signature Bandana",
        description:
          "Our signature bandana in soft, breathable cotton, the one your pup goes home wearing. Snap-on fit, machine washable. Sizes S, M and L (tell us your dog's name and we'll pick the size).",
      },
      brush: {
        name: "Self-Cleaning Slicker Brush",
        description:
          "Keeps long and curly coats tangle-free between grooms. Fine bent pins reach the undercoat, and one click pushes the hair off. A few minutes, three times a week, means fewer mats and a happier next groom.",
      },
      balm: {
        name: "Paw & Nose Balm",
        description:
          "All-natural shea butter and coconut oil balm for cracked paw pads and dry noses. Lick-safe, no fragrance. Great for winter salt, hot pavement and senior pets. 60 ml tin.",
      },
      chews: {
        name: "Dental Chews (Pack of 14)",
        description:
          "Two weeks of fresher breath between teeth brushings. Vet-formulated chews with a texture that helps scrub away plaque. Made without wheat, corn or artificial colours. For dogs over 10 lb.",
      },
    },
  },
  es: {
    title: "Accesorios",
    intro: (b) => `Productos que usamos y nos encantan en ${b}. Agrégalos a tu próxima cita y los tendremos listos para ti.`,
    items: {
      shampoo: {
        name: "Shampoo calmante de avena y aloe",
        description:
          "El mismo shampoo suave que usamos con tu mascota. La avena y el aloe, sin jabón, calman la piel seca y con comezón y dejan el pelo suave. Apto para cachorros y piel sensible. 500 ml, rinde unos 8 baños.",
      },
      bandana: {
        name: "Pañoleta de la casa",
        description:
          "Nuestra pañoleta de algodón suave y fresco, la misma con la que tu perro sale de su cita. Cierre de broche, lavable a máquina. Tallas S, M y L (dinos el nombre de tu perro y elegimos la talla).",
      },
      brush: {
        name: "Cepillo carda autolimpiable",
        description:
          "Mantiene sin nudos los pelajes largos y rizados entre citas. Sus púas finas llegan a la capa interna y con un clic se suelta el pelo. Unos minutos, tres veces por semana: menos nudos y una próxima cita más feliz.",
      },
      balm: {
        name: "Bálsamo para patas y nariz",
        description:
          "Bálsamo natural de manteca de karité y aceite de coco para almohadillas agrietadas y narices resecas. Seguro si lo lamen, sin fragancia. Ideal para el frío, el pavimento caliente y mascotas mayores. Lata de 60 ml.",
      },
      chews: {
        name: "Premios dentales (paquete de 14)",
        description:
          "Dos semanas de aliento más fresco entre cepillados. Formulados con veterinarios, con una textura que ayuda a quitar la placa. Sin trigo, maíz ni colorantes artificiales. Para perros de más de 5 kg.",
      },
    },
  },
  pt: {
    title: "Acessórios",
    intro: (b) => `Produtos que a equipe ${b} usa e adora. Adicione ao seu próximo banho e tosa e deixamos tudo pronto para você.`,
    items: {
      shampoo: {
        name: "Shampoo calmante de aveia e aloe",
        description:
          "O mesmo shampoo suave que usamos no seu pet. Aveia e aloe, sem sabão, acalmam a pele seca e com coceira e deixam o pelo macio. Seguro para filhotes e pele sensível. 500 ml, rende cerca de 8 banhos.",
      },
      bandana: {
        name: "Bandana exclusiva",
        description:
          "Nossa bandana exclusiva de algodão macio e respirável, a mesma com que seu cão sai do banho. Fecho de pressão, lavável na máquina. Tamanhos P, M e G (diga o nome do seu cachorro e escolhemos o tamanho).",
      },
      brush: {
        name: "Rasqueadeira autolimpante",
        description:
          "Mantém pelagens longas e cacheadas sem nós entre as tosas. Os pinos finos alcançam o subpelo e, com um clique, o pelo se solta. Alguns minutos, três vezes por semana: menos nós e uma próxima tosa mais tranquila.",
      },
      balm: {
        name: "Bálsamo para patas e focinho",
        description:
          "Bálsamo natural de manteiga de karité e óleo de coco para coxins rachados e focinhos ressecados. Seguro se lamber, sem perfume. Ótimo para o frio, o asfalto quente e pets idosos. Lata de 60 ml.",
      },
      chews: {
        name: "Petiscos dentais (pacote com 14)",
        description:
          "Duas semanas de hálito mais fresco entre as escovações. Fórmula veterinária com textura que ajuda a remover a placa. Sem trigo, milho ou corantes artificiais. Para cães acima de 5 kg.",
      },
    },
  },
  de: {
    title: "Zubehör",
    intro: (b) => `Produkte, die ${b} selbst verwendet und liebt. Legen Sie sie zu Ihrem nächsten Termin dazu, wir halten sie für Sie bereit.`,
    items: {
      shampoo: {
        name: "Beruhigendes Hafer-Aloe-Shampoo",
        description:
          "Das gleiche sanfte Shampoo, das wir bei Ihrem Tier verwenden. Seifenfreier Hafer und Aloe beruhigen juckende, trockene Haut und machen das Fell weich. Geeignet für Welpen und empfindliche Haut. 500 ml, reicht für etwa 8 Bäder.",
      },
      bandana: {
        name: "Unser Halstuch",
        description:
          "Unser Halstuch aus weicher, atmungsaktiver Baumwolle, mit dem Ihr Hund nach Hause geht. Druckknopfverschluss, waschmaschinenfest. Größen S, M und L (nennen Sie uns den Namen Ihres Hundes, wir wählen die Größe).",
      },
      brush: {
        name: "Selbstreinigende Zupfbürste",
        description:
          "Hält lange und lockige Felle zwischen den Terminen knotenfrei. Feine, gebogene Borsten erreichen die Unterwolle, ein Klick löst die Haare. Ein paar Minuten, dreimal pro Woche: weniger Verfilzungen und ein entspannterer nächster Termin.",
      },
      balm: {
        name: "Pfoten- und Nasenbalsam",
        description:
          "Natürlicher Balsam aus Sheabutter und Kokosöl für rissige Ballen und trockene Nasen. Unbedenklich beim Ablecken, ohne Duftstoffe. Ideal bei Streusalz, heißem Asphalt und für ältere Tiere. 60-ml-Dose.",
      },
      chews: {
        name: "Zahnpflege-Kausnacks (14 Stück)",
        description:
          "Zwei Wochen frischerer Atem zwischen dem Zähneputzen. Tierärztlich entwickelt, mit einer Struktur, die Zahnbelag abreibt. Ohne Weizen, Mais und künstliche Farbstoffe. Für Hunde ab 5 kg.",
      },
    },
  },
  fr: {
    title: "Accessoires",
    intro: (b) => `Des produits que ${b} utilise et adore. Ajoutez-les à votre prochain toilettage et nous les aurons prêts pour vous.`,
    items: {
      shampoo: {
        name: "Shampoing apaisant avoine et aloès",
        description:
          "Le même shampoing doux que nous utilisons pour votre animal. L'avoine et l'aloès, sans savon, apaisent la peau sèche qui démange et laissent le poil doux. Convient aux chiots et aux peaux sensibles. 500 ml, environ 8 bains.",
      },
      bandana: {
        name: "Bandana signature",
        description:
          "Notre bandana signature en coton doux et respirant, celui que votre chien porte en repartant. Attache à pression, lavable à la machine. Tailles P, M et G (dites-nous le nom de votre chien et nous choisirons la taille).",
      },
      brush: {
        name: "Brosse carde autonettoyante",
        description:
          "Garde les poils longs et bouclés sans nœuds entre les toilettages. Les fines dents courbées atteignent le sous-poil, et un clic libère les poils. Quelques minutes, trois fois par semaine : moins de nœuds et un prochain toilettage plus agréable.",
      },
      balm: {
        name: "Baume pour coussinets et truffe",
        description:
          "Baume naturel au beurre de karité et à l'huile de coco pour les coussinets craquelés et les truffes sèches. Sans danger s'il est léché, sans parfum. Idéal pour le sel d'hiver, l'asphalte chaud et les animaux âgés. Boîte de 60 ml.",
      },
      chews: {
        name: "Gâteries dentaires (paquet de 14)",
        description:
          "Deux semaines d'haleine plus fraîche entre les brossages. Formule vétérinaire dont la texture aide à enlever la plaque. Sans blé, maïs ni colorants artificiels. Pour chiens de plus de 5 kg (10 lb).",
      },
    },
  },
  ar: {
    title: "منتجاتنا",
    intro: (b) => `منتجات نستخدمها ونحبها في ${b}. أضفها إلى موعدك القادم وسنجهزها لك.`,
    items: {
      shampoo: {
        name: "شامبو مهدئ بالشوفان والألوفيرا",
        description:
          "نفس الشامبو اللطيف الذي نستخدمه لحيوانك الأليف. الشوفان والألوفيرا بدون صابون يهدئان الجلد الجاف والحكة ويتركان الفرو ناعمًا. آمن للجراء والبشرة الحساسة. 500 مل، يكفي نحو 8 حمامات.",
      },
      bandana: {
        name: "باندانا مميزة",
        description:
          "باندانا من القطن الناعم جيد التهوية، التي يخرج بها كلبك بعد موعده. إغلاق بالكبس، قابلة للغسل في الغسالة. مقاسات S وM وL (أخبرنا باسم كلبك ونختار المقاس).",
      },
      brush: {
        name: "فرشاة سليكر ذاتية التنظيف",
        description:
          "تحافظ على الفرو الطويل والمجعد خاليًا من التشابك بين المواعيد. أسنانها الدقيقة تصل إلى الفرو الداخلي، وبضغطة واحدة يسقط الشعر. بضع دقائق ثلاث مرات أسبوعيًا تعني تشابكًا أقل وموعدًا قادمًا أسهل.",
      },
      balm: {
        name: "بلسم للمخالب والأنف",
        description:
          "بلسم طبيعي بزبدة الشيا وزيت جوز الهند للوسائد المتشققة والأنوف الجافة. آمن إذا لعقه، بدون عطور. مثالي للأرصفة الساخنة والحيوانات الكبيرة في السن. علبة 60 مل.",
      },
      chews: {
        name: "مكافآت للعناية بالأسنان (14 قطعة)",
        description:
          "أسبوعان من نَفَس أنظف بين مرات تنظيف الأسنان. تركيبة بإشراف بيطري بملمس يساعد على إزالة الجير. بدون قمح أو ذرة أو ألوان صناعية. للكلاب فوق 5 كجم.",
      },
    },
  },
};

/* Mexico, Colombia and Chile also write prices with "$": scale to their pesos. */
const PESO_ZONES: [RegExp, number, number][] = [
  [/^America\/(Mexico_City|Monterrey|Merida|Cancun|Chihuahua|Hermosillo|Mazatlan|Tijuana|Matamoros|Ojinaga|Bahia_Banderas)$/, 18, 10],
  [/^America\/Bogota$/, 4000, 1000],
  [/^America\/(Santiago|Punta_Arenas)$/, 950, 1000],
];
/* Other currencies (symbol or code as the site writes it): rate from dollars, rounding step. */
const RATES: [RegExp, number, number][] = [
  [/AED|SAR|QAR|د\.إ|ر\.س|ر\.ق/, 4, 5],
  [/KWD|OMR|BHD|د\.ك|ر\.ع|د\.ب/, 0.35, 0.5],
  [/JOD|د\.أ/, 0.7, 0.5],
  [/EGP|ج\.م/, 50, 50],
  [/MAD|TND/, 10, 5],
  [/IQD/, 1300, 1000],
];

function amountFor(base: number, symbol: string, timeZone: string | undefined): number {
  const round = (n: number, step: number) => Math.max(step, Math.round(n / step) * step);
  if (symbol.trim() === "$") {
    const peso = PESO_ZONES.find(([re]) => re.test(timeZone ?? ""));
    if (peso) return round(base * peso[1], peso[2]);
    return base;
  }
  const rate = RATES.find(([re]) => re.test(symbol));
  return rate ? round(base * rate[1], rate[2]) : base;
}

/* A price written like the site's own: "$22" / "AED 90", or "22 $" / "22 €" when its services put the symbol after. */
function priceText(amount: number, symbol: string, after: boolean): string {
  const n = Number.isInteger(amount) ? String(amount) : amount.toFixed(amount < 10 ? 1 : 2);
  return after ? `${n} ${symbol.trim()}` : `${symbol}${n}`;
}

/* The site's services write the symbol after the number ("70 $", "45 €"); no prices yet: French and German do. */
function symbolAfter(customer: Pick<CustomerConfig, "pricing">, lang: ClientLanguage): boolean {
  const prices = [...(customer.pricing?.items ?? []).map((i) => i.price), ...(customer.pricing?.rows ?? []).map((r) => r.price)].filter(
    (p): p is string => typeof p === "string" && /\d/.test(p)
  );
  if (prices.length) return /\d\s*[$€£]\s*$/.test(prices[0].trim());
  return lang === "fr" || lang === "de";
}

export function defaultShop(customer: Pick<CustomerConfig, "templateId" | "businessName" | "pricing" | "mobile" | "timeZone"> & {
  clientLanguage?: unknown;
  petsGroomed?: "dogs" | "cats" | "both";
}): Pick<ShopConfig, "title" | "intro" | "items"> {
  const lang = clientLanguage(customer);
  const t = TEXTS[lang] ?? TEXTS.en;
  const symbol = currencySymbol(customer);
  const after = /[$€£]/.test(symbol) && symbolAfter(customer, lang);
  const business = customer.businessName?.trim() || "our salon";
  const keys = (Object.keys(BASE) as Key[]).filter((k) => customer.petsGroomed !== "cats" || !DOG_ONLY.includes(k));
  const items: ShopItem[] = keys.map((k) => ({
    id: `starter-${k}`,
    name: t.items[k].name,
    description: t.items[k].description,
    price: priceText(amountFor(BASE[k], symbol, customer.timeZone), symbol, after),
    imageUrl: IMAGE[k],
  }));
  return { title: t.title, intro: t.intro(business), items };
}
