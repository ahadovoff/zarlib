import { cookies } from "next/headers"

import {
  cookieOptions,
  createSession,
  isSameOrigin,
  PENDING_COOKIE,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  verifyLoginCode,
} from "@/lib/auth"

/**
 * POST /api/auth/verify — 2-qadam: 6 xonali kodni serverda tekshiradi.
 * To'g'ri bo'lsa sessiya ochiladi va "session" cookie beriladi.
 * Javobdagi `reason`: "wrong" — kod xato; "locked" — 5 ta xato, kod bekor qilindi; "expired" — muddati o'tgan.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })

  const store = await cookies()
  const pending = store.get(PENDING_COOKIE)?.value
  const body = await request.json().catch(() => null)
  const code = String(body?.code ?? "")

  if (!pending) {
    return Response.json({ error: "Kod muddati o'tgan. Qaytadan kiring.", reason: "expired" }, { status: 401 })
  }

  const result = await verifyLoginCode(pending, code)
  if (!result.ok) {
    if (result.reason !== "wrong") store.delete(PENDING_COOKIE)
    const error =
      result.reason === "wrong"
        ? "Kod mos kelmadi."
        : result.reason === "locked"
          ? "5 marta xato kiritildi, kod bekor qilindi. Qaytadan kiring."
          : "Kod muddati o'tgan. Qaytadan kiring."
    return Response.json({ error, reason: result.reason }, { status: 401 })
  }

  store.delete(PENDING_COOKIE)
  store.set(SESSION_COOKIE, await createSession(result.userId), cookieOptions(SESSION_TTL_MS))
  return Response.json({ ok: true })
}
