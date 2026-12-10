import { after } from "next/server"

import { createUser, isSameOrigin } from "@/lib/auth"
import { sendAccountExistsNotice } from "@/lib/mail"
import { checkRegisterAll } from "@/lib/register-rules"

/**
 * POST /api/auth/register — yangi foydalanuvchini bazaga yozadi (parol bcrypt bilan).
 * Pochta allaqachon ro'yxatda bo'lsa ham javob bir xil (201) — pochta borligi oshkor bo'lmaydi;
 * buning o'rniga pochta egasiga ogohlantirish xati yuboriladi.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })

  const body = await request.json().catch(() => null)
  const values = {
    name: String(body?.name ?? ""),
    email: String(body?.email ?? ""),
    password: String(body?.password ?? ""),
    confirm: String(body?.confirm ?? ""),
  }
  const errors = checkRegisterAll(values)
  if (Object.keys(errors).length > 0) return Response.json({ errors }, { status: 400 })

  const email = values.email.trim().toLowerCase()
  const user = await createUser(values.name.trim(), email, values.password)
  if (!user) {
    // Xat javobdan KEYIN yuboriladi — javob vaqtidan ham pochta borligini bilib bo'lmasin.
    after(() =>
      sendAccountExistsNotice(email).catch((err) => console.error("[zarlib] Ogohlantirish xati yuborilmadi:", err))
    )
  }
  return Response.json({ ok: true }, { status: 201 })
}
