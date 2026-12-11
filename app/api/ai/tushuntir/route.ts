import { aiOqimJavobi } from "@/lib/ai"
import { tushuntirTizimi } from "@/lib/ai-kontekst"
import { aiFoydalanuvchi, jsonTana, tilKorsatmasi, xato } from "@/lib/ai-route"
import { AI_MATN_MAX } from "@/lib/ai-shared"
import { getBook } from "@/lib/kitoblar"

const KONTEKST_MAX = 4000

/**
 * POST /api/ai/tushuntir — o'qish oynasida belgilangan parchani tushuntirish.
 * Tana: { bookId, bob, tanlangan, kontekst } — kontekst: atrofdagi 2–3 xatboshi.
 */
export async function POST(request: Request) {
  const g = await aiFoydalanuvchi(request)
  if ("response" in g) return g.response

  const body = await jsonTana(request)
  const bookId = typeof body?.bookId === "string" ? body.bookId : ""
  const book = bookId ? await getBook(bookId) : undefined
  if (!book || book.holat !== "matn") return xato("Kitob topilmadi.", 404)

  const tanlangan = typeof body?.tanlangan === "string" ? body.tanlangan.replace(/\s+/g, " ").trim() : ""
  if (!tanlangan) return xato("Matndan so'z yoki jumla belgilang.")
  if (tanlangan.length > AI_MATN_MAX) return xato(`Belgilangan matn ${AI_MATN_MAX} belgidan oshmasin — qisqaroq parcha tanlang.`)
  const kontekst = typeof body?.kontekst === "string" ? body.kontekst.trim().slice(0, KONTEKST_MAX) : ""
  const bob = typeof body?.bob === "number" && Number.isInteger(body.bob) && body.bob > 0 ? body.bob : null

  return aiOqimJavobi({
    userId: g.user.id,
    tur: "tushuntir",
    system: tushuntirTizimi(book) + tilKorsatmasi(body),
    messages: [
      {
        role: "user",
        content: `${bob ? `${bob}-bobdan. ` : ""}Atrofdagi matn:\n"""\n${kontekst || tanlangan}\n"""\n\nBelgilangan parcha: «${tanlangan}»\n\nShu parchani tushuntir.`,
      },
    ],
    maxTokens: 450,
    signal: request.signal,
  })
}
