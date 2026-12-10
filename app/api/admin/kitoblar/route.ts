import { guardAdminApi } from "@/lib/admin"
import { kitobniSaqla } from "@/lib/admin-kitob"

/** Yangi kitob qo'shish (multipart/form-data: maydonlar + ixtiyoriy muqova va .txt fayl) */
export async function POST(request: Request) {
  const g = await guardAdminApi(request)
  if ("response" in g) return g.response

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return Response.json({ errors: { umumiy: "Forma ma'lumotini o'qib bo'lmadi" } }, { status: 400 })
  }
  const res = await kitobniSaqla(form)
  if (!res.ok) return Response.json({ errors: res.errors }, { status: res.status })
  return Response.json({ id: res.id }, { status: 201 })
}
