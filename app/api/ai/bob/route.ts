import { aiOqimJavobi } from "@/lib/ai"
import { bobKonteksti, bobSuhbatTizimi, type BobTuri } from "@/lib/ai-kontekst"
import { aiFoydalanuvchi, jsonTana, tilKorsatmasi, xato } from "@/lib/ai-route"
import { AI_MATN_MAX, AI_TARIX_MAX, type AiXabar } from "@/lib/ai-shared"
import { getBook } from "@/lib/kitoblar"
import { getMatnInfo } from "@/lib/matn"
import { htmlToText } from "@/lib/sanitize"

const TURLAR = new Set<BobTuri>(["mazmun", "qahramonlar", "voqealar", "sozlar", "erkin"])

/**
 * POST /api/ai/bob — o'qish oynasida aynan shu bob bo'yicha AI bilan suhbat.
 * Tana: { bookId, bob, turi: "mazmun" | "qahramonlar" | "voqealar" | "sozlar" | "erkin", xabarlar: [{ role, content }], til }
 * Oxirgi xabar — foydalanuvchiniki. Javob — oqim (text/plain).
 */
export async function POST(request: Request) {
  const g = await aiFoydalanuvchi(request)
  if ("response" in g) return g.response

  const body = await jsonTana(request, 96 * 1024)
  const bookId = typeof body?.bookId === "string" ? body.bookId : ""
  const book = bookId ? await getBook(bookId) : undefined
  const info = book?.holat === "matn" ? await getMatnInfo(bookId) : null
  if (!book || !info) return xato("Kitob topilmadi.", 404)
  const bob = Number(body?.bob)
  if (!Number.isInteger(bob) || bob < 1 || bob > info.boblar.length) return xato("Bob topilmadi.", 404)
  const turi = (typeof body?.turi === "string" && TURLAR.has(body.turi as BobTuri) ? body.turi : "erkin") as BobTuri

  // Suhbat tarixi: oxirgi xabarlar, navbatma-navbat, oxirgisi foydalanuvchiniki
  const xom = Array.isArray(body?.xabarlar) ? (body.xabarlar as unknown[]) : []
  const xabarlar: AiXabar[] = []
  for (const x of xom.slice(-AI_TARIX_MAX)) {
    const r = x as { role?: unknown; content?: unknown }
    if ((r.role !== "user" && r.role !== "assistant") || typeof r.content !== "string" || !r.content.trim()) continue
    const content = r.role === "user" ? r.content.trim() : r.content.trim().slice(0, 4000)
    if (r.role === "user" && content.length > AI_MATN_MAX) return xato(`Savol ${AI_MATN_MAX} belgidan oshmasin.`)
    if (xabarlar.length && xabarlar[xabarlar.length - 1].role === r.role) xabarlar[xabarlar.length - 1] = { role: r.role, content }
    else xabarlar.push({ role: r.role, content })
  }
  while (xabarlar.length && xabarlar[0].role !== "user") xabarlar.shift()
  if (!xabarlar.length || xabarlar[xabarlar.length - 1].role !== "user") return xato("Savol yozilmagan.")

  const kontekst = await bobKonteksti(book.id, bob, xabarlar[xabarlar.length - 1].content, turi)
  if (!kontekst) return xato("Bob matni topilmadi.", 404)

  return aiOqimJavobi({
    userId: g.user.id,
    tur: "bob",
    system:
      bobSuhbatTizimi({
        book,
        bob,
        sarlavha: htmlToText(info.boblar[bob - 1]?.sarlavha ?? "").trim(),
        jami: info.boblar.length,
        matn: kontekst.matn,
        toliq: kontekst.toliq,
        turi,
      }) + tilKorsatmasi(body),
    messages: xabarlar,
    maxTokens: turi === "erkin" ? 700 : 1000,
    signal: request.signal,
  })
}
