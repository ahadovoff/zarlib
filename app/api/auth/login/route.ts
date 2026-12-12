import { cookies } from "next/headers"

import {
  checkPassword,
  clearLoginFails,
  CODE_TTL_MS,
  cookieOptions,
  isLoginLocked,
  isBlocked,
  isSameOrigin,
  issueLoginCode,
  PENDING_COOKIE,
  recordLoginFail,
} from "@/lib/auth"
import { sendLoginCode } from "@/lib/mail"
import { tCookie } from "@/lib/til/cookie"

/**
 * POST /api/auth/login — 1-qadam: pochta va parolni tekshiradi.
 * To'g'ri bo'lsa 6 xonali kod yaratib pochtaga yuboradi va brauzerga
 * "pending" cookie beradi (kod qaysi kirish urinishiga tegishli ekanini bildiradi).
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })

  const body = await request.json().catch(() => null)
  const email = String(body?.email ?? "")
    .trim()
    .toLowerCase()
  const password = String(body?.password ?? "")
  if (!email || !password) return Response.json({ error: "Pochta va parolni kiriting." }, { status: 400 })

  if (await isLoginLocked(email)) {
    return Response.json({ error: "Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring." }, { status: 429 })
  }

  const user = await checkPassword(email, password)
  // Pochta yo'qmi yoki parol xatomi — farqini aytmaymiz.
  if (!user) {
    await recordLoginFail(email)
    return Response.json({ error: "Pochta yoki parol noto'g'ri." }, { status: 401 })
  }
  await clearLoginFails(email)
  if (await isBlocked(user.id)) {
    return Response.json({ error: "Hisobingiz bloklangan. Savollar bo'lsa, sayt ma'muriyatiga yozing." }, { status: 403 })
  }

  const { pendingToken, code } = await issueLoginCode(user.id)
  try {
    await sendLoginCode(user.email, user.name, code, await tCookie())
  } catch (err) {
    console.error("[zarlib] Kod yuborilmadi:", err)
    return Response.json({ error: "Kodni pochtaga yuborib bo'lmadi." }, { status: 502 })
  }

  ;(await cookies()).set(PENDING_COOKIE, pendingToken, cookieOptions(CODE_TTL_MS))
  return Response.json({ ok: true })
}
