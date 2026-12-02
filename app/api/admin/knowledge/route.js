import { requireAdmin, unauthorizedResponse } from "@/lib/auth/server"
import { invalidateKnowledgeCache } from "@/lib/ai/knowledge-store"
import {
  createBotKnowledgeEntry,
  deleteBotKnowledgeEntry,
  getBotKnowledgeEntries,
  updateBotKnowledgeEntry,
} from "@/lib/tools/db"

function badRequest(message) {
  return Response.json({ error: message }, { status: 400 })
}

function parseKeywords(value) {
  const list = Array.isArray(value)
    ? value
    : String(value || "").split(",")
  return list.map((item) => String(item).trim()).filter(Boolean)
}

function parseEntry(body = {}) {
  const topic = String(body.topic || "").trim()
  const content = String(body.content || "").trim()
  const keywords = parseKeywords(body.keywords)
  if (!topic) return { error: "El tema es obligatorio" }
  if (!content) return { error: "El contenido es obligatorio" }
  return { topic, content, keywords }
}

export async function GET(req) {
  try {
    const admin = await requireAdmin(req)
    if (!admin) return unauthorizedResponse()

    const entries = await getBotKnowledgeEntries()
    return Response.json({ entries })
  } catch (error) {
    console.error(error)
    return Response.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(req) {
  try {
    const admin = await requireAdmin(req)
    if (!admin) return unauthorizedResponse()

    const body = await req.json().catch(() => ({}))
    const parsed = parseEntry(body)
    if (parsed.error) return badRequest(parsed.error)

    const entry = await createBotKnowledgeEntry({ ...parsed, updatedBy: admin.uid })
    invalidateKnowledgeCache()
    return Response.json({ entry }, { status: 201 })
  } catch (error) {
    console.error(error)
    return Response.json({ error: error.message }, { status: 500 })
  }
}

export async function PUT(req) {
  try {
    const admin = await requireAdmin(req)
    if (!admin) return unauthorizedResponse()

    const body = await req.json().catch(() => ({}))
    const id = Number(body.id)
    if (!Number.isInteger(id) || id <= 0) return badRequest("id inválido")

    const parsed = parseEntry(body)
    if (parsed.error) return badRequest(parsed.error)

    const entry = await updateBotKnowledgeEntry(id, {
      ...parsed,
      isActive: body.isActive !== false,
      updatedBy: admin.uid,
    })
    if (!entry) return Response.json({ error: "Entrada no encontrada" }, { status: 404 })

    invalidateKnowledgeCache()
    return Response.json({ entry })
  } catch (error) {
    console.error(error)
    return Response.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(req) {
  try {
    const admin = await requireAdmin(req)
    if (!admin) return unauthorizedResponse()

    const id = Number(new URL(req.url).searchParams.get("id"))
    if (!Number.isInteger(id) || id <= 0) return badRequest("id inválido")

    const deleted = await deleteBotKnowledgeEntry(id)
    if (!deleted) return Response.json({ error: "Entrada no encontrada" }, { status: 404 })

    invalidateKnowledgeCache()
    return Response.json({ success: true })
  } catch (error) {
    console.error(error)
    return Response.json({ error: error.message }, { status: 500 })
  }
}
