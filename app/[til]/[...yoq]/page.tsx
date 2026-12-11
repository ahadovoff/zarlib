import { notFound } from "next/navigation"

/**
 * Mavjud bo'lmagan har qanday manzil. Barcha sahifalar [til] ichida bo'lgani uchun Next.js ning
 * standart 404 o'rniga shu yerdan app/[til]/not-found.tsx (tanlangan tilda) ko'rsatiladi.
 */
export default function Topilmadi() {
  notFound()
}
