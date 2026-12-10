import { cookies } from "next/headers"

import { clearLoginFails, isSameOrigin, SESSION_COOKIE } from "@/lib/auth"
import { completePasswordReset, RESET_COOKIE } from "@/lib/password-reset"
import { checkNewPassword } from "@/lib/register-rules"

/**
 * POST /api/auth/reset/complete — 3-qadam: yangi parolni saqlaydi (kod oldin tasdiqlangan bo'lishi shart).
 * Shundan keyin foydalanuvchining barcha sessiyalari yopiladi — yangi parol bilan qayta kiradi.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })

  const body = await request.json().catch(() => null)
  const password = String(body?.password ?? "")
  const confirm = String(body?.confirm ?? "")
  const errors = checkNewPassword(password, confirm)
  if (Object.keys(errors).length > 0) return Response.json({ errors }, { status: 400 })

  const store = await cookies()
  const email = await completePasswordReset(store.get(RESET_COOKIE)?.value, password)
  if (!email) {
    store.delete(RESET_COOKIE)
    return Response.json(
      { error: "Tiklash muddati o'tgan. Pochtani qaytadan kiriting.", reason: "expired" },
      { status: 401 }
    )
  }
  store.delete(RESET_COOKIE)
  store.delete(SESSION_COOKIE)
  await clearLoginFails(email)
  return Response.json({ ok: true, email })
}
