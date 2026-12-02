import { KNOWLEDGE, rankKnowledge } from "@/lib/ai/knowledge"
import { requireAdmin, unauthorizedResponse } from "@/lib/auth/server"
import { getBotKnowledgeEntries } from "@/lib/tools/db"

/**
 * "Probar consulta" del panel: devuelve exactamente lo que el bot encontraría
 * para un texto dado, usando las entradas activas de la DB (o el KNOWLEDGE
 * estático si todavía no hay nada cargado).
 */
export async function POST(req) {
  try {
    const admin = await requireAdmin(req)
    if (!admin) return unauthorizedResponse()

    const body = await req.json().catch(() => ({}))
    const query = String(body.query || "").trim()
    if (!query) return Response.json({ matches: [], source: "none" })

    let entries = []
    try {
      const rows = await getBotKnowledgeEntries({ onlyActive: true })
      entries = rows.map((row) => ({
        id: row.id,
        topic: row.topic,
        keywords: row.keywords || [],
        content: row.content,
      }))
    } catch (error) {
      console.error("[knowledge] preview sin DB:", error.message)
    }

    const fromDb = entries.length > 0
    const matches = rankKnowledge(query, fromDb ? entries : KNOWLEDGE).slice(0, 10)
    return Response.json({
      matches: matches.map((match) => ({
        id: match.id || null,
        topic: match.topic,
        content: match.content,
      })),
      source: fromDb ? "db" : "static",
    })
  } catch (error) {
    console.error(error)
    return Response.json({ error: error.message }, { status: 500 })
  }
}
