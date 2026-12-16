import { apiJson, apiOptions, apiXato } from "@/lib/api-v1"
import { getBook } from "@/lib/kitoblar"
import { getBob } from "@/lib/matn"
import { htmlToText } from "@/lib/sanitize"

/** Xatboshi turi: p — oddiy matn, s — she'r, c — markazdagi (sarlavha, epigraf) */
const TUR = { p: "matn", s: "sher", c: "markaz" } as const

/** GET /api/v1/kitoblar/{id}/boblar/{raqam} — bitta bob matni (xatboshilar ro'yxati, oddiy matn ko'rinishida) */
export async function GET(_request: Request, ctx: RouteContext<"/api/v1/kitoblar/[id]/boblar/[n]">) {
  const { id, n } = await ctx.params
  const book = await getBook(id)
  if (!book) return apiXato("Kitob topilmadi.", 404)
  if (book.holat !== "matn") return apiXato("Bu kitobning to'liq matni yo'q.", 404)
  const raqam = Number(n)
  const bob = Number.isInteger(raqam) && raqam > 0 ? await getBob(id, raqam) : null
  if (!bob) return apiXato("Bob topilmadi.", 404)

  return apiJson({
    kitob: { id: book.id, nomi: book.nomi, muallif: book.muallif, til: book.matnTili ?? "uz" },
    raqam: bob.raqam,
    jami: bob.jami,
    sarlavha: htmlToText(bob.sarlavha).trim(),
    xatboshilar: bob.bloklar.map((b) => ({ tur: TUR[b.t] ?? "matn", matn: htmlToText(b.html).trim() })).filter((x) => x.matn),
    izohlar: bob.izohlar.map((z) => htmlToText(z).trim()),
    oldingi: bob.raqam > 1 ? bob.raqam - 1 : null,
    keyingi: bob.raqam < bob.jami ? bob.raqam + 1 : null,
  })
}

/** Brauzerning oldindan so'rovi (CORS) */
export const OPTIONS = apiOptions
