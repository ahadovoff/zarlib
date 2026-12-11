import { aiOqimJavobi } from "@/lib/ai"
import { bolaklarMatni, kitobSavolTizimi, savolKonteksti, type SavolTuri } from "@/lib/ai-kontekst"
import { aiFoydalanuvchi, jsonTana, tilKorsatmasi, xato } from "@/lib/ai-route"
import { AI_MATN_MAX, AI_XATO_BELGI } from "@/lib/ai-shared"
import { bajar, qator } from "@/lib/db"
import { getBook } from "@/lib/kitoblar"

const TAYYOR: Record<Exclude<SavolTuri, "erkin">, string> = {
  mazmun: "Asarning qisqacha mazmunini aytib ber.",
  qahramonlar: "Asardagi asosiy qahramonlar kimlar?",
  "nima-haqida": "Bu asar nima haqida?",
  muallif: "Asar muallifi haqida gapirib ber.",
}
const TURLAR = new Set<SavolTuri>(["mazmun", "qahramonlar", "nima-haqida", "muallif", "erkin"])

/** Keshdagi javob: AI chaqirilmaydi va limitdan sarflanmaydi */
async function keshdan(bookId: string): Promise<{ javob: string; boblar: number[] } | null> {
  const r = await qator<{ javob: string; boblar: string }>(
    "SELECT javob, boblar FROM ai_kesh WHERE book_id = ? AND tur = 'mazmun'",
    [bookId]
  )
  return r ? { javob: r.javob, boblar: JSON.parse(r.boblar) as number[] } : null
}

/**
 * POST /api/ai/kitob/{id} — kitob haqida savol. Tana: { turi: "mazmun" | ... | "erkin", savol?: string }.
 * Javob — oqim (text/plain); `X-Kitob-Boblar` sarlavhasida modelga berilgan boblar (JSON).
 */
export async function POST(request: Request, ctx: RouteContext<"/api/ai/kitob/[id]">) {
  const g = await aiFoydalanuvchi(request)
  if ("response" in g) return g.response

  const { id } = await ctx.params
  const book = await getBook(id)
  if (!book || book.holat !== "matn") return xato("Bu kitobning matni yo'q.", 404)

  const body = await jsonTana(request)
  const turi = (typeof body?.turi === "string" && TURLAR.has(body.turi as SavolTuri) ? body.turi : "erkin") as SavolTuri
  let savol: string
  if (turi === "erkin") {
    savol = typeof body?.savol === "string" ? body.savol.trim() : ""
    if (!savol) return xato("Savol yozilmagan.")
    if (savol.length > AI_MATN_MAX) return xato(`Savol ${AI_MATN_MAX} belgidan oshmasin.`)
  } else {
    savol = TAYYOR[turi]
  }

  // Keshda o'zbekcha javob saqlanadi — rus tilida har gal yangidan yoziladi
  const rus = body?.til === "ru"
  if (turi === "mazmun" && !rus) {
    const k = await keshdan(book.id)
    if (k) {
      return new Response(k.javob, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Kitob-Boblar": JSON.stringify(k.boblar),
          "X-Keshdan": "1",
        },
      })
    }
  }

  const bolaklar = await savolKonteksti(book.id, savol, turi)
  if (!bolaklar) return xato("Kitob matnini o'qib bo'lmadi.", 500)
  const boblar = Array.from(new Set(bolaklar.map((b) => b.bob))).sort((a, b) => a - b)

  return aiOqimJavobi({
    userId: g.user.id,
    tur: turi === "mazmun" ? "mazmun" : "kitob",
    system: kitobSavolTizimi(book, turi, bolaklarMatni(bolaklar)) + tilKorsatmasi(body),
    messages: [{ role: "user", content: savol }],
    maxTokens: turi === "mazmun" ? 900 : 700,
    signal: request.signal,
    headers: { "X-Kitob-Boblar": JSON.stringify(boblar) },
    // "Qisqacha mazmuni" bir marta yaratiladi — keyingi so'rovlar bazadan (pul sarflanmaydi)
    onDone:
      turi === "mazmun" && !rus
        ? async (text) => {
            if (!text.trim() || text.includes(AI_XATO_BELGI) || /topilmadi/i.test(text)) return
            await bajar(
              "INSERT OR REPLACE INTO ai_kesh (book_id, tur, javob, boblar, created_at) VALUES (?, 'mazmun', ?, ?, ?)",
              [book.id, text, JSON.stringify(boblar), Date.now()]
            )
          }
        : undefined,
  })
}
