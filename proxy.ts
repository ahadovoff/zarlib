import { NextResponse, type NextRequest } from "next/server"

import { isAdminSession, kitobHolati, sessiyaAmalda } from "@/lib/proxy-db"
import { STANDART_TIL, TIL_COOKIE, TILLAR, tilmi, tarjima, type Til } from "@/lib/til"

/** Mavjud bo'lmagan ichki manzil — Next.js uni app/not-found.tsx bilan, 404 status bilan ko'rsatadi */
const NOT_FOUND_PATH = "/_topilmadi"
const SESSION_COOKIE = "kutubxona_session"

/** Kirmagan foydalanuvchi ham ocha oladigan manzillar (qolgan hammasi — faqat kirganlar uchun) */
const OCHIQ_SAHIFALAR = ["/kirish", "/royxatdan-otish", "/parolni-tiklash", "/api-hujjat"]
const OCHIQ_API = "/api/auth/"
/** Ochiq API: boshqa sayt va dasturlar kirishsiz chaqiradi (faqat ochiq ma'lumot) */
const OCHIQ_API_V1 = "/api/v1"

/** Tanlangan til (cookie), bo'lmasa standart — o'zbek lotin */
const tilOl = (request: NextRequest): Til => {
  const v = request.cookies.get(TIL_COOKIE)?.value
  return tilmi(v) ? v : STANDART_TIL
}

const notFound = (request: NextRequest) => NextResponse.rewrite(new URL(`/${tilOl(request)}${NOT_FOUND_PATH}`, request.url))

/**
 * Sahifa so'rovini tanlangan tildagi sahifaga ichkaridan yo'naltiradi: /katalog → /ru/katalog.
 * Brauzer manzili o'zgarmaydi; API'lar ([til] dan tashqarida) shundayligicha o'tadi.
 */
function sahifa(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  if (pathname.startsWith("/api/")) return NextResponse.next()
  const url = new URL(`/${tilOl(request)}${pathname === "/" ? "" : pathname}${search}`, request.url)
  return NextResponse.rewrite(url)
}

const ochiqmi = (pathname: string) =>
  pathname.startsWith(OCHIQ_API) ||
  pathname === OCHIQ_API_V1 ||
  pathname.startsWith(`${OCHIQ_API_V1}/`) ||
  OCHIQ_SAHIFALAR.some((p) => pathname === p || pathname.startsWith(`${p}/`))

/** Kirmagan foydalanuvchi: sahifa bo'lsa — /kirish ga, API yoki server action bo'lsa — 401 */
function kirishgaYubor(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  if (pathname.startsWith("/api/") || request.headers.has("next-action")) {
    return NextResponse.json({ error: "login", message: tarjima(tilOl(request), "Avval saytga kiring.") }, { status: 401 })
  }
  const url = new URL("/kirish", request.url)
  // Bosh sahifadan kelganda keyin= qo'yilmaydi: kirgach "Mening kutubxonam" ochiladi
  if (pathname !== "/") url.searchParams.set("keyin", pathname + search)
  return NextResponse.redirect(url)
}

/**
 * Sahifa chizilishidan oldingi tezkor tekshiruvlar (sahifalar statik qobiqni oldindan yuborgani
 * uchun, sahifa ichidagi notFound() HTTP statusni o'zgartira olmaydi — status shu yerda belgilanadi):
 * 1) /admin — faqat adminlar uchun; boshqalarga oddiy 404 (admin panel borligi bilinmaydi).
 *    Sahifalarning o'zi ham adminlikni serverda qayta tekshiradi.
 * 2) Sayt faqat kirgan foydalanuvchilar uchun: kirish, ro'yxatdan o'tish va parolni tiklash
 *    sahifalaridan boshqa hamma joy amaldagi sessiyani talab qiladi.
 * 3) Noma'lum kitoblar (/kitob/x, /oqish/x) uchun haqiqiy 404.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get(SESSION_COOKIE)?.value

  // Til bilan berilgan havola (/ru/katalog) — tilni eslab qolib, oddiy manzilga qaytaramiz
  const tilli = pathname.match(/^\/(uz|kr|ru)(\/.*)?$/)
  if (tilli && (TILLAR as readonly string[]).includes(tilli[1])) {
    const url = new URL((tilli[2] || "/") + request.nextUrl.search, request.url)
    const res = NextResponse.redirect(url)
    res.cookies.set(TIL_COOKIE, tilli[1], { path: "/", maxAge: 31536000, sameSite: "lax" })
    return res
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return (await isAdminSession(token)) ? sahifa(request) : notFound(request)
  }

  if (ochiqmi(pathname)) return sahifa(request)

  const amalda = await sessiyaAmalda(token)
  // Bazani o'qib bo'lmasa — cookie bor bo'lsa o'tkazamiz (sahifa/API o'zi qayta tekshiradi)
  if (amalda === false || (amalda === undefined && !token)) return kirishgaYubor(request)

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
    if (holat === undefined) return sahifa(request) // bazani o'qib bo'lmadi — sahifa o'zi hal qiladi
    const bor = turi === "kitob" ? holat !== null : holat === "matn"
    return bor ? sahifa(request) : notFound(request)
  }

  return sahifa(request)
}

export const config = {
  // Hamma so'rovlar, faqat Next.js ichki fayllari va nuqtali fayllar (rasm, video, favicon, muqova) bundan mustasno
  matcher: ["/((?!_next/static|_next/image|.*\\.[A-Za-z0-9]+$).*)"],
}
