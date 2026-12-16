import { apiJson, apiOptions, kitobQisqa } from "@/lib/api-v1"
import { getAllBooks } from "@/lib/kitoblar"

/** Kichik harf va tutuq belgilarisiz — qidiruvda "O'tkan" va "otkan" bir xil topilsin */
const oddiy = (s: string) => s.toLowerCase().replace(/[ʻʼ‘’`'´]/g, "")

/**
 * GET /api/v1/kitoblar — kitoblar ro'yxati.
 * Parametrlar: q (nomi yoki muallif bo'yicha qidiruv), janr, muallif, til (uz | ru | en), sahifa (1 dan), soni (1..100, standart 20).
 */
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams
  const q = oddiy(p.get("q")?.trim() ?? "")
  const janr = p.get("janr")?.trim()
  const muallif = p.get("muallif")?.trim()
  const til = p.get("til")?.trim()
  const soni = Math.min(100, Math.max(1, Number.parseInt(p.get("soni") ?? "", 10) || 20))
  const sahifa = Math.max(1, Number.parseInt(p.get("sahifa") ?? "", 10) || 1)

  const topildi = (await getAllBooks()).filter(
    (b) =>
      (!q || oddiy(`${b.nomi} ${b.muallif}`).includes(q)) &&
      (!janr || b.janr === janr) &&
      (!muallif || b.muallif === muallif) &&
      (!til || (b.matnTili ?? "uz") === til)
  )
  return apiJson({
    jami: topildi.length,
    sahifa,
    soni,
    sahifalar: Math.max(1, Math.ceil(topildi.length / soni)),
    kitoblar: topildi.slice((sahifa - 1) * soni, sahifa * soni).map(kitobQisqa),
  })
}

/** Brauzerning oldindan so'rovi (CORS) */
export const OPTIONS = apiOptions
