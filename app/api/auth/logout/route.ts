import { cookies } from "next/headers"

import { deleteSession, isSameOrigin, SESSION_COOKIE } from "@/lib/auth"

/** POST /api/auth/logout — sessiyani bazadan o'chiradi va bosh sahifaga qaytaradi. Oddiy HTML forma bilan ham ishlaydi. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Ruxsat yo'q." }, { status: 403 })

  const store = await cookies()
  await deleteSession(store.get(SESSION_COOKIE)?.value)
  store.delete(SESSION_COOKIE)
  return Response.redirect(new URL("/", request.url), 303)
}
