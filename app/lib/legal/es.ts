import type { LegalDoc, LegalKind } from "./index";

const EMAIL = "support@simplebookme.com";

export const es: Record<LegalKind, LegalDoc> = {
  terms: {
    title: "Términos de servicio",
    description: "Los términos para usar SimpleBookMe: tu cuenta, tu contenido y los datos de tus clientes, planes y pagos, y nuestras responsabilidades.",
    intro: [
      "Estos términos aplican cuando usas SimpleBookMe: nuestro creador de sitios web, herramientas de citas, herramientas gratuitas y servicios relacionados (el «Servicio»). SimpleBookMe es operado por su fundador desde Columbia Británica, Canadá («SimpleBookMe», «nosotros»). Al crear un sitio o usar el Servicio, aceptas estos términos. Si lo usas para un negocio, los aceptas en nombre de ese negocio.",
      "Si hay alguna diferencia entre esta traducción y la versión en inglés, prevalece la versión en inglés, salvo que la ley aplicable disponga otra cosa.",
    ],
    sections: [
      {
        h: "1. El Servicio",
        p: [
          "SimpleBookMe permite a los negocios crear un sitio web, mostrar sus servicios y precios, recibir solicitudes de citas y gestionar citas, clientes, cobros, recordatorios y herramientas relacionadas. Algunas funciones dependen de tu plan. Las herramientas gratuitas (calculadoras, códigos QR, volantes, etc.) se usan sin cuenta.",
        ],
      },
      {
        h: "2. Tu cuenta y tu enlace de edición",
        list: [
          "Debes tener al menos 18 años y usar el Servicio para una actividad profesional real.",
          "Tu enlace privado de edición funciona como una contraseña. Guárdalo en un lugar seguro. Algunos datos privados (como tus clientes) también requieren un código que te enviamos por correo.",
          "Eres responsable de lo que se haga con tu enlace y de mantener tu correo actualizado.",
          "Si crees que otra persona tiene tu enlace, escríbenos y te ayudaremos a proteger tu cuenta.",
        ],
      },
      {
        h: "3. Tu contenido y los datos de tus clientes",
        p: [
          "Todo lo que agregas sigue siendo tuyo: textos, fotos, precios y la información de tus clientes y sus mascotas. Nos permites guardarlo, mostrarlo y procesarlo solo en la medida necesaria para darte el Servicio (por ejemplo, mostrar tu sitio, enviar tus correos de citas y recordatorios, y hacer copias de seguridad).",
          "Eres responsable de tu relación con tus clientes. En particular, confirmas que tienes derecho a recopilar y usar su información, que les informarás cómo la usas (tu propio aviso de privacidad), que obtendrás su consentimiento cuando la ley lo exija (por ejemplo, antes de enviarles mensajes de texto) y que tus servicios, precios y políticas son legales.",
          "Tratamos la información de tus clientes por cuenta tuya y según nuestra Política de privacidad. No la vendemos ni la usamos para hacerles publicidad.",
        ],
      },
      {
        h: "4. Uso aceptable",
        p: ["Te comprometes a no usar el Servicio para:"],
        list: [
          "violar la ley o los derechos de otras personas (incluidos los derechos de autor y la privacidad);",
          "enviar spam o mensajes que las personas no aceptaron recibir;",
          "hacerte pasar por otra persona o negocio, o engañar a clientes;",
          "subir software malicioso o intentar acceder a cuentas o datos que no son tuyos;",
          "sobrecargar, extraer datos masivamente o interrumpir el Servicio, o evadir sus límites.",
        ],
      },
      {
        h: "5. Planes, cobros y cancelación",
        list: [
          "Los sitios nuevos tienen un inicio gratis (actualmente tus primeras 100 citas, por hasta 90 días). Después, las citas en línea se pausan hasta que elijas un plan de pago; tu sitio sigue en línea.",
          "Los planes de pago (y extras como miembros de equipo adicionales) se cobran por mes adelantado en dólares estadounidenses o canadienses, más impuestos aplicables, a través de nuestro procesador de pagos, Stripe. Los precios vigentes están en nuestra página de precios.",
          "Puedes cancelar cuando quieras desde Subscription (Suscripción). Tu plan sigue activo hasta el final del periodo pagado. No reembolsamos meses parciales, salvo cuando la ley lo exija.",
          "Los cambios de plan o de lugares de equipo se prorratean en Stripe.",
          "Podemos cambiar los precios. Te avisaremos al menos 30 días antes de que un cambio afecte tu plan.",
        ],
      },
      {
        h: "6. Pagos de tus clientes",
        p: [
          "Si aceptas pagos con tarjeta, depósitos o propinas, el dinero va a tu propia cuenta de Stripe, bajo los términos entre tú y Stripe. SimpleBookMe no es parte de esos pagos ni guarda tus fondos. Los reembolsos, disputas e impuestos de esos pagos son tu responsabilidad.",
        ],
      },
      {
        h: "7. Correos y mensajes de texto",
        p: [
          "Enviamos correos de citas y, en los planes que lo incluyen, mensajes de texto en tu nombre. Aplican límites mensuales. La entrega depende de los proveedores de correo y telefonía, así que no podemos garantizar que cada mensaje llegue, ni a tiempo.",
        ],
      },
      {
        h: "8. Disponibilidad y copias de seguridad",
        p: [
          "Trabajamos para mantener el Servicio disponible y tus datos seguros, pero se ofrece «tal cual» y «según disponibilidad», sin garantía de funcionamiento ininterrumpido o sin errores. Los sitios de estética canina pueden descargar sus datos en cualquier momento (Account & data); te recomendamos hacerlo con regularidad.",
        ],
      },
      {
        h: "9. Eliminar tu cuenta; suspensión",
        list: [
          "Puedes eliminar tu cuenta cuando quieras en tu editor (Account & data). Tienes 7 días para cambiar de opinión; después, tu sitio y sus datos se eliminan, como se describe en nuestra Política de privacidad.",
          "Podemos suspender o cerrar una cuenta que incumpla estos términos, ponga en riesgo a otras personas o tenga pagos pendientes. Cuando sea razonable, te avisaremos primero y te daremos la oportunidad de descargar tus datos.",
        ],
      },
      {
        h: "10. Limitación de responsabilidad",
        p: [
          "En la medida que la ley lo permita, SimpleBookMe no es responsable de pérdidas indirectas (como ganancias, citas o datos perdidos), y nuestra responsabilidad total por cualquier reclamación relacionada con el Servicio se limita a lo que nos pagaste en los 12 meses anteriores a la reclamación, o a 100 CAD si esa cantidad es mayor. Nada en estos términos limita una responsabilidad que la ley no permita limitar.",
        ],
      },
      {
        h: "11. Indemnización",
        p: [
          "Aceptas cubrir los costos razonables de SimpleBookMe si se presenta una reclamación en nuestra contra por tu contenido, tus servicios, el uso que hiciste de la información de tus clientes o el incumplimiento de estos términos.",
        ],
      },
      {
        h: "12. Cambios",
        p: [
          "Podemos actualizar estos términos. Si un cambio es importante, te avisaremos por correo o en tu editor antes de que entre en vigor. Seguir usando el Servicio después significa que aceptas los términos actualizados.",
        ],
      },
      {
        h: "13. Ley aplicable",
        p: [
          "Estos términos se rigen por las leyes de Columbia Británica y las leyes federales de Canadá aplicables allí. Cualquier disputa se resolverá ante los tribunales de Columbia Británica, salvo que la ley del lugar donde vives te dé derecho a acudir a tus tribunales locales.",
        ],
      },
      {
        h: "14. Contacto",
        p: [`Preguntas sobre estos términos: ${EMAIL}.`],
      },
    ],
  },

  privacy: {
    title: "Política de privacidad",
    description: "Qué información personal recopila SimpleBookMe, para qué, quién la procesa, cuánto tiempo la guardamos y cómo acceder a ella, exportarla o eliminarla.",
    intro: [
      "Esta política explica cómo SimpleBookMe trata la información personal: qué recopilamos, para qué, quién nos ayuda a procesarla, cuánto tiempo la guardamos y tus opciones. SimpleBookMe es operado por su fundador desde Columbia Británica, Canadá.",
      `La persona responsable de la protección de la información personal es el fundador de SimpleBookMe. Puedes contactarlo en ${EMAIL}.`,
      "Si hay alguna diferencia entre esta traducción y la versión en inglés, prevalece la versión en inglés, salvo que la ley aplicable disponga otra cosa.",
    ],
    sections: [
      {
        h: "1. Dos tipos de información, dos papeles",
        list: [
          "Dueños de negocios (nuestros clientes): cuando creas y manejas un sitio, somos responsables de tu información.",
          "Tus clientes (por ejemplo, dueños de mascotas que agendan contigo): cuando agendan en tu sitio o tú los agregas, guardamos y procesamos su información por cuenta tuya, según tus instrucciones. Tú decides qué recopilar y cómo usarlo, y eres responsable ante ellos. Si un cliente nos escribe sobre sus datos, lo remitiremos a ti y te ayudaremos a responder.",
        ],
      },
      {
        h: "2. Qué recopilamos",
        p: ["Sobre los dueños de negocios:"],
        list: [
          "cuenta y sitio: nombre del negocio, correo y teléfono, dirección o zona de servicio, logotipo, fotos, servicios, precios, horarios y configuración;",
          "miembros de equipo que agregas: nombres, fotos, correos, horarios y porcentajes de comisión;",
          "facturación: tu plan, país de facturación y estado del pago. Los números de tarjeta los maneja Stripe; nunca los vemos ni los guardamos;",
          "los mensajes que nos envías e información técnica como dirección IP, navegador y registros, usados para la seguridad y para corregir problemas.",
        ],
      },
      {
        h: "",
        p: ["Sobre tus clientes (guardada para ti):"],
        list: [
          "nombre, correo, teléfono y, para visitas a domicilio, dirección y ubicación aproximada;",
          "datos de la mascota que tú o ellos proporcionan: nombre, especie, raza, tamaño, pelaje, preferencias, vacunas, salud, comportamiento y notas de cuidado;",
          "historial de citas, mensajes, reportes de estética, facturas, cobros y propinas, lista de espera e historial de mensajes de texto;",
          "consentimientos que otorgan, como aceptar tu política o pedir recordatorios por mensaje de texto.",
        ],
      },
      {
        h: "3. Para qué la usamos",
        list: [
          "para que el Servicio funcione: mostrar tu sitio, recibir citas y enviar confirmaciones, recordatorios, facturas y otros mensajes en tu nombre;",
          "para cobrar tu plan y darte soporte;",
          "para mantener el Servicio seguro, prevenir abusos y corregir problemas;",
          "para mejorar el Servicio con estadísticas agregadas que no identifican a nadie;",
          "para enviar a los dueños de negocios avisos importantes de su cuenta y, de vez en cuando, novedades del producto. Puedes darte de baja de las novedades cuando quieras.",
        ],
        p: ["No vendemos información personal ni usamos la información de tus clientes para hacerles publicidad."],
      },
      {
        h: "4. Cookies y estadísticas",
        list: [
          "En las páginas propias de SimpleBookMe (por ejemplo, nuestra página de inicio y de precios) usamos la etiqueta de Google Ads para medir si nuestros anuncios generan registros. Puede usar cookies. No se carga en tu sitio para tus clientes ni en páginas privadas como tu editor.",
          "Usamos Vercel Web Analytics y Speed Insights para estadísticas agregadas de visitas y rendimiento, sin cookies.",
          "Tu navegador puede guardar pequeños datos localmente (por ejemplo, una configuración sin terminar o el estilista elegido) para que las páginas funcionen como esperas.",
        ],
      },
      {
        h: "5. Quién procesa datos por nosotros",
        p: ["Usamos proveedores de confianza que procesan los datos solo para darnos su servicio:"],
        list: [
          "Supabase: base de datos y almacenamiento de fotos;",
          "Vercel: alojamiento del sitio;",
          "Resend: envío de correos;",
          "Twilio: envío y recepción de mensajes de texto;",
          "Stripe: cobro de planes, y pagos con tarjeta para los negocios que conectan su propia cuenta de Stripe;",
          "Google: medición de anuncios en nuestras propias páginas;",
          "servicios de OpenStreetMap (Nominatim, Photon y mosaicos de mapa): búsqueda de direcciones y mapas.",
        ],
      },
      {
        h: "",
        p: [
          "Algunos de estos proveedores guardan o procesan información fuera de Canadá, incluso en Estados Unidos, donde puede estar sujeta a las leyes de ese país. Elegimos proveedores con buenas prácticas de seguridad.",
        ],
      },
      {
        h: "6. Cuánto tiempo la guardamos",
        list: [
          "Mientras tu cuenta esté abierta, guardamos los datos de tu sitio para que el Servicio funcione.",
          "Cuando eliminas tu cuenta, tienes 7 días para cambiar de opinión. Después, tu sitio, citas, clientes, mascotas, fotos y configuración se eliminan de nuestra base de datos y almacenamiento. Las copias de seguridad se sobrescriben en un plazo de 30 días.",
          "Stripe conserva sus propios registros de cobros y pagos como lo exige la ley. Los correos y mensajes ya entregados permanecen en los buzones de quienes los recibieron.",
          "Los registros de seguridad se guardan por un tiempo limitado.",
        ],
      },
      {
        h: "7. Seguridad",
        p: [
          "Los datos viajan cifrados (HTTPS). Solo nuestros servidores pueden leer la base de datos: las partes públicas de nuestro sitio no tienen acceso. Las páginas privadas requieren tu enlace privado, y los datos de clientes además requieren un código enviado a tu correo. Ningún sistema es perfectamente seguro; si un incidente crea un riesgo real de daño significativo, te avisaremos a ti y a las autoridades como lo exige la ley.",
        ],
      },
      {
        h: "8. Tus derechos y opciones",
        list: [
          `Acceso y corrección: consulta y edita tu información en tu editor, o escríbenos a ${EMAIL}.`,
          "Exportación: los sitios de estética canina pueden descargar todos sus datos en archivos CSV (Account & data → Download my data).",
          "Eliminación: elimina tu cuenta en Account & data, o pídenoslo.",
          "Retirar tu consentimiento: puedes dejar de recibir correos opcionales cuando quieras; parte del procesamiento es necesario para el Servicio.",
          "Tus clientes: pueden pedirte a ti, el negocio, acceder, corregir o eliminar su información. Puedes hacerlo en Clients, y te ayudaremos si lo necesitas.",
        ],
        p: [
          "Respondemos las solicitudes en un plazo de 30 días. Si no quedas satisfecho, puedes acudir a la Oficina del Comisionado de Información y Privacidad de Columbia Británica, a la Oficina del Comisionado de Privacidad de Canadá o a la autoridad de protección de datos de tu país.",
        ],
      },
      {
        h: "9. Menores",
        p: ["El Servicio es para negocios y no está dirigido a menores. No recopilamos a sabiendas información de menores de 16 años, salvo la que un negocio registre de sus propios clientes."],
      },
      {
        h: "10. Cambios",
        p: ["Podemos actualizar esta política. Si un cambio es importante, avisaremos a los dueños de negocios por correo o en el editor antes de que aplique. La fecha de arriba indica la versión más reciente."],
      },
      {
        h: "11. Contacto",
        p: [`Preguntas o solicitudes sobre privacidad: ${EMAIL}.`],
      },
    ],
  },

  security: {
    title: "Divulgación responsable",
    description: "Cómo reportar una vulnerabilidad de seguridad en SimpleBookMe, qué está incluido y nuestro compromiso con la investigación de buena fe.",
    intro: [
      `Proteger los datos de nuestros clientes y de sus clientes es importante para nosotros. Si crees haber encontrado una vulnerabilidad en SimpleBookMe, escríbenos a ${EMAIL} con «Seguridad» en el asunto. Agradecemos tu ayuda.`,
    ],
    sections: [
      {
        h: "Cómo reportar",
        list: [
          "Describe el problema, dónde está (URL o función) y los pasos para reproducirlo. Capturas de pantalla o un video corto ayudan.",
          "Indica el impacto que crees que tiene.",
          "Incluye cómo contactarte y si quieres que te agradezcamos públicamente.",
        ],
      },
      {
        h: "Lo que haremos",
        list: [
          "Confirmar que recibimos tu reporte en un plazo de 3 días hábiles.",
          "Investigar, mantenerte informado y corregir los problemas confirmados lo antes posible según su gravedad.",
          "Avisarte cuando esté corregido y darte crédito si lo deseas.",
        ],
      },
      {
        h: "Te pedimos",
        list: [
          "Probar solo en un sitio que tú mismo creaste. Nunca accedas, cambies ni elimines datos de otras personas más allá de lo mínimo para mostrar el problema. Si llegas a datos de alguien más, detente y avísanos.",
          "No hacer pruebas de denegación de servicio, enviar spam ni usar ingeniería social o ataques físicos.",
          "Darnos un tiempo razonable para corregir (hasta 90 días) antes de publicar detalles.",
        ],
      },
      {
        h: "Protección para la investigación de buena fe",
        p: ["Si actúas de buena fe y sigues esta política, no emprenderemos acciones legales en tu contra ni pediremos a otros que lo hagan, y consideraremos tu investigación autorizada."],
      },
      {
        h: "Fuera de alcance",
        list: [
          "reportes de escáneres automáticos sin un impacto demostrado;",
          "encabezados de seguridad faltantes, configuraciones SPF/DKIM/DMARC o sugerencias de buenas prácticas sin un riesgo real;",
          "clickjacking en páginas sin acciones sensibles, self-XSS o CSRF de cierre de sesión;",
          "falta de límites de velocidad en acciones no sensibles;",
          "problemas en servicios de terceros que usamos (repórtalos directamente a ellos);",
          "los enlaces públicos que un negocio envía a propósito a sus clientes (por ejemplo, perfiles de mascotas), salvo que demuestres una forma de adivinarlos o abusar de ellos.",
        ],
      },
      {
        h: "Recompensas",
        p: ["Somos una empresa pequeña y por ahora no tenemos un programa de recompensas pagadas, pero te lo agradeceremos y con gusto te daremos crédito públicamente."],
      },
    ],
  },
};
