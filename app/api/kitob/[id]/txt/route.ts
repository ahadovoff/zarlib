import { getBook } from "@/lib/kitoblar"
import { getFullMatn } from "@/lib/matn"
import { toTxt, txtFileName } from "@/lib/matn-txt"

/** GET /api/kitob/[id]/txt — kitob matnini oddiy matn (UTF-8) fayli sifatida beradi. */
export async function GET(_request: Request, ctx: RouteContext<"/api/kitob/[id]/txt">) {
  const { id } = await ctx.params
  const book = await getBook(id)
  const matn = book?.holat === "matn" ? await getFullMatn(id) : null
  if (!book || !matn) return new Response("Kitob matni topilmadi.", { status: 404 })

  const name = txtFileName(book)
  // ASCII zaxira nomi + UTF-8 nomi (RFC 5987) — o'zbek harflari ham to'g'ri chiqadi
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "")
  return new Response(toTxt(book, matn), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
