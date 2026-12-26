import type { ClientLanguage } from "../languages";

/*
 * Starting content of a new pet grooming site in its client language
 * (app/setup/SetupClient.tsx): homepage headings, About text and the
 * starter services (app/templates/pet/grooming.ts), matched by their
 * English names. The groomer edits all of it in setup and the editor.
 * English: the template itself (nothing here).
 */

export type StarterTexts = {
  landing: { header1: string; header2: string; subheader1: string; subheader2: string };
  about: { title: string; description: string; highlights: string[] };
  from: string; // price prefix, e.g. "Desde"
  services: Record<string, { name: string; description: string }>;
};

export const setupDefaults: Record<Exclude<ClientLanguage, "en">, StarterTexts> = {
  es: {
    landing: {
      header1: "Grooming a domicilio",
      header2: "que va hasta tu casa",
      subheader1: "Baño y corte para perros y gatos, sin estrés, en nuestra camioneta equipada, en la puerta de tu casa.",
      subheader2: "Reserva en línea el próximo arreglo de tu mascota en minutos",
    },
    about: {
      title: "Un groomer, una mascota, una camioneta tranquila",
      description:
        "Llevamos la peluquería canina a la puerta de tu casa, para que tu mascota no tenga que esperar en un salón ruidoso ni en una jaula. Atendemos a una mascota a la vez, con agua tibia, secadores silenciosos y muchos premios, y en unas dos horas vuelve a casa. Mascotas mayores, rescatadas nerviosas y cachorros primerizos siempre son bienvenidos.",
      highlights: ["Una mascota a la vez, sin jaulas", "Trato suave y paciente", "Champús hipoalergénicos y de avena", "Camioneta con agua y electricidad propias"],
    },
    from: "Desde",
    services: {
      "Full Groom: Small Dogs": { name: "Baño y corte: perros pequeños", description: "Baño, secado, corte completo, uñas, oídos y zona íntima, para perros de hasta 11 kg." },
      "Full Groom: Medium & Large Dogs": { name: "Baño y corte: perros medianos y grandes", description: "Todo lo de nuestro baño y corte para perros de más de 11 kg. Los doodles y pelajes densos pueden necesitar más tiempo." },
      "Bath & Tidy": { name: "Baño y arreglo", description: "Champú, secado, cepillado, uñas, oídos y arreglo de cara, patas y zona íntima. Sin corte completo." },
      "Cat Groom": { name: "Grooming para gatos", description: "Baño suave y secado, o corte león para pelajes con nudos. Tranquilo, silencioso y con herramientas solo para gatos." },
      "Puppy's First Groom": { name: "Primer grooming del cachorro", description: "Para cachorros de menos de 6 meses: un baño corto y feliz, uñas y arreglo de cara para ganar confianza." },
      "De-shedding Treatment": { name: "Tratamiento contra la muda", description: "Rastrillo de subpelo y champú especial para quitar el pelo suelto. Ideal para huskies, labradores y pastores." },
      "Nail Trim & File": { name: "Corte y limado de uñas", description: "Corte rápido y limado suave. Agrégalo a cualquier servicio o resérvalo solo." },
      "Spa Day Package": { name: "Paquete día de spa", description: "Nuestro favorito entre cortes: baño profundo, tratamiento contra la muda y uñas suaves." },
      "Bath & Brush": { name: "Baño y cepillado", description: "Champú, secado y cepillado a fondo. Sin corte." },
      "Hand Stripping": { name: "Stripping a mano", description: "Pelo arrancado a mano para razas de pelo duro como terriers y schnauzers. Mantiene la textura y el color naturales." },
      "Medicated Bath": { name: "Baño medicado", description: "Champú medicado suave para piel con picazón o sensible, según indique tu veterinario." },
      "Flea & Tick Bath": { name: "Baño antipulgas y garrapatas", description: "Champú contra pulgas y garrapatas con una revisión cuidadosa del pelo y la piel." },
      "Cat Lion Cut": { name: "Corte león para gatos", description: "Corte corto en el cuerpo con melena, botas y punta de la cola. Ideal para pelajes largos o con nudos." },
      Dematting: { name: "Desenredado", description: "Retiramos con cuidado nudos y enredos para que el pelo vuelva a crecer en lugar de raparlo." },
      "Nail Grinding": { name: "Limado de uñas con lima eléctrica", description: "Uñas suaves y redondeadas con una lima silenciosa. Sin bordes filosos." },
      "Paw Pad & Sanitary Trim": { name: "Almohadillas y zona íntima", description: "Arreglo de almohadillas y zona íntima para patas más limpias y seguras." },
      "Teeth Brushing": { name: "Cepillado de dientes", description: "Pasta dental para mascotas, para un aliento más fresco entre visitas al veterinario." },
      "Ear Cleaning": { name: "Limpieza de oídos", description: "Limpieza suave de oídos y revisión rápida de enrojecimiento u olor." },
      "Blueberry Facial": { name: "Facial de arándanos", description: "Limpieza facial suave con arándanos que ilumina la cara y ayuda con las manchas de lágrimas." },
      "Anal Gland Expression": { name: "Vaciado de glándulas anales", description: "Vaciado externo de glándulas para que tu mascota esté cómoda." },
    },
  },
  pt: {
    landing: {
      header1: "Banho e tosa",
      header2: "que vai até você",
      subheader1: "Banho e tosa sem estresse para cães e gatos, na nossa van equipada, na porta da sua casa.",
      subheader2: "Agende on-line o próximo banho e tosa do seu pet em minutos",
    },
    about: {
      title: "Um groomer, um pet, uma van tranquila",
      description:
        "Levamos o pet shop até a sua porta, para que seu pet não precise esperar em um salão barulhento nem em uma gaiola. Atendemos um pet por vez, com água morna, secadores silenciosos e muitos petiscos, e em cerca de duas horas ele já está de volta em casa. Pets idosos, resgatados ansiosos e filhotes de primeira viagem são sempre bem-vindos.",
      highlights: ["Um pet por vez, sem gaiolas", "Manuseio gentil e paciente", "Shampoos hipoalergênicos e de aveia", "Van com água e energia próprias"],
    },
    from: "A partir de",
    services: {
      "Full Groom: Small Dogs": { name: "Banho e tosa: cães pequenos", description: "Banho, secagem, tosa completa, unhas, ouvidos e tosa higiênica, para cães de até 11 kg." },
      "Full Groom: Medium & Large Dogs": { name: "Banho e tosa: cães médios e grandes", description: "Tudo do nosso banho e tosa para cães acima de 11 kg. Doodles e pelagens densas podem levar mais tempo." },
      "Bath & Tidy": { name: "Banho e acabamento", description: "Shampoo, secagem, escovação, unhas, ouvidos e acabamento de rosto, patas e área higiênica. Sem tosa completa." },
      "Cat Groom": { name: "Banho e tosa para gatos", description: "Banho suave e secagem, ou tosa leão para pelagens com nós. Calmo, silencioso e com ferramentas só para gatos." },
      "Puppy's First Groom": { name: "Primeiro banho do filhote", description: "Para filhotes de até 6 meses: um banho curto e feliz, unhas e acabamento no rosto para ganhar confiança." },
      "De-shedding Treatment": { name: "Tratamento contra queda de pelos", description: "Rastelo de subpelo e shampoo especial para remover o pelo solto. Ótimo para huskies, labradores e pastores." },
      "Nail Trim & File": { name: "Corte e lixa de unhas", description: "Corte rápido e lixa suave. Adicione a qualquer serviço ou agende sozinho." },
      "Spa Day Package": { name: "Pacote dia de spa", description: "Nosso favorito entre as tosas: banho profundo, tratamento contra queda de pelos e unhas lixadas." },
      "Bath & Brush": { name: "Banho e escovação", description: "Shampoo, secagem e escovação completa. Sem tosa." },
      "Hand Stripping": { name: "Stripping manual", description: "Pelo removido à mão para raças de pelo duro, como terriers e schnauzers. Mantém a textura e a cor naturais." },
      "Medicated Bath": { name: "Banho medicamentoso", description: "Shampoo medicamentoso suave para pele com coceira ou sensível, conforme orientação do veterinário." },
      "Flea & Tick Bath": { name: "Banho antipulgas e carrapatos", description: "Shampoo contra pulgas e carrapatos com uma verificação cuidadosa da pelagem e da pele." },
      "Cat Lion Cut": { name: "Tosa leão para gatos", description: "Tosa curta no corpo com juba, botinhas e pontinha do rabo. Ótima para pelagens longas ou com nós." },
      Dematting: { name: "Desembaraço", description: "Remoção cuidadosa de nós e embaraços, para a pelagem crescer em vez de ser raspada." },
      "Nail Grinding": { name: "Lixamento de unhas", description: "Unhas lisas e arredondadas com uma lixa silenciosa. Sem pontas afiadas." },
      "Paw Pad & Sanitary Trim": { name: "Patinhas e tosa higiênica", description: "Acabamento das almofadinhas e da área higiênica para patas mais limpas e seguras." },
      "Teeth Brushing": { name: "Escovação de dentes", description: "Creme dental próprio para pets, para um hálito mais fresco entre as visitas ao veterinário." },
      "Ear Cleaning": { name: "Limpeza de ouvidos", description: "Limpeza suave dos ouvidos e verificação rápida de vermelhidão ou odor." },
      "Blueberry Facial": { name: "Limpeza facial de mirtilo", description: "Limpeza suave do rosto com mirtilo, que ilumina a face e ajuda com as manchas de lágrima." },
      "Anal Gland Expression": { name: "Esvaziamento das glândulas anais", description: "Esvaziamento externo das glândulas para o conforto do seu pet." },
    },
  },
  de: {
    landing: {
      header1: "Mobile Hundepflege,",
      header2: "die zu Ihnen kommt",
      subheader1: "Stressfreie Pflege für Hund und Katze in unserem voll ausgestatteten Pflegemobil, direkt vor Ihrer Tür.",
      subheader2: "Buchen Sie den nächsten Pflegetermin Ihres Tieres in wenigen Minuten online",
    },
    about: {
      title: "Ein Groomer, ein Tier, ein ruhiges Pflegemobil",
      description:
        "Wir bringen den Hundesalon direkt vor Ihre Haustür, damit Ihr Tier nicht in einem lauten Salon oder einer Box warten muss. Wir pflegen immer nur ein Tier, mit warmem Wasser, leisen Föhnen und vielen Leckerlis, und nach etwa zwei Stunden ist es wieder bei Ihnen. Senioren, ängstliche Tierschutzhunde und Welpen beim ersten Mal sind immer willkommen.",
      highlights: ["Immer nur ein Tier, keine Boxen", "Sanfter, geduldiger Umgang", "Hypoallergene und Hafer-Shampoos", "Pflegemobil mit eigenem Wasser und Strom"],
    },
    from: "Ab",
    services: {
      "Full Groom: Small Dogs": { name: "Komplettpflege: kleine Hunde", description: "Baden, Föhnen, kompletter Schnitt, Krallen, Ohren und Intimbereich, für Hunde bis 11 kg." },
      "Full Groom: Medium & Large Dogs": { name: "Komplettpflege: mittlere & große Hunde", description: "Alles aus unserer Komplettpflege für Hunde über 11 kg. Doodles und dichtes Fell brauchen eventuell mehr Zeit." },
      "Bath & Tidy": { name: "Baden & Formen", description: "Shampoo, Föhnen, Ausbürsten, Krallen, Ohren und Formen von Gesicht, Pfoten und Intimbereich. Kein kompletter Schnitt." },
      "Cat Groom": { name: "Katzenpflege", description: "Sanftes Baden und Föhnen oder Löwenschnitt bei verfilztem Fell. Ruhig, leise und nur mit Katzenwerkzeug." },
      "Puppy's First Groom": { name: "Erste Welpenpflege", description: "Für Welpen unter 6 Monaten: ein kurzes, fröhliches Bad, Krallen und Gesicht, um Vertrauen aufzubauen." },
      "De-shedding Treatment": { name: "Unterwolle-Behandlung", description: "Unterwollrechen und spezielles Shampoo gegen loses Haar. Ideal für Huskys, Labradore und Schäferhunde." },
      "Nail Trim & File": { name: "Krallen schneiden & feilen", description: "Schnelles Kürzen und sanftes Feilen. Zu jeder Pflege dazubuchbar oder einzeln." },
      "Spa Day Package": { name: "Wellness-Paket", description: "Unser Liebling zwischen zwei Schnitten: Tiefenreinigung, Unterwolle-Behandlung und glatte Krallen." },
      "Bath & Brush": { name: "Baden & Bürsten", description: "Shampoo, Föhnen und gründliches Ausbürsten. Kein Schnitt." },
      "Hand Stripping": { name: "Trimmen von Hand", description: "Handgezupftes Fell für rauhaarige Rassen wie Terrier und Schnauzer. Erhält die natürliche Struktur und Farbe." },
      "Medicated Bath": { name: "Medizinisches Bad", description: "Sanftes medizinisches Shampoo bei juckender oder empfindlicher Haut, nach Empfehlung Ihres Tierarztes." },
      "Flea & Tick Bath": { name: "Floh- & Zeckenbad", description: "Shampoo gegen Flöhe und Zecken mit gründlicher Kontrolle von Fell und Haut." },
      "Cat Lion Cut": { name: "Löwenschnitt für Katzen", description: "Kurzer Körperschnitt mit Mähne, Stiefelchen und Schwanzquaste. Ideal bei langem oder verfilztem Fell." },
      Dematting: { name: "Entfilzen", description: "Vorsichtiges Entfernen von Knoten und Filz, damit das Fell nachwachsen kann, statt geschoren zu werden." },
      "Nail Grinding": { name: "Krallen schleifen", description: "Glatte, abgerundete Krallen mit einem leisen Schleifgerät. Keine scharfen Kanten." },
      "Paw Pad & Sanitary Trim": { name: "Pfoten & Intimbereich", description: "Ballen und Intimbereich gekürzt für sauberere, sichere Pfoten." },
      "Teeth Brushing": { name: "Zähneputzen", description: "Tierzahnpasta für frischeren Atem zwischen den Tierarztbesuchen." },
      "Ear Cleaning": { name: "Ohrenreinigung", description: "Sanfte Ohrenreinigung und kurzer Check auf Rötungen oder Geruch." },
      "Blueberry Facial": { name: "Heidelbeer-Gesichtspflege", description: "Sanfte Heidelbeer-Gesichtswäsche, die das Gesicht aufhellt und bei Tränenflecken hilft." },
      "Anal Gland Expression": { name: "Analdrüsen entleeren", description: "Äußeres Entleeren der Analdrüsen für das Wohlbefinden Ihres Tieres." },
    },
  },
  fr: {
    landing: {
      header1: "Le toilettage mobile",
      header2: "qui vient chez vous",
      subheader1: "Toilettage sans stress pour chiens et chats dans notre camion tout équipé, juste devant chez vous.",
      subheader2: "Réservez en ligne le prochain toilettage de votre animal en quelques minutes",
    },
    about: {
      title: "Un toiletteur, un animal, un camion calme",
      description:
        "Nous amenons le salon de toilettage devant chez vous, pour que votre animal n’ait pas à attendre dans un salon bruyant ou une cage. Nous toilettons un seul animal à la fois, avec de l’eau tiède, des séchoirs silencieux et plein de gâteries, et il est de retour à la maison en environ deux heures. Les aînés, les animaux adoptés anxieux et les chiots pour une première fois sont toujours les bienvenus.",
      highlights: ["Un animal à la fois, sans cage", "Manipulation douce et patiente", "Shampoings hypoallergéniques et à l’avoine", "Camion autonome en eau et en électricité"],
    },
    from: "À partir de",
    services: {
      "Full Groom: Small Dogs": { name: "Toilettage complet : petits chiens", description: "Bain, séchage, coupe complète, griffes, oreilles et zone sanitaire, pour les chiens jusqu’à 11 kg." },
      "Full Groom: Medium & Large Dogs": { name: "Toilettage complet : chiens moyens et grands", description: "Tout notre toilettage complet pour les chiens de plus de 11 kg. Les doodles et les pelages épais peuvent demander plus de temps." },
      "Bath & Tidy": { name: "Bain et finition", description: "Shampoing, séchage, brossage, griffes, oreilles et finition du visage, des pattes et de la zone sanitaire. Sans coupe complète." },
      "Cat Groom": { name: "Toilettage pour chat", description: "Bain doux et séchage, ou coupe lion pour les pelages emmêlés. Calme, silencieux et outils réservés aux chats." },
      "Puppy's First Groom": { name: "Premier toilettage du chiot", description: "Pour les chiots de moins de 6 mois : un bain court et joyeux, griffes et finition du visage pour prendre confiance." },
      "De-shedding Treatment": { name: "Traitement anti-mue", description: "Râteau à sous-poil et shampoing anti-mue pour enlever le poil mort. Idéal pour les huskys, labradors et bergers." },
      "Nail Trim & File": { name: "Coupe et limage des griffes", description: "Coupe rapide et limage en douceur. À ajouter à n’importe quel toilettage ou à réserver seul." },
      "Spa Day Package": { name: "Forfait journée spa", description: "Notre préféré entre deux coupes : bain en profondeur, traitement anti-mue et griffes limées." },
      "Bath & Brush": { name: "Bain et brossage", description: "Shampoing, séchage et brossage en profondeur. Sans coupe." },
      "Hand Stripping": { name: "Épilation à la main", description: "Poil épilé à la main pour les races à poil dur comme les terriers et les schnauzers. Garde la texture et la couleur naturelles." },
      "Medicated Bath": { name: "Bain médicamenté", description: "Shampoing médicamenté doux pour la peau irritée ou sensible, selon les conseils de votre vétérinaire." },
      "Flea & Tick Bath": { name: "Bain anti-puces et tiques", description: "Shampoing anti-puces et anti-tiques avec une vérification attentive du pelage et de la peau." },
      "Cat Lion Cut": { name: "Coupe lion pour chat", description: "Coupe courte du corps avec crinière, bottines et pompon au bout de la queue. Idéal pour les pelages longs ou emmêlés." },
      Dematting: { name: "Démêlage", description: "Retrait délicat des nœuds pour que le pelage repousse au lieu d’être rasé." },
      "Nail Grinding": { name: "Ponçage des griffes", description: "Griffes lisses et arrondies avec une ponceuse silencieuse. Aucun bord coupant." },
      "Paw Pad & Sanitary Trim": { name: "Coussinets et zone sanitaire", description: "Taille des coussinets et de la zone sanitaire pour des pattes plus propres et sûres." },
      "Teeth Brushing": { name: "Brossage des dents", description: "Dentifrice pour animaux pour une haleine plus fraîche entre deux visites chez le vétérinaire." },
      "Ear Cleaning": { name: "Nettoyage des oreilles", description: "Nettoyage doux des oreilles et vérification rapide des rougeurs ou odeurs." },
      "Blueberry Facial": { name: "Soin du visage aux bleuets", description: "Nettoyant doux aux bleuets qui illumine le visage et aide contre les taches de larmes." },
      "Anal Gland Expression": { name: "Vidange des glandes anales", description: "Vidange externe des glandes pour le confort de votre animal." },
    },
  },
  ar: {
    landing: {
      header1: "تجميل الحيوانات الأليفة المتنقل",
      header2: "يصل إلى باب بيتك",
      subheader1: "استحمام وقص للكلاب والقطط بدون توتر، داخل سيارتنا المجهزة، أمام باب منزلك.",
      subheader2: "احجز موعد التجميل القادم لحيوانك الأليف عبر الإنترنت في دقائق",
    },
    about: {
      title: "مصفف واحد، حيوان واحد، سيارة هادئة",
      description:
        "نأتي بصالون التجميل إلى باب منزلك، حتى لا ينتظر حيوانك الأليف في صالون مزدحم أو داخل قفص. نعتني بحيوان واحد في كل مرة، بماء دافئ ومجففات هادئة والكثير من المكافآت، ويعود إلى البيت خلال ساعتين تقريبًا. الحيوانات الكبيرة في السن والخائفة والجراء في أول زيارة مرحب بها دائمًا.",
      highlights: ["حيوان واحد في كل مرة، بدون أقفاص", "تعامل لطيف وصبور", "شامبو مضاد للحساسية وبالشوفان", "سيارة مزودة بالماء والكهرباء"],
    },
    from: "ابتداءً من",
    services: {
      "Full Groom: Small Dogs": { name: "تجميل كامل: كلاب صغيرة", description: "استحمام وتجفيف وقص كامل وتقليم الأظافر وتنظيف الأذنين والمنطقة الصحية، للكلاب حتى 11 كغ." },
      "Full Groom: Medium & Large Dogs": { name: "تجميل كامل: كلاب متوسطة وكبيرة", description: "كل ما في التجميل الكامل للكلاب التي يزيد وزنها عن 11 كغ. قد تحتاج كلاب الدودل والفرو الكثيف وقتًا أطول." },
      "Bath & Tidy": { name: "استحمام وتهذيب", description: "شامبو وتجفيف وتمشيط وأظافر وأذنين، مع تهذيب الوجه والأقدام والمنطقة الصحية. بدون قص كامل." },
      "Cat Groom": { name: "تجميل القطط", description: "استحمام لطيف وتجفيف، أو قصة الأسد للفرو المتشابك. هادئ وبأدوات مخصصة للقطط فقط." },
      "Puppy's First Groom": { name: "أول تجميل للجرو", description: "للجراء دون 6 أشهر: استحمام قصير وممتع، وأظافر وتهذيب الوجه لبناء الثقة." },
      "De-shedding Treatment": { name: "علاج تساقط الشعر", description: "تمشيط الفرو السفلي وشامبو خاص لإزالة الشعر المتساقط. مثالي للهاسكي واللابرادور والشيبرد." },
      "Nail Trim & File": { name: "تقليم وبرد الأظافر", description: "تقليم سريع وبرد ناعم. أضفه إلى أي خدمة أو احجزه وحده." },
      "Spa Day Package": { name: "باقة يوم السبا", description: "الأكثر طلبًا بين مواعيد القص: استحمام عميق وعلاج التساقط وأظافر ناعمة." },
      "Bath & Brush": { name: "استحمام وتمشيط", description: "شامبو وتجفيف وتمشيط شامل. بدون قص." },
      "Hand Stripping": { name: "نتف الشعر يدويًا", description: "نتف الشعر يدويًا للسلالات ذات الشعر الخشن مثل التيرير والشناوزر. يحافظ على ملمس الفرو ولونه الطبيعي." },
      "Medicated Bath": { name: "استحمام علاجي", description: "شامبو علاجي لطيف للجلد الحساس أو المصاب بالحكة، حسب توصية الطبيب البيطري." },
      "Flea & Tick Bath": { name: "استحمام ضد البراغيث والقراد", description: "شامبو ضد البراغيث والقراد مع فحص دقيق للفرو والجلد." },
      "Cat Lion Cut": { name: "قصة الأسد للقطط", description: "قص قصير للجسم مع ترك اللبدة والأقدام وطرف الذيل. مثالي للفرو الطويل أو المتشابك." },
      Dematting: { name: "فك التشابك", description: "نزيل العقد والتشابكات بعناية حتى ينمو الفرو من جديد بدلًا من حلاقته." },
      "Nail Grinding": { name: "برد الأظافر الكهربائي", description: "أظافر ناعمة ومستديرة بمبرد هادئ. بدون حواف حادة." },
      "Paw Pad & Sanitary Trim": { name: "تهذيب الوسائد والمنطقة الصحية", description: "تهذيب وسائد الأقدام والمنطقة الصحية لأقدام أنظف وأكثر أمانًا." },
      "Teeth Brushing": { name: "تنظيف الأسنان", description: "معجون أسنان مخصص للحيوانات لرائحة فم أنظف بين زيارات الطبيب البيطري." },
      "Ear Cleaning": { name: "تنظيف الأذنين", description: "تنظيف لطيف للأذنين وفحص سريع للاحمرار أو الرائحة." },
      "Blueberry Facial": { name: "تنظيف الوجه بالتوت الأزرق", description: "تنظيف لطيف للوجه بالتوت الأزرق يضفي إشراقة ويساعد على تخفيف بقع الدموع." },
      "Anal Gland Expression": { name: "تفريغ الغدد الشرجية", description: "تفريغ خارجي للغدد لراحة حيوانك الأليف." },
    },
  },
};
