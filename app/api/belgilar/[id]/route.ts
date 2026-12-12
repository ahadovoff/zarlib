import { isSameOrigin } from "@/lib/auth"
import { belgiOchir } from "@/lib/belgilar"
import { getCurrentUser } from "@/lib/session"

/** DELETE /api/belgilar/{id} — o'z xatcho'pi yoki iqtibosini o'chirish */
export async function DELETE(request: Request, ctx: RouteContext<"/api/belgilar/[id]">) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: "Kirilmagan." }, { status: 401 })
  const id = Number((await ctx.params).id)
  if (!Number.isInteger(id) || id < 1) return Response.json({ error: "Noto'g'ri id." }, { status: 400 })
  const ok = await belgiOchir(user.id, id)
  return ok ? Response.json({ ok: true }) : Response.json({ error: "Topilmadi." }, { status: 404 })
}
