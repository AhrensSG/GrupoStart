import { normalizeText } from "@/lib/bot/text"

/**
 * Respuestas cerradas para los primeros mensajes estandarizados. Se responden
 * con el texto exacto definido por el negocio y luego derivan a N2 (¿Comenzamos?).
 */
export const STANDARD_ANSWERS = [
  {
    id: "origen_agente_ia",
    match:
      "Hola de donde son? crean agentes de inteligencia artificial que contesten mensajes en WhatsApp?",
    answer: [
      "Hola 👋Somos de ciudad de Formosa, nuestra dirección es 📍Hipolito Yrigoyen 342",
      "Sí, configuramos agentes de IA como el que te contesta 😊 te invitamos a probarlo para que veas como funciona",
    ].join("\n"),
  },
  {
    id: "trigger_info",
    match: 'Hola quiero más información del programa "Motor de Ventas"',
    answer: [
      "¡Hola! 👋 Soy Sofi 😊",
      "Nuestro programa Motor de Ventas combina 3 pilares:",
      "📦 Información comercial siempre actualizada.",
      "📢 Campañas para atraer potenciales clientes.",
      "🤖 IA que responde consultas y deriva oportunidades calificadas a tu equipo.",
      "¿Te puedo hacer unas preguntas para asesorarte mejor?",
    ].join("\n"),
  },
  {
    id: "trigger_instalacion",
    match: "Hola, en cuánto tiempo instalan el programa ¿motor de ventas?",
    answer: [
      "¡Hola! 👋 Soy Sofi 😊",
      "El programa Motor de Ventas podría estar funcionando en 3 a 4 semanas 🚀",
      "El plazo es estimado y depende de lo que necesites.",
      "¿Te puedo hacer unas preguntas para conocer mejor tus necesidades y asesorarte mejor?",
    ].join("\n"),
  },
  {
    id: "trigger_contratar",
    match: 'Hola, quiero contratar el "Motor de ventas"',
    answer: [
      "¡Hola! 👋 Soy Sofi 😊",
      "",
      "Me alegra que quieras implementar Motor de Ventas en tu empresa 🚀",
      "Sin dudas puede ayudarte a conseguir más clientes y hacer crecer tu negocio.",
      "¿Te puedo hacer unas preguntas para conocerte mejor y ver cómo podemos ayudarte?",
    ].join("\n"),
  },
  {
    id: "trigger_costo",
    match: 'Hola, qué costo tiene el sistema "Motor de ventas"',
    answer: [
      "¡Hola! 👋 Soy Sofi 😊",
      "El precio de Motor de Ventas depende de las funciones que necesites, las campañas publicitarias y el contenido para tus redes.",
      "¿Te puedo hacer unas preguntas para conocer mejor tus necesidades?",
    ].join("\n"),
  },
]

export function findStandardAnswer(text) {
  const incoming = normalizeText(text)
  if (!incoming) return null
  return (
    STANDARD_ANSWERS.find((item) => {
      const expected = normalizeText(item.match)
      return incoming === expected || incoming.includes(expected)
    }) || null
  )
}
