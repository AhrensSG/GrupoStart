import test from "node:test"
import assert from "node:assert/strict"
import { KNOWLEDGE, findKnowledge, rankKnowledge } from "./knowledge.js"

const ENTRIES = [
  {
    topic: "Costo de Motor de Ventas",
    keywords: ["precio", "cuánto cuesta", "inversión"],
    content: "El precio depende de las funciones que necesites.",
  },
  {
    topic: "Plazo de instalación",
    keywords: ["instalación", "cuánto tiempo"],
    content: "El plazo estimado es de 3 a 4 semanas.",
  },
]

test("rankKnowledge matches an entry by its keywords", () => {
  const found = rankKnowledge("¿cuánto cuesta el motor de ventas?", ENTRIES)
  assert.deepEqual(found.map((entry) => entry.topic), ["Costo de Motor de Ventas"])
})

test("rankKnowledge matches an entry by its topic", () => {
  const found = rankKnowledge("necesito saber el plazo de instalación", ENTRIES)
  assert.deepEqual(found.map((entry) => entry.topic), ["Plazo de instalación"])
})

test("rankKnowledge returns no entries for unrelated text", () => {
  assert.deepEqual(rankKnowledge("color de la oficina", ENTRIES), [])
})

test("findKnowledge keeps matching the static KNOWLEDGE array", () => {
  const found = findKnowledge("quiénes son los fundadores")
  assert.ok(found.some((entry) => entry.topic === "Fundadores"))
  assert.ok(found.length > 0)
  assert.ok(KNOWLEDGE.length > 0)
})
