// Xatcho'plar va iqtiboslar (faqat serverda).

import { bajar, qator, qatorlar } from "@/lib/db"
import { BELGI_MATN_MAX, type Belgi, type BelgiTur } from "@/lib/belgilar-shared"

/** Bir foydalanuvchiga jami belgilar chegarasi (suiiste'molning oldini olish) */
const JAMI_MAX = 3000

type Row = { id: number; book_id: string; tur: BelgiTur; bob: number; blok: number; matn: string; created_at: number }
const toBelgi = (r: Row): Belgi => ({ id: r.id, bookId: r.book_id, tur: r.tur, bob: r.bob, blok: r.blok, matn: r.matn, t: r.created_at })

/** Foydalanuvchining shu kitobdagi xatcho'p va iqtiboslari (bob va xatboshi tartibida) */
export async function kitobBelgilari(userId: number, bookId: string): Promise<Belgi[]> {
  const rows = await qatorlar<Row>(
    "SELECT id, book_id, tur, bob, blok, matn, created_at FROM belgilar WHERE user_id = ? AND book_id = ? ORDER BY bob, blok, created_at",
    [userId, bookId]
  )
  return rows.map(toBelgi)
}

/** Foydalanuvchining barcha belgilari (eng yangisi birinchi) */
export async function barchaBelgilar(userId: number, limit = 300): Promise<Belgi[]> {
  const rows = await qatorlar<Row>(
    "SELECT id, book_id, tur, bob, blok, matn, created_at FROM belgilar WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
    [userId, limit]
  )
  return rows.map(toBelgi)
}

export type YangiBelgi = { bookId: string; tur: BelgiTur; bob: number; blok: number; matn: string }

/**
 * Belgi qo'shadi. Xatcho'p shu bob/xatboshida allaqachon bo'lsa — o'shani qaytaradi (takrorlanmaydi).
 * Chegaradan oshsa — null.
 */
export async function belgiQosh(userId: number, b: YangiBelgi): Promise<Belgi | null> {
  const matn = b.matn.replace(/\s+/g, " ").trim().slice(0, BELGI_MATN_MAX)
  if (b.tur === "xatchop") {
    const bor = await qator<Row>(
      "SELECT id, book_id, tur, bob, blok, matn, created_at FROM belgilar WHERE user_id = ? AND book_id = ? AND tur = 'xatchop' AND bob = ? AND blok = ?",
      [userId, b.bookId, b.bob, b.blok]
    )
    if (bor) return toBelgi(bor)
  } else {
    const bor = await qator<Row>(
      "SELECT id, book_id, tur, bob, blok, matn, created_at FROM belgilar WHERE user_id = ? AND book_id = ? AND tur = 'iqtibos' AND bob = ? AND matn = ?",
      [userId, b.bookId, b.bob, matn]
    )
    if (bor) return toBelgi(bor)
  }
  const soni = await qator<{ n: number }>("SELECT COUNT(*) AS n FROM belgilar WHERE user_id = ?", [userId])
  if ((soni?.n ?? 0) >= JAMI_MAX) return null
  const t = Date.now()
  const r = await bajar("INSERT INTO belgilar (user_id, book_id, tur, bob, blok, matn, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    userId,
    b.bookId,
    b.tur,
    b.bob,
    b.blok,
    matn,
    t,
  ])
  return { id: Number(r.lastId), bookId: b.bookId, tur: b.tur, bob: b.bob, blok: b.blok, matn, t }
}

/** Faqat o'z belgisini o'chira oladi */
export async function belgiOchir(userId: number, id: number): Promise<boolean> {
  const r = await bajar("DELETE FROM belgilar WHERE id = ? AND user_id = ?", [id, userId])
  return r.changes > 0
}
