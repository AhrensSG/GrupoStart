import { rankKnowledge } from "@/lib/ai/knowledge"
import { getBotKnowledgeEntries } from "@/lib/tools/db"

const CACHE_TTL_MS = Number(process.env.BOT_KNOWLEDGE_CACHE_TTL_MS || 60000)

let cache = { entries: null, at: 0 }
let warnedFallback = false

/** El panel admin llama esto después de cada alta/edición/baja. */
export function invalidateKnowledgeCache() {
  cache = { entries: null, at: 0 }
}

async function loadEntries() {
  const now = Date.now()
  if (cache.entries && now - cache.at < CACHE_TTL_MS) return cache.entries

  try {
    const rows = await getBotKnowledgeEntries({ onlyActive: true })
    const entries = rows.map((row) => ({
      id: row.id,
      topic: row.topic,
      keywords: row.keywords || [],
      content: row.content,
    }))
    // Aunque quede vacío, cacheamos para no golpear Postgres en cada mensaje.
    cache = { entries, at: now }
    if (entries.length === 0 && !warnedFallback) {
      console.warn("[knowledge] bot_knowledge vacía; usando KNOWLEDGE estático")
      warnedFallback = true
    }
    return entries
  } catch (error) {
    if (!warnedFallback) {
      console.error(
        "[knowledge] No se pudo leer bot_knowledge; usando KNOWLEDGE estático:",
        error.message
      )
      warnedFallback = true
    }
    return null
  }
}

/**
 * Igual que findKnowledge, pero lee la base editable desde el panel admin.
 * Si la tabla está vacía o la DB falla, rankKnowledge usa el KNOWLEDGE estático.
 */
export async function findKnowledgeForBot(query) {
  const entries = await loadEntries()
  return rankKnowledge(query, entries && entries.length ? entries : undefined)
}
