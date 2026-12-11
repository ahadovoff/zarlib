import { cookies } from "next/headers"
import { after } from "next/server"

import { CODE_TTL_MS, cookieOptions, isSameOrigin } from "@/lib/auth"
import { sendResetCode } from "@/lib/mail"
import { tCookie } from "@/lib/til/cookie"
import { RESET_COOKIE, startPasswordReset } from "@/lib/password-reset"
import { isValidEmail } from "@/lib/register-rules"

/**
 * POST /api/auth/reset/request — 1-qadam: pochtaga 6 xonali kod yuboradi.
 * Pochta ro'yxatda bo'lsa ham, bo'lmasa ham javob bir xil — farqi bilinmaydi.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })

  const body = await request.json().catch(() => null)
  const email = String(body?.email ?? "").trim().toLowerCase()
  if (!email) return Response.json({ errors: { email: "Elektron pochtani kiriting." } }, { status: 400 })
  if (!isValidEmail(email)) return Response.json({ errors: { email: "Elektron pochta manzili noto'g'ri." } }, { status: 400 })

  const result = await startPasswordReset(email)
  if (!result.ok) {
    const min = Math.ceil(result.retryAfterSec / 60)
    const error =
      result.retryAfterSec <= 60
        ? `Kod yaqinda so'ralgan. ${result.retryAfterSec} soniyadan keyin qayta urinib ko'ring.`
        : `Juda ko'p urinish. ${min} daqiqadan keyin qayta urinib ko'ring.`
    return Response.json(
      { error, retryAfter: result.retryAfterSec },
      { status: 429, headers: { "Retry-After": String(result.retryAfterSec) } }
    )
  }

  ;(await cookies()).set(RESET_COOKIE, result.token, cookieOptions(CODE_TTL_MS))
  const mail = result.mail
  if (mail) {
    const t = await tCookie()
    after(() => sendResetCode(mail.to, mail.name, mail.code, t).catch((err) => console.error("[zarlib] Tiklash kodi yuborilmadi:", err)))
  }
  return Response.json({ ok: true })
}
