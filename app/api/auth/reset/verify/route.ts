import { cookies } from "next/headers"

import { cookieOptions, isSameOrigin } from "@/lib/auth"
import { RESET_COOKIE, RESET_PASSWORD_TTL_MS, verifyResetCode } from "@/lib/password-reset"

/**
 * POST /api/auth/reset/verify — 2-qadam: kodni serverda tekshiradi.
 * `reason`: "wrong" — kod xato; "locked" — 5 ta xato, kod bekor; "expired" — muddati o'tgan.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })

  const store = await cookies()
  const token = store.get(RESET_COOKIE)?.value
  const body = await request.json().catch(() => null)
  const code = String(body?.code ?? "").trim()

  const result = await verifyResetCode(token, code)
  if (!result.ok) {
    if (result.reason !== "wrong") store.delete(RESET_COOKIE)
    const error =
      result.reason === "wrong"
        ? "Kod mos kelmadi. Qayta urinib ko'ring."
        : result.reason === "locked"
          ? "5 marta xato kiritildi, kod bekor qilindi. Pochtani qaytadan kiriting."
          : "Kod muddati o'tgan. Pochtani qaytadan kiriting."
    return Response.json({ error, reason: result.reason }, { status: 401 })
  }
  // Yangi parol qo'yish uchun yana 10 daqiqa
  store.set(RESET_COOKIE, token!, cookieOptions(RESET_PASSWORD_TTL_MS))
  return Response.json({ ok: true })
}
