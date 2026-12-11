import { cookies } from "next/headers"
import { after } from "next/server"

import { CODE_TTL_MS, cookieOptions, isSameOrigin } from "@/lib/auth"
import { sendResetCode } from "@/lib/mail"
import { tCookie } from "@/lib/til/cookie"
import { RESET_COOKIE, resendResetCode } from "@/lib/password-reset"

/** POST /api/auth/reset/resend — shu urinish uchun yangi kod (eski kod bekor bo'ladi). 60 soniyada bir marta. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })

  const store = await cookies()
  const token = store.get(RESET_COOKIE)?.value
  const result = await resendResetCode(token)
  if (!result.ok) {
    if (result.reason === "cooldown") {
      return Response.json(
        { error: `Yangi kodni ${result.retryAfterSec} soniyadan keyin so'rash mumkin.`, reason: "cooldown", retryAfter: result.retryAfterSec },
        { status: 429, headers: { "Retry-After": String(result.retryAfterSec) } }
      )
    }
    store.delete(RESET_COOKIE)
    return Response.json({ error: "Kod muddati o'tgan. Pochtani qaytadan kiriting.", reason: "expired" }, { status: 401 })
  }

  store.set(RESET_COOKIE, token!, cookieOptions(CODE_TTL_MS))
  const mail = result.mail
  if (mail) {
    const t = await tCookie()
    after(() => sendResetCode(mail.to, mail.name, mail.code, t).catch((err) => console.error("[zarlib] Tiklash kodi qayta yuborilmadi:", err)))
  }
  return Response.json({ ok: true })
}
