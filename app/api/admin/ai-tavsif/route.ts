import { guardAdminApi } from "@/lib/admin"
import { aiMatn, aiOchiqEmas } from "@/lib/ai"
import { aiYoqilgan } from "@/lib/ai-config"
import { adminTavsifTizimi, kitobBolaklari } from "@/lib/ai-kontekst"
import { jsonTana, xato } from "@/lib/ai-route"
import { ID_PATTERN } from "@/lib/slug"

const MATN_MAX = 14_000

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "")

/** Butun kitobdan teng oraliqda parchalar (boshi albatta kiradi) */
async function saqlanganMatndan(id: string): Promise<string> {
  const ind = await kitobBolaklari(id)
  if (!ind) return ""
  const { bolaklar } = ind
  const out: string[] = []
  let hajm = 0
  const qadam = Math.max(1, Math.floor(bolaklar.length / 10))
  for (let i = 0; i < bolaklar.length && hajm < MATN_MAX; i += qadam) {
    out.push(`[${bolaklar[i].bob}-bob] ${bolaklar[i].matn}`)
    hajm += bolaklar[i].matn.length
  }
  return out.join("\n\n").slice(0, MATN_MAX)
}

/**
 * POST /api/admin/ai-tavsif — kitob matnidan qisqa va batafsil tavsif QORALAMASI (faqat admin).
 * Tana: { id?, nomi, muallif, janr?, yil?, matn? } — matn: yangi yuklangan .txt dan parchalar.
 * Hech narsa saqlanmaydi: admin qoralamani tekshirib, formani o'zi saqlaydi.
 */
export async function POST(request: Request) {
  const g = await guardAdminApi(request)
  if ("response" in g) return g.response
  if (!aiYoqilgan()) return aiOchiqEmas()

  const body = await jsonTana(request, 128 * 1024)
  if (!body) return xato("So'rovni o'qib bo'lmadi.")
  const nomi = str(body.nomi, 200)
  const muallif = str(body.muallif, 120)
  if (!nomi) return xato("Avval kitob nomini kiriting.")

  let matn = typeof body.matn === "string" ? body.matn.slice(0, MATN_MAX).trim() : ""
  const id = typeof body.id === "string" && ID_PATTERN.test(body.id) ? body.id : ""
  if (!matn && id) matn = await saqlanganMatndan(id)
  if (matn.length < 200) return xato("Tavsif yozish uchun avval kitob matnini (.txt) yuklang.")

  const res = await aiMatn({
    userId: g.user.id,
    tur: "admin-tavsif",
    system: adminTavsifTizimi(),
    messages: [
      {
        role: "user",
        content: `Nomi: ${nomi}\nMuallif: ${muallif || "—"}\nJanr: ${str(body.janr, 60) || "—"}\nYil: ${str(body.yil, 30) || "—"}\n\nMATN PARCHALARI:\n${matn}`,
      },
    ],
    maxTokens: 1000,
    signal: request.signal,
  })
  if (!res.ok) return res.response

  // Model ba'zan JSON atrofida izoh yoki ```json yozadi — birinchi {...} ni olamiz
  const m = res.text.match(/\{[\s\S]*\}/)
  let data: { qisqa?: unknown; tavsif?: unknown } = {}
  try {
    data = m ? JSON.parse(m[0]) : {}
  } catch {
    /* pastda tekshiriladi */
  }
  const qisqa = typeof data.qisqa === "string" ? data.qisqa.trim().slice(0, 300) : ""
  const tavsif = typeof data.tavsif === "string" ? data.tavsif.replace(/\r\n?/g, "\n").trim().slice(0, 10_000) : ""
  if (!qisqa || !tavsif) {
    console.error("[zarlib] AI tavsif: javobni JSON sifatida o'qib bo'lmadi")
    return xato("AI javobini o'qib bo'lmadi. Qayta urinib ko'ring.", 502)
  }
  return Response.json({ qisqa, tavsif })
}
