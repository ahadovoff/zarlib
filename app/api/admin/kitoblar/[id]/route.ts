import { guardAdminApi } from "@/lib/admin"
import { kitobniOchir, kitobniSaqla } from "@/lib/admin-kitob"

/** Kitobni tahrirlash (id o'zgarmaydi) */
export async function PUT(request: Request, ctx: RouteContext<"/api/admin/kitoblar/[id]">) {
  const g = await guardAdminApi(request)
  if ("response" in g) return g.response
  const { id } = await ctx.params

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return Response.json({ errors: { umumiy: "Forma ma'lumotini o'qib bo'lmadi" } }, { status: 400 })
  }
  const res = await kitobniSaqla(form, id)
  if (!res.ok) return Response.json({ errors: res.errors }, { status: res.status })
  return Response.json({ id: res.id })
}

/** Kitobni o'chirish (matni, yuklangan muqovasi va foydalanuvchilar kutubxonasidagi yozuvlari bilan) */
export async function DELETE(request: Request, ctx: RouteContext<"/api/admin/kitoblar/[id]">) {
  const g = await guardAdminApi(request)
  if ("response" in g) return g.response
  const { id } = await ctx.params
  const ok = await kitobniOchir(id)
  if (!ok) return Response.json({ error: "Kitob topilmadi" }, { status: 404 })
  return Response.json({ ok: true })
}
