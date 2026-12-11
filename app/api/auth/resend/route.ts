import { cookies } from "next/headers"

import { CODE_TTL_MS, cookieOptions, isSameOrigin, PENDING_COOKIE, reissueLoginCode } from "@/lib/auth"
import { sendLoginCode } from "@/lib/mail"
import { tCookie } from "@/lib/til/cookie"

/** POST /api/auth/resend — shu kirish urinishi uchun yangi kod yuboradi (eski kod bekor bo'ladi). 60 soniyada bir marta. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })

  const store = await cookies()
  const pending = store.get(PENDING_COOKIE)?.value
  if (!pending) return Response.json({ error: "Qaytadan kiring.", reason: "expired" }, { status: 401 })

  const result = await reissueLoginCode(pending)
  if ("error" in result) {
    if (result.error === "cooldown") {
      return Response.json(
        { error: `Yangi kodni ${result.retryAfterSec} soniyadan keyin so'rash mumkin.`, reason: "cooldown", retryAfter: result.retryAfterSec },
        { status: 429, headers: { "Retry-After": String(result.retryAfterSec) } }
      )
    }
    return Response.json({ error: "Qaytadan kiring.", reason: "expired" }, { status: 401 })
  }

  try {
    await sendLoginCode(result.user.email, result.user.name, result.code, await tCookie())
  } catch (err) {
    console.error("[zarlib] Kod qayta yuborilmadi:", err)
    return Response.json({ error: "Kodni pochtaga yuborib bo'lmadi." }, { status: 502 })
  }
  store.set(PENDING_COOKIE, pending, cookieOptions(CODE_TTL_MS))
  return Response.json({ ok: true })
}
