// Kitoblar bilan ishlash uchun toza yordamchi funksiyalar.
// Bu fayl data/books.ts ni import QILMAYDI — mijoz komponentlarida xavfsiz ishlatiladi.

import type { Book } from "@/lib/kitob-turlari"

export type { Book }

/** Kartochkada kerak bo'ladigan maydonlar (mijozga ortiqcha ma'lumot yubormaslik uchun) */
export type BookSummary = Pick<
  Book,
  "id" | "nomi" | "muallif" | "janr" | "yil" | "holat" | "muqova" | "rang" | "qisqa"
>

export function toSummary(b: Book): BookSummary {
  return {
    id: b.id,
    nomi: b.nomi,
    muallif: b.muallif,
    janr: b.janr,
    yil: b.yil,
    holat: b.holat,
    muqova: b.muqova,
    rang: b.rang,
    qisqa: b.qisqa,
  }
}

const uz = new Intl.Collator("uz", { sensitivity: "base" })
export const compareUz = (a: string, b: string) => uz.compare(a, b)

/**
 * Qidiruv uchun matnni bir xil ko'rinishga keltiradi:
 * katta-kichik harf, tutuq belgilari (' ʻ ʼ ‘ ’ `) va ortiqcha bo'sh joylar farqi yo'qoladi.
 * Shunda "o'tkan", "oʻtkan", "O‘TKAN" va "otkan" bir xil topiladi.
 */
export function normalize(s: string): string {
  return s
    .normalize("NFKC")
    .toLocaleLowerCase("uz")
    .replace(/['ʻʼ‘’`´]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

/** Yilni saralash uchun songa aylantiradi ("XV asr" -> 1400, "1914–1936" -> 1914) */
export function yilKaliti(yil: Book["yil"]): number {
  if (typeof yil === "number") return yil
  const m = yil.match(/\d{3,4}/)
  if (m) return Number(m[0])
  const rim = yil.match(/\b([IVXLC]+)\s*asr/i)
  if (rim) return (romanToInt(rim[1].toUpperCase()) - 1) * 100
  return 0
}

function romanToInt(s: string): number {
  const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 }
  let total = 0
  for (let i = 0; i < s.length; i++) {
    const cur = v[s[i]] ?? 0
    const next = v[s[i + 1]] ?? 0
    total += cur < next ? -cur : cur
  }
  return total
}

export function yilMatni(yil: Book["yil"]): string {
  return typeof yil === "number" ? `${yil}-yil` : yil
}
