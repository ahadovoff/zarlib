// Shaxsiy tavsiyalar (faqat serverda): foydalanuvchining o'qish tarixiga qarab kitob tanlash.
// AI ishlatilmaydi — tez va bepul. Signal manbalari: "Mening kutubxonam" holatlari, o'qish jarayoni va baholar.
//
// Har bir o'qilgan/o'qilayotgan/baholangan kitob "og'irlik" oladi (yuqori baho — kuchliroq, past baho — salbiy).
// Nomzod kitoblar shu og'irliklar bo'yicha ball oladi: bir xil muallif, janr, kitob tili va davr.

import type { Book } from "@/lib/kitob-turlari"
import { qatorlar } from "@/lib/db"

export type Tavsiya = { book: Book; sabab: TavsiyaSabab }
export type TavsiyaSabab =
  | { tur: "muallif"; kitob: string } // "«X» ni o'qiganingiz uchun — shu muallifdan"
  | { tur: "janr"; janr: string } // "Siz yoqtirgan janr: Roman"
  | { tur: "oxshash"; kitob: string } // "«X» ga o'xshash"

type Signal = { book_id: string; status: string | null; umumiy: number | null; baho: number | null }

/** Kitob yili (son) — "XV asr" kabilar uchun taxminiy yil */
function yilSoni(yil: Book["yil"]): number | null {
  if (typeof yil === "number") return yil
  const m = /(\d{3,4})/.exec(yil)
  if (m) return Number(m[1])
  const asr = /([IVXLC]+)\s*asr/i.exec(yil)
  if (!asr) return null
  const rim: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 }
  let n = 0
  const s = asr[1].toUpperCase()
  for (let i = 0; i < s.length; i++) {
    const v = rim[s[i]] ?? 0
    n += v < (rim[s[i + 1]] ?? 0) ? -v : v
  }
  return n > 0 ? (n - 1) * 100 + 50 : null
}

const tilGuruhi = (b: Book) => b.matnTili ?? "uz"

/** Barqaror "tasodif": bir xil foydalanuvchiga kun davomida bir xil tartib, kundan kunga biroz o'zgaradi */
function urugli(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return ((h >>> 0) % 1000) / 1000
}

/**
 * Foydalanuvchiga shaxsiy tavsiyalar. Tarix bo'sh bo'lsa — bo'sh ro'yxat (sahifa umumiy tavsiyalarni ko'rsatadi).
 * Allaqachon kutubxonasidagi, o'qiyotgan yoki baholagan kitoblar tavsiya qilinmaydi.
 */
export async function shaxsiyTavsiyalar(userId: number, books: Book[], limit = 12): Promise<Tavsiya[]> {
  const signallar = await qatorlar<Signal>(
    `SELECT id AS book_id, MAX(status) AS status, MAX(umumiy) AS umumiy, MAX(baho) AS baho FROM (
       SELECT book_id AS id, status, NULL AS umumiy, NULL AS baho FROM saved_books WHERE user_id = ?
       UNION ALL SELECT book_id, NULL, umumiy, NULL FROM reading_progress WHERE user_id = ?
       UNION ALL SELECT book_id, NULL, NULL, baho FROM sharhlar WHERE user_id = ?
     ) GROUP BY id`,
    [userId, userId, userId]
  )
  if (signallar.length === 0) return []

  const byId = new Map(books.map((b) => [b.id, b]))
  const tanish = new Set(signallar.map((s) => s.book_id))

  // Har bir tanish kitobning og'irligi
  const manbalar: { book: Book; w: number }[] = []
  for (const s of signallar) {
    const book = byId.get(s.book_id)
    if (!book) continue
    let w = 0
    if (s.status === "oqildi") w += 3
    else if (s.status === "oqilmoqda") w += 2
    else if (s.status === "rejada") w += 1
    if (s.umumiy != null) w += Math.min(2, s.umumiy / 40) // ko'p o'qilgan — ko'proq qiziqqan
    if (s.baho != null) w += (s.baho - 3) * 1.5 // 5 → +3, 1 → −3
    if (w !== 0) manbalar.push({ book, w })
  }
  if (manbalar.length === 0) return []

  const muallifW = new Map<string, { w: number; kitob: string; engW: number }>()
  const janrW = new Map<string, number>()
  const tilW = new Map<string, number>()
  const yillar: { yil: number; w: number }[] = []
  let jamiW = 0
  for (const { book, w } of manbalar) {
    const m = muallifW.get(book.muallif) ?? { w: 0, kitob: book.nomi, engW: -Infinity }
    m.w += w
    if (w > m.engW) {
      m.engW = w
      m.kitob = book.nomi // sababda eng yoqqan kitob nomi ko'rsatiladi
    }
    muallifW.set(book.muallif, m)
    janrW.set(book.janr, (janrW.get(book.janr) ?? 0) + w)
    tilW.set(tilGuruhi(book), (tilW.get(tilGuruhi(book)) ?? 0) + w)
    const y = yilSoni(book.yil)
    if (y && w > 0) yillar.push({ yil: y, w })
    if (w > 0) jamiW += w
  }
  const jamiTil = [...tilW.values()].reduce((a, b) => a + Math.max(0, b), 0) || 1
  const kun = new Date().toISOString().slice(0, 10)

  const ballar = books
    .filter((b) => !tanish.has(b.id))
    .map((b) => {
      let ball = 0
      let sabab: TavsiyaSabab | null = null
      const m = muallifW.get(b.muallif)
      if (m && m.w > 0) {
        ball += 2.5 * m.w
        sabab = { tur: "muallif", kitob: m.kitob }
      }
      const j = janrW.get(b.janr) ?? 0
      ball += 1.2 * j
      if (!sabab && j > 0) sabab = { tur: "janr", janr: b.janr }
      // Til: asosan o'zbekcha o'qisa — o'zbekcha, jahon adabiyotini o'qisa — uni ham
      ball += 3 * (Math.max(0, tilW.get(tilGuruhi(b)) ?? 0) / jamiTil)
      // Davr: o'qilgan kitoblar yillariga yaqinlik (±40 yil ichida)
      const y = yilSoni(b.yil)
      if (y && yillar.length) {
        const yaqin = yillar.reduce((s, x) => s + x.w * Math.max(0, 1 - Math.abs(x.yil - y) / 40), 0)
        ball += (1.5 * yaqin) / Math.max(1, jamiW)
        if (!sabab && yaqin > 0) {
          const eng = yillar.reduce((a, x) => (Math.abs(x.yil - y) < Math.abs(a.yil - y) ? x : a))
          const manba = manbalar.find((x) => yilSoni(x.book.yil) === eng.yil)
          if (manba) sabab = { tur: "oxshash", kitob: manba.book.nomi }
        }
      }
      if (b.holat === "matn") ball += 0.8 // saytda o'qish mumkin bo'lganlari oldinroq
      ball += urugli(`${userId}:${kun}:${b.id}`) * 0.6
      return { book: b, ball, sabab }
    })
    .filter((x): x is { book: Book; ball: number; sabab: TavsiyaSabab } => x.sabab !== null && x.ball > 0)
    .sort((a, b) => b.ball - a.ball)

  // Bir muallifdan ko'pi bilan 3 ta — ro'yxat xilma-xil bo'lsin
  const sanoq = new Map<string, number>()
  const natija: Tavsiya[] = []
  for (const x of ballar) {
    const n = sanoq.get(x.book.muallif) ?? 0
    if (n >= 3) continue
    sanoq.set(x.book.muallif, n + 1)
    natija.push({ book: x.book, sabab: x.sabab })
    if (natija.length >= limit) break
  }
  return natija
}
