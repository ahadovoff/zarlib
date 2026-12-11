import { aiOqimJavobi } from "@/lib/ai"
import { katalogMatni, yordamchiTizimi } from "@/lib/ai-kontekst"
import { aiFoydalanuvchi, jsonTana, tilKorsatmasi, xato } from "@/lib/ai-route"
import { AI_MATN_MAX, AI_TARIX_MAX, type AiXabar } from "@/lib/ai-shared"
import { getAllBooks } from "@/lib/kitoblar"
import { getSavedList } from "@/lib/library"

/**
 * POST /api/ai/yordamchi — "ZARLIB yordamchisi" suhbati. Tana: { messages: [{role, content}] }.
 * Javob — oqim (text/plain). Tarixdan faqat oxirgi 10 ta xabar olinadi.
 */
export async function POST(request: Request) {
  const g = await aiFoydalanuvchi(request)
  if ("response" in g) return g.response

  const body = await jsonTana(request)
  const raw = Array.isArray(body?.messages) ? (body.messages as unknown[]) : null
  if (!raw || raw.length === 0) return xato("Savol yozilmagan.")

  const messages: AiXabar[] = raw
    .slice(-AI_TARIX_MAX)
    .map((m) => m as { role?: unknown; content?: unknown })
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .map((m) => ({
      role: m.role as AiXabar["role"],
      // Eski javoblar uzun bo'lishi mumkin — modelga qisqartirib yuboramiz
      content: (m.content as string).trim().slice(0, m.role === "user" ? AI_MATN_MAX : 4000),
    }))
  // Suhbat foydalanuvchi xabari bilan boshlanib, u bilan tugashi kerak
  while (messages.length && messages[0].role !== "user") messages.shift()
  const oxirgi = raw[raw.length - 1] as { role?: unknown; content?: unknown }
  if (!messages.length || messages[messages.length - 1].role !== "user") return xato("Savol yozilmagan.")
  if (typeof oxirgi.content === "string" && oxirgi.content.trim().length > AI_MATN_MAX) {
    return xato(`Xabar ${AI_MATN_MAX} belgidan oshmasin.`)
  }

  const books = await getAllBooks()
  const nomi = new Map(books.map((b) => [b.id, `${b.nomi} (${b.id})`]))
  const saqlangan = await getSavedList(g.user.id)
  const royxat = (status: string) =>
    saqlangan.filter((s) => s.status === status).map((s) => nomi.get(s.book_id)).filter((x): x is string => Boolean(x))

  return aiOqimJavobi({
    userId: g.user.id,
    tur: "yordamchi",
    system: yordamchiTizimi({
      katalog: katalogMatni(books),
      ism: g.user.name,
      oqilgan: royxat("oqildi"),
      oqilmoqda: royxat("oqilmoqda"),
    }) + tilKorsatmasi(body),
    messages,
    maxTokens: 700,
    signal: request.signal,
  })
}
