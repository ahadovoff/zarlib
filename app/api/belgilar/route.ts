import { isSameOrigin } from "@/lib/auth"
import { belgiQosh, kitobBelgilari } from "@/lib/belgilar"
import { BELGI_MATN_MAX } from "@/lib/belgilar-shared"
import { getBook } from "@/lib/kitoblar"
import { getMatnInfo } from "@/lib/matn"
import { getCurrentUser } from "@/lib/session"

const NO_STORE = { "Cache-Control": "no-store" }

/** GET /api/belgilar?kitob=id — shu kitobdagi xatcho'p va iqtiboslarim. Kirmagan bo'lsa { user: false }. */
export async function GET(request: Request) {
  const bookId = new URL(request.url).searchParams.get("kitob") ?? ""
  const user = await getCurrentUser()
  if (!user) return Response.json({ user: false, belgilar: [] }, { headers: NO_STORE })
  if (!/^[a-z0-9-]{1,120}$/.test(bookId)) return Response.json({ error: "Kitob ko'rsatilmagan." }, { status: 400 })
  return Response.json({ user: true, belgilar: await kitobBelgilari(user.id, bookId) }, { headers: NO_STORE })
}

/** POST /api/belgilar — { bookId, tur: "xatchop" | "iqtibos", bob, blok, matn } */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: "Saqlash uchun kiring.", reason: "kirish" }, { status: 401 })

  const text = await request.text().catch(() => "")
  if (text.length > 8000) return Response.json({ error: "Juda uzun." }, { status: 413 })
  let body: Record<string, unknown> | null = null
  try {
    body = JSON.parse(text)
  } catch {
    /* noto'g'ri JSON */
  }
  const bookId = typeof body?.bookId === "string" ? body.bookId : ""
  const tur = body?.tur === "xatchop" || body?.tur === "iqtibos" ? body.tur : null
  const bob = Number(body?.bob)
  const blok = Number(body?.blok ?? 0)
  const matn = typeof body?.matn === "string" ? body.matn.trim() : ""
  if (!tur || !Number.isInteger(bob) || bob < 1 || !Number.isInteger(blok) || blok < 0 || blok > 100000) {
    return Response.json({ error: "Noto'g'ri ma'lumot." }, { status: 400 })
  }
  if (!matn) return Response.json({ error: "Matn bo'sh." }, { status: 400 })
  if (tur === "iqtibos" && matn.length > BELGI_MATN_MAX) {
    return Response.json({ error: "Iqtibos 1000 belgidan oshmasin — qisqaroq parcha tanlang." }, { status: 400 })
  }

  const book = await getBook(bookId)
  const info = book?.holat === "matn" ? await getMatnInfo(bookId) : null
  if (!info || bob > info.boblar.length) return Response.json({ error: "Kitob topilmadi." }, { status: 404 })

  const belgi = await belgiQosh(user.id, { bookId, tur, bob, blok, matn })
  if (!belgi)
    return Response.json({ error: "Belgilar soni chegarasiga yetdi. Eskilarini o'chirib, qayta urinib ko'ring." }, { status: 429 })
  return Response.json({ ok: true, belgi })
}
