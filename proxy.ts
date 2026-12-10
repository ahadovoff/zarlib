import { NextResponse, type NextRequest } from "next/server"

import { isAdminSession, kitobHolati } from "@/lib/proxy-db"

/** Mavjud bo'lmagan ichki manzil — Next.js uni app/not-found.tsx bilan, 404 status bilan ko'rsatadi */
const NOT_FOUND_PATH = "/_topilmadi"
const SESSION_COOKIE = "kutubxona_session"

const notFound = (request: NextRequest) => NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url))

/**
 * Sahifa chizilishidan oldingi tezkor tekshiruvlar (sahifalar statik qobiqni oldindan yuborgani
 * uchun, sahifa ichidagi notFound() HTTP statusni o'zgartira olmaydi — status shu yerda belgilanadi):
 * 1) /admin — faqat adminlar uchun; boshqalarga oddiy 404 (admin panel borligi bilinmaydi).
 *    Sahifalarning o'zi ham adminlikni serverda qayta tekshiradi.
 * 2) Noma'lum kitoblar (/kitob/x, /oqish/x) uchun haqiqiy 404.
 * 3) Sessiya cookie'si bo'lmasa /mening-kutubxonam ochilmaydi.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return (await isAdminSession(request.cookies.get(SESSION_COOKIE)?.value)) ? NextResponse.next() : notFound(request)
  }

  const kitob = pathname.match(/^\/(kitob|oqish)\/([^/]+)\/?$/)
  if (kitob) {
    const [, turi, id] = kitob
    let kitobId: string
    try {
      kitobId = decodeURIComponent(id)
    } catch {
      return notFound(request) // buzilgan %-kodlash
    }
    const holat = await kitobHolati(kitobId)
    if (holat === undefined) return NextResponse.next() // bazani o'qib bo'lmadi — sahifa o'zi hal qiladi
    const bor = turi === "kitob" ? holat !== null : holat === "matn"
    return bor ? NextResponse.next() : notFound(request)
  }

  if (pathname.startsWith("/mening-kutubxonam") && !request.cookies.has(SESSION_COOKIE)) {
    const url = new URL("/kirish", request.url)
    url.searchParams.set("keyin", pathname)
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = {
  matcher: ["/mening-kutubxonam/:path*", "/kitob/:id", "/oqish/:id", "/admin", "/admin/:path*"],
}
