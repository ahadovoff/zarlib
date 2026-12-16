import { apiJson, apiOptions, apiXato, kitobToliq } from "@/lib/api-v1"
import { getBook } from "@/lib/kitoblar"
import { getMatnInfo } from "@/lib/matn"
import { htmlToText } from "@/lib/sanitize"
import { saytManzili } from "@/lib/sayt"
import { getSharhStat } from "@/lib/sharhlar"

/** GET /api/v1/kitoblar/{id} — bitta kitob: to'liq ma'lumot, mundarija (boblar ro'yxati) va o'rtacha baho */
export async function GET(_request: Request, ctx: RouteContext<"/api/v1/kitoblar/[id]">) {
  const { id } = await ctx.params
  const book = await getBook(id)
  if (!book) return apiXato("Kitob topilmadi.", 404)

  const [info, baho] = await Promise.all([book.holat === "matn" ? getMatnInfo(id) : null, getSharhStat(id)])
  return apiJson({
    ...kitobToliq(book),
    baho: { ortacha: Math.round(baho.ortacha * 10) / 10, soni: baho.soni },
    boblar: (info?.boblar ?? []).map((b, i) => ({
      raqam: i + 1,
      sarlavha: htmlToText(b.sarlavha).trim(),
      havola: `${saytManzili()}/api/v1/kitoblar/${id}/boblar/${i + 1}`,
    })),
  })
}

/** Brauzerning oldindan so'rovi (CORS) */
export const OPTIONS = apiOptions
