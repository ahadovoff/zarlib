import { isSameOrigin } from "@/lib/auth"
import { getBook } from "@/lib/kitoblar"
import { addIfMissing } from "@/lib/library"
import { getProgress } from "@/lib/progress"
import { getCurrentUser } from "@/lib/session"

/**
 * POST /api/oqish/[id] — o'qish oynasi ochilganda chaqiriladi.
 * Kirgan foydalanuvchi uchun: bazadagi qolgan joyni qaytaradi va kitob kutubxonada
 * bo'lmasa — avtomatik "O'qilmoqda" ga qo'shadi.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/oqish/[id]">) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })

  const { id } = await ctx.params
  const book = await getBook(id)
  if (!book || book.holat !== "matn") return Response.json({ error: "Kitob topilmadi." }, { status: 404 })

  const user = await getCurrentUser()
  if (!user) return Response.json({ loggedIn: false, progress: null })

  const added = await addIfMissing(user.id, id, "oqilmoqda")
  return Response.json({ loggedIn: true, progress: await getProgress(user.id, id), added })
}
