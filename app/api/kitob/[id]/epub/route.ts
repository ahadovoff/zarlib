import { getBook } from "@/lib/kitoblar"
import { getFullMatn } from "@/lib/matn"
import { toEpub } from "@/lib/matn-epub"
import { txtFileName } from "@/lib/matn-txt"

/** GET /api/kitob/[id]/epub — kitobni EPUB fayli sifatida beradi (telefon va elektron kitob o'qigichlar uchun). */
export async function GET(_request: Request, ctx: RouteContext<"/api/kitob/[id]/epub">) {
  const { id } = await ctx.params
  const book = await getBook(id)
  const matn = book?.holat === "matn" ? await getFullMatn(id) : null
  if (!book || !matn) return new Response("Kitob matni topilmadi.", { status: 404 })

  const m = book.manba
  const epub = toEpub(
    {
      id: book.id,
      nomi: book.nomi,
      muallif: book.muallif,
      til: book.til,
      tavsif: book.qisqa,
      manba: m ? [`Manba: ${m.nom}`, `Havola: ${m.havola}`, `Litsenziya: ${m.litsenziya}`, ...(m.izoh ? [`Izoh: ${m.izoh}`] : [])] : undefined,
    },
    matn
  )

  const name = txtFileName(book).replace(/\.txt$/, ".epub")
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "")
  return new Response(epub, {
    headers: {
      "Content-Type": "application/epub+zip",
      "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
