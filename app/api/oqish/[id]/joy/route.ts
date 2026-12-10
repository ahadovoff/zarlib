import { isSameOrigin } from "@/lib/auth"
import { getBook } from "@/lib/kitoblar"
import { getMatnInfo } from "@/lib/matn"
import { saveProgress } from "@/lib/progress"
import { getCurrentUser } from "@/lib/session"

const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n * 10) / 10))

/**
 * POST /api/oqish/[id]/joy — qolgan joyni bazaga saqlaydi: { bob, foiz, umumiy }.
 * navigator.sendBeacon bilan ham ishlaydi (tana matn sifatida keladi).
 * Vaqt server soatidan olinadi.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/oqish/[id]/joy">) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })

  const user = await getCurrentUser()
  if (!user) return Response.json({ error: "Kirilmagan." }, { status: 401 })

  const { id } = await ctx.params
  const book = await getBook(id)
  const info = book?.holat === "matn" ? await getMatnInfo(id) : null
  if (!info) return Response.json({ error: "Kitob topilmadi." }, { status: 404 })

  const body = await request
    .text()
    .then((t) => (t.length < 500 ? JSON.parse(t) : null))
    .catch(() => null)
  const bob = Number(body?.bob)
  const foiz = Number(body?.foiz)
  const umumiy = Number(body?.umumiy)
  if (!Number.isInteger(bob) || bob < 1 || bob > info.boblar.length || !Number.isFinite(foiz) || !Number.isFinite(umumiy)) {
    return Response.json({ error: "Noto'g'ri ma'lumot." }, { status: 400 })
  }

  await saveProgress(user.id, id, { bob, foiz: clamp(foiz), umumiy: clamp(umumiy), t: Date.now() })
  return Response.json({ ok: true })
}
