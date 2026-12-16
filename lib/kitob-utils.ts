// Kitoblar bilan ishlash uchun toza yordamchi funksiyalar.
// Bu fayl data/books.ts ni import QILMAYDI — mijoz komponentlarida xavfsiz ishlatiladi.

import type { Book } from "@/lib/kitob-turlari"

export type { Book }

/** Kartochkada kerak bo'ladigan maydonlar (mijozga ortiqcha ma'lumot yubormaslik uchun) */
export type BookSummary = Pick<Book, "id" | "nomi" | "muallif" | "janr" | "yil" | "holat" | "muqova" | "rang" | "qisqa" | "matnTili">

/** Kitobning kartochka uchun kerakli qisqa ko'rinishi (brauzerga kamroq ma'lumot yuboriladi) */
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
    ...(b.matnTili ? { matnTili: b.matnTili } : {}),
  }
}

/*
 * O'zbek alifbosi tartibida saralash. Intl.Collator("uz") serverda (Node) va brauzerda turlicha
 * ishlaydi (Sh, Ch, tutuq belgisi) — tartib farq qilsa sahifa "hydration" xatosi beradi. Shuning uchun
 * alifbo tartibi shu yerda qo'lda yozilgan va hamma joyda bir xil.
 *   lotin:  a b d e f g h i j k l m n o p q r s t u v x y z oʻ gʻ sh ch
 *   kirill: а б в г д е ё ж з и й к л м н о п р с т у ф х ц ч ш ъ ь э ю я ў қ ғ ҳ (rus harflari ham)
 */
const LOTIN = [
  "a",
  "b",
  "d",
  "e",
  "f",
  "g",
  "h",
  "i",
  "j",
  "k",
  "l",
  "m",
  "n",
  "o",
  "p",
  "q",
  "r",
  "s",
  "t",
  "u",
  "v",
  "x",
  "y",
  "z",
  "o'",
  "g'",
  "sh",
  "ch",
  "c",
  "w",
]
const KIRILL = "абвгдеёжзийклмнопрстуфхцчшщъыьэюяўқғҳ".split("")
const RANG = new Map<string, number>([...LOTIN.map((h, i) => [h, 100 + i] as const), ...KIRILL.map((h, i) => [h, 200 + i] as const)])

/** So'zni o'zbek alifbosi tartibidagi raqamlarga aylantiradi (o', g', sh, ch harflari bilan) */
function harflar(s: string): number[] {
  const t = s.toLocaleLowerCase("uz").replace(/[ʻʼ‘’`´]/g, "'")
  const out: number[] = []
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    const ikki = t.slice(i, i + 2)
    if ((ikki === "o'" || ikki === "g'" || ikki === "sh" || ikki === "ch") && RANG.has(ikki)) {
      out.push(RANG.get(ikki)!)
      i++
    } else if (c === "'") {
      continue // tutuq belgisi tartibga ta'sir qilmaydi
    } else if (RANG.has(c)) {
      out.push(RANG.get(c)!)
    } else if (/\s/.test(c)) {
      out.push(1) // bo'sh joy — eng oldin ("Ikki eshik" < "Ikkinchi")
    } else if (/[0-9]/.test(c)) {
      out.push(10 + Number(c))
    } else {
      out.push(1000 + c.charCodeAt(0)) // tinish belgilari va boshqalar
    }
  }
  return out
}

/** Ikki so'zni o'zbek alifbosi tartibida solishtiradi (saralash uchun) */
export function compareUz(a: string, b: string): number {
  const x = harflar(a)
  const y = harflar(b)
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] - y[i]
  return x.length - y.length || (a < b ? -1 : a > b ? 1 : 0)
}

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

/** Rim raqamini songa aylantiradi: XV → 15 */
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

/** t berilsa — tanlangan tilda ("1926-yil" / "1926-йил" / "1926 г.") */
export function yilMatni(yil: Book["yil"], t?: (m: string, o?: Record<string, string | number>) => string): string {
  if (typeof yil !== "number") return yil
  return t ? t("{yil}-yil", { yil }) : `${yil}-yil`
}
