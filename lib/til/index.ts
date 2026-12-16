// Sayt tillari: o'zbek (lotin), o'zbek (kirill) va rus. Serverda ham, brauzerda ham ishlaydi.
//
// Matnlar kodda o'zbek lotin yozuvida yoziladi va t("...") bilan o'raladi:
//  - uz — o'zi;
//  - kr — lib/til/kiril.ts avtomatik o'giradi (lug'at kerak emas);
//  - ru — lib/til/ru.ts lug'atidan (kalit — o'sha o'zbekcha matn); topilmasa o'zbekcha qoladi.
// O'zgaruvchilar: t("{n} ta kitob", { n: 5 }).

import { kiril } from "@/lib/til/kiril"
import { RU } from "@/lib/til/ru"

export const TILLAR = ["uz", "kr", "ru"] as const
export type Til = (typeof TILLAR)[number]
export const STANDART_TIL: Til = "uz"
export const TIL_COOKIE = "zarlib-til"

export const TIL_NOMI: Record<Til, string> = { uz: "Oʻzbekcha", kr: "Ўзбекча", ru: "Русский" }
export const TIL_QISQA: Record<Til, string> = { uz: "UZ", kr: "ЎЗ", ru: "RU" }
export const HTML_LANG: Record<Til, string> = { uz: "uz", kr: "uz-Cyrl", ru: "ru" }
/** Sana va sonlarni formatlash uchun (Intl) */
export const INTL_LOCALE: Record<Til, string> = { uz: "uz-Latn-UZ", kr: "uz-Cyrl-UZ", ru: "ru-RU" }

/** Qiymat saytdagi tillardan biri ekanini tekshiradi (uz, kr, ru) */
export const tilmi = (v: unknown): v is Til => typeof v === "string" && (TILLAR as readonly string[]).includes(v)

export type Ozgaruvchilar = Record<string, string | number>
export type T = (matn: string, oz?: Ozgaruvchilar) => string

const qoy = (matn: string, oz?: Ozgaruvchilar) => (oz ? matn.replace(/\{(\w+)\}/g, (b, k: string) => (k in oz ? String(oz[k]) : b)) : matn)

/** Bitta matnni tanlangan tilga o'giradi */
export function tarjima(til: Til, matn: string, oz?: Ozgaruvchilar): string {
  if (til === "kr") {
    // O'zgaruvchi qiymatlari (masalan kitob nomi) ham kirillga o'tadi, raqamlar o'zgarmaydi
    const kOz = oz && Object.fromEntries(Object.entries(oz).map(([k, v]) => [k, typeof v === "string" ? kiril(v) : v]))
    return qoy(kiril(matn), kOz)
  }
  if (til === "ru") return qoy(RU[matn] ?? matn, oz)
  return qoy(matn, oz)
}

/** Tilga bog'langan t() funksiyasi */
export function tarjimon(til: Til): T {
  return (matn, oz) => tarjima(til, matn, oz)
}

/** Kitob ma'lumotlari (nomi, muallifi, tavsifi) — faqat kirillda o'giriladi; matn tilidan qat'i nazar */
export function matnTil(til: Til, matn: string): string {
  return til === "kr" ? kiril(matn) : matn
}

/** Kitob matni uchun: faqat o'zbekcha matn kirillga o'giriladi (ruscha va inglizcha matnlar o'zgarmaydi) */
export function kitobMatniTil(til: Til, matnTili: string | undefined, matn: string): string {
  return til === "kr" && (!matnTili || matnTili === "uz") ? kiril(matn) : matn
}

/** Rus tilida "N ta kitob" kabi so'zlar uchun to'g'ri ko'plik shakli: [1 книга, 2 книги, 5 книг] */
export function ruKoplik(n: number, shakllar: [string, string, string]): string {
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return shakllar[2]
  if (b > 1 && b < 5) return shakllar[1]
  if (b === 1) return shakllar[0]
  return shakllar[2]
}

/**
 * usePathname() server prerender'ida ichki manzilni (/uz/katalog), brauzerda esa haqiqiy manzilni
 * (/katalog) beradi — solishtirishdan oldin til qismini olib tashlang.
 */
export function yolTozala<P extends string | null>(pathname: P): P {
  if (pathname === null) return pathname
  return (pathname.replace(/^\/(uz|kr|ru)(?=\/|$)/, "") || "/") as P
}
