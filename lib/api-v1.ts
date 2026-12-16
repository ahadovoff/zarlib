// Ochiq API (v1) uchun umumiy yordamchilar: CORS sarlavhalari, JSON javob va kitobni API ko'rinishiga keltirish.
// Bu API kirishsiz ishlaydi va boshqa sayt yoki dasturlardan chaqirilishi mumkin.
// Faqat ochiq ma'lumot qaytariladi (katalog va kitob matnlari) — foydalanuvchilar haqida hech narsa yo'q.

import type { Book } from "@/lib/kitob-turlari"
import { saytManzili } from "@/lib/sayt"

/** Har qanday saytdan chaqirishga ruxsat (faqat o'qish: GET) */
export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
}

/** JSON javob: CORS bilan va 10 daqiqa keshlanadi (server yuklanmasin) */
export function apiJson(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { ...CORS, "Cache-Control": status === 200 ? "public, max-age=60, s-maxage=600" : "no-store" },
  })
}

/** Xato javobi: { xato: "..." } */
export const apiXato = (xato: string, status: number) => apiJson({ xato }, status)

/** Brauzerning oldindan so'rovi (preflight) uchun javob */
export const apiOptions = () => new Response(null, { status: 204, headers: CORS })

/** Nisbiy yo'lni to'liq manzilga aylantiradi: /muqovalar/x.svg → https://sayt/muqovalar/x.svg */
const toliq = (yol?: string) => (yol ? (yol.startsWith("http") ? yol : `${saytManzili()}${yol}`) : null)

/** Katalog ro'yxatidagi kitob (qisqa ko'rinish) */
export function kitobQisqa(b: Book) {
  return {
    id: b.id,
    nomi: b.nomi,
    muallif: b.muallif,
    janr: b.janr,
    yil: b.yil,
    til: b.matnTili ?? "uz",
    toliqMatn: b.holat === "matn",
    qisqa: b.qisqa,
    muqova: toliq(b.muqova),
    havola: `${saytManzili()}/kitob/${b.id}`,
  }
}

/** Bitta kitob haqida to'liq ma'lumot */
export function kitobToliq(b: Book) {
  return {
    ...kitobQisqa(b),
    tavsif: b.tavsif,
    qoshilgan: b.qoshilgan,
    manba: b.manba ? { nom: b.manba.nom, havola: b.manba.havola, litsenziya: b.manba.litsenziya } : null,
  }
}
