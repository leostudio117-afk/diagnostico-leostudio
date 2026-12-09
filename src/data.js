/* ─── CONTENIDO DEL DIAGNÓSTICO ───
   v2 (dic 2026): enfocado en lo que hace LeoStudio — anuncios en Google,
   páginas que convierten, asistentes que responden y automatización.
   El orden de las áreas es el embudo: te encuentran → te escriben → los atiendes. */

export const AREAS = ["atraer", "convertir", "atender"];

export const areaConfig = {
  atraer: {
    name: "Atraer clientes",
    etapa: "Te encuentran",
    color: "var(--blue-deep)",
    recommendations: {
      low: "Hoy dependes casi solo de que alguien te recomiende. Aparecer bien en Google y una campaña de anuncios bien medida te ayudan a que te encuentren quienes ya están buscando lo que vendes.",
      mid: "Ya te encuentran, pero no sabes bien qué te funciona. Medir cuántas personas te escriben por cada peso invertido te deja decidir con claridad dónde poner tu dinero.",
      high: "Atraes clientes de forma constante. El siguiente paso es afinar: quedarte con lo que más te trae y recibir avisos cuando algo cambia.",
    },
    plan: {
      low: ["Da de alta o completa tu perfil de Google (Maps) con fotos, horarios y teléfono", "Pide a tus clientes contentos que te dejen una reseña en Google", "Arranca una campaña pequeña en Google para lo que más vendes, midiendo cuántos te escriben"],
      mid: ["Define qué cuenta como \"cliente nuevo\" (un mensaje, una llamada, una visita) y empieza a contarlo", "Revisa en qué búsquedas aparece tu anuncio y quita las que no te sirven", "Recibe cada semana un resumen claro de cuánto invertiste y cuántos te escribieron"],
      high: ["Sube presupuesto solo en lo que más clientes te trae", "Activa avisos para enterarte cuando el costo por cliente se dispara", "Prueba nuevos anuncios con mensajes distintos y quédate con el ganador"],
    },
    /* Mini consejo al terminar el tema (sin cifras inventadas) */
    consejo: {
      low: "Busca en Google lo que vendes + tu ciudad, como lo haría un cliente. Si no apareces en la primera pantalla, ahí está tu primera oportunidad.",
      high: "Antes de subir presupuesto, anota de dónde llegó cada cliente de esta semana. Te va a sorprender cuál canal pesa más.",
    },
  },
  convertir: {
    name: "Tu página y el primer contacto",
    etapa: "Te escriben",
    color: "var(--purple)",
    recommendations: {
      low: "Las personas que te buscan no tienen un lugar claro para conocerte y escribirte. Una página sencilla, rápida en celular y con botón directo a WhatsApp cambia eso.",
      mid: "Tienes presencia, pero tu página no está trabajando para ti. Con un mensaje más claro y botones bien puestos, más visitas terminan en un mensaje.",
      high: "Tu página ya convierte. Ahora conviene medir qué parte trae más mensajes y probar mejoras pequeñas.",
    },
    plan: {
      low: ["Ten una página sencilla: qué haces, para quién, dónde estás y cómo escribirte", "Pon un botón de WhatsApp visible desde el primer vistazo", "Revísala en tu celular: debe cargar rápido y leerse sin hacer zoom"],
      mid: ["Cambia el título principal por el beneficio que más le importa a tu cliente", "Agrega fotos reales y reseñas de clientes cerca del botón de contacto", "Mide cuántas personas tocan el botón de WhatsApp cada semana"],
      high: ["Haz una página específica para cada anuncio o servicio importante", "Prueba dos versiones del mensaje principal y quédate con la que más mensajes trae", "Revisa la velocidad de carga cada mes"],
    },
    consejo: {
      low: "Abre tu página o perfil en el celular y cuenta cuántos toques necesitas para escribirte. Si son más de uno, estás perdiendo mensajes.",
      high: "Lee el título de tu página en voz alta: si no dice qué ganas tú como cliente en una frase, vale la pena reescribirlo.",
    },
  },
  atender: {
    name: "Atención y seguimiento",
    etapa: "Los atiendes",
    color: "var(--magenta)",
    recommendations: {
      low: "Atender todo a mano te quita tiempo y hace que se pierdan clientes que preguntaron. Un asistente que responde lo de siempre y un seguimiento automático te regresan horas.",
      mid: "Ya tienes algo de orden, pero todavía dependes de acordarte. Automatizar el seguimiento y las preguntas frecuentes hace que nadie se quede sin respuesta.",
      high: "Atiendes bien y rápido. El siguiente nivel es un asistente que conozca tu negocio a fondo y te pase solo los casos que necesitan a una persona.",
    },
    plan: {
      low: ["Anota las 5 preguntas que más te hacen y prepara respuestas guardadas", "Pon un mensaje de bienvenida y horario en tu WhatsApp Business", "Lleva una lista simple de quién preguntó y no compró para volver a escribirle"],
      mid: ["Deja que un asistente responda precios, horarios y ubicación a cualquier hora", "Programa un seguimiento automático para quien preguntó y no compró", "Identifica una tarea repetitiva de la semana y automatízala primero"],
      high: ["Entrena un asistente con la información completa de tu negocio", "Haz que el asistente te pase solo los casos que necesitan a una persona", "Conecta tus avisos y seguimientos para no capturar datos dos veces"],
    },
    consejo: {
      low: "Esta semana, cada vez que respondas la misma pregunta, anótala. Esa lista es el primer borrador de las respuestas que pueden salir solas.",
      high: "Revisa los chats de la semana: ¿quién preguntó y ya no regresó? Un mensaje amable de seguimiento suele reactivar conversaciones.",
    },
  },
};

export const questions = [
  { id: 1, area: "atraer", question: "¿Cómo te encuentran hoy los clientes nuevos?", options: [
    { text: "Casi solo por recomendación o boca en boca", score: 1 }, { text: "Por redes sociales, pero sin un plan claro", score: 2 },
    { text: "Me encuentran en Google, aunque no me anuncio", score: 3 }, { text: "Me anuncio en Google y reviso cada mes qué me trae", score: 4 }] },
  { id: 2, area: "atraer", question: "Si alguien busca en Google lo que vendes en tu ciudad, ¿te encuentra?", options: [
    { text: "No, no aparezco", score: 1 }, { text: "Aparezco en Google Maps, pero con poca información", score: 2 },
    { text: "Aparezco con fotos, horarios y reseñas", score: 3 }, { text: "Aparezco entre los primeros resultados o con anuncio", score: 4 }] },
  { id: 3, area: "atraer", question: "Si inviertes en publicidad, ¿sabes cuántos clientes te trae?", options: [
    { text: "No invierto en publicidad", score: 1 }, { text: "Invierto, pero no sé qué me regresa", score: 2 },
    { text: "Veo clics y vistas, pero no cuántas personas me escriben", score: 3 }, { text: "Sé cuánto me cuesta cada cliente que me escribe", score: 4 }] },
  { id: 4, area: "convertir", question: "¿Tienes una página web para tu negocio?", options: [
    { text: "No tengo página", score: 1 }, { text: "Tengo una, pero está desactualizada o casi nadie la ve", score: 2 },
    { text: "Tengo una que explica bien lo que hago", score: 3 }, { text: "Tengo una que me trae mensajes o ventas cada semana", score: 4 }] },
  { id: 5, area: "convertir", question: "Cuando alguien ve tu página o tu perfil, ¿qué tan fácil es que te escriba?", options: [
    { text: "No hay una forma clara de contactarme", score: 1 }, { text: "Hay un teléfono o correo, pero hay que buscarlo", score: 2 },
    { text: "Hay un botón de WhatsApp a la vista", score: 3 }, { text: "Hay botones claros y sé cuántos mensajes llegan por ahí", score: 4 }] },
  { id: 6, area: "convertir", question: "¿Tu página se ve y funciona bien en el celular?", options: [
    { text: "No sé, o no tengo página", score: 1 }, { text: "Se ve mal o tarda en cargar", score: 2 },
    { text: "Se ve bien, aunque no la he revisado a fondo", score: 3 }, { text: "Sí: carga rápido y está pensada primero para celular", score: 4 }] },
  { id: 7, area: "atender", question: "¿Cuánto tardas en responder un mensaje nuevo de WhatsApp?", options: [
    { text: "Horas, o hasta el otro día", score: 1 }, { text: "Depende de si estoy libre", score: 2 },
    { text: "Respondo rápido en horario de trabajo", score: 3 }, { text: "Se responde al momento, incluso fuera de horario", score: 4 }] },
  { id: 8, area: "atender", question: "¿Qué tan seguido respondes las mismas preguntas (precios, horarios, ubicación)?", options: [
    { text: "Todo el día, me quita mucho tiempo", score: 1 }, { text: "Varias veces al día, copiando y pegando", score: 2 },
    { text: "Tengo respuestas rápidas guardadas", score: 3 }, { text: "Un asistente las responde por mí", score: 4 }] },
  { id: 9, area: "atender", question: "Cuando alguien pregunta y no compra, ¿qué pasa después?", options: [
    { text: "Nada, se pierde", score: 1 }, { text: "A veces le vuelvo a escribir, si me acuerdo", score: 2 },
    { text: "Llevo una lista y le doy seguimiento a mano", score: 3 }, { text: "Recibe seguimiento automático y yo veo quién respondió", score: 4 }] },
  { id: 10, area: "atender", question: "¿Cuánto tiempo se va a la semana en tareas repetitivas (pasar datos, mandar avisos, armar listas)?", options: [
    { text: "Muchísimo, casi todo lo hago a mano", score: 1 }, { text: "Varias horas a la semana", score: 2 },
    { text: "Poco, algunas cosas ya están automatizadas", score: 3 }, { text: "Casi nada, lo repetitivo corre solo", score: 4 }] },
];

export const nivel = (pct) => {
  if (pct <= 40) return { label: "Con mucho por ganar", tone: "low" };
  if (pct <= 65) return { label: "En desarrollo", tone: "mid" };
  if (pct <= 85) return { label: "Bien encaminado", tone: "good" };
  return { label: "Avanzado", tone: "high" };
};

export const resumenGlobal = (pct) =>
  pct <= 40 ? "Hoy es difícil que te encuentren, te escriban y reciban respuesta rápido. La buena noticia: con pocos cambios bien elegidos se nota la diferencia."
  : pct <= 65 ? "Tienes bases, pero se te están escapando clientes en el camino. Atender primero tu etapa más baja es lo que más rinde."
  : pct <= 85 ? "Vas por buen camino. Ahora toca medir mejor y quitarte trabajo repetitivo para crecer sin cargarte más."
  : "Tu negocio está muy bien en línea. El siguiente paso es afinar con datos y dejar que lo repetitivo corra solo.";

/* Calcula puntajes por área (0-100), global y el área más débil */
export const calcular = (answers) => {
  const areas = {};
  let total = 0, max = 0;
  AREAS.forEach((k) => {
    const s = questions.filter((q) => q.area === k && answers[q.id]).map((q) => answers[q.id].score);
    const t = s.reduce((x, y) => x + y, 0), m = s.length * 4;
    const pct = m ? Math.round((t / m) * 100) : 0;
    areas[k] = { pct, level: pct <= 40 ? "low" : pct <= 70 ? "mid" : "high" };
    total += t; max += m;
  });
  const globalPct = max ? Math.round((total / max) * 100) : 0;
  // En empate gana la etapa que va primero en el embudo
  const debil = AREAS.reduce((a, b) => (areas[b].pct < areas[a].pct ? b : a));
  return { areas, globalPct, debil };
};
