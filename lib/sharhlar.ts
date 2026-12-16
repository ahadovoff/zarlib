// Kitobga baho va sharhlar (faqat serverda).

import { bajar, qator, qatorlar } from "@/lib/db"

export const SHARH_MAX = 1500

export type Sharh = {
  userId: number
  ism: string
  baho: number
  matn: string | null
  sana: number
}

export type SharhStat = { ortacha: number; soni: number; taqsimot: number[] }

type Qator = { user_id: number; name: string; baho: number; matn: string | null; updated_at: number }

/** Sharhlar: avval matnlilari, keyin eng yangilari */
export async function getSharhlar(bookId: string, limit = 50): Promise<Sharh[]> {
  const rows = await qatorlar<Qator>(
    `SELECT s.user_id, u.name, s.baho, s.matn, s.updated_at
       FROM sharhlar s JOIN users u ON u.id = s.user_id
      WHERE s.book_id = ? AND u.blocked_at IS NULL
      ORDER BY (s.matn IS NULL OR s.matn = '') ASC, s.updated_at DESC
      LIMIT ?`,
    [bookId, limit]
  )
  return rows.map((r) => ({
    userId: Number(r.user_id),
    ism: ismQisqa(String(r.name)),
    baho: Number(r.baho),
    matn: r.matn ? String(r.matn) : null,
    sana: Number(r.updated_at),
  }))
}

/** Faqat birinchi ism ko'rsatiladi (to'liq ism va pochta boshqalarga ko'rinmaydi) */
function ismQisqa(name: string): string {
  return name.trim().split(/\s+/)[0]?.slice(0, 40) || "Kitobxon"
}

/** Kitobning o'rtacha bahosi, baholar soni va taqsimoti */
export async function getSharhStat(bookId: string): Promise<SharhStat> {
  const rows = await qatorlar<{ baho: number; n: number }>(
    "SELECT s.baho, COUNT(*) AS n FROM sharhlar s JOIN users u ON u.id = s.user_id WHERE s.book_id = ? AND u.blocked_at IS NULL GROUP BY s.baho",
    [bookId]
  )
  const taqsimot = [0, 0, 0, 0, 0]
  for (const r of rows) taqsimot[Number(r.baho) - 1] = Number(r.n)
  const soni = taqsimot.reduce((a, b) => a + b, 0)
  const ortacha = soni ? taqsimot.reduce((s, n, i) => s + n * (i + 1), 0) / soni : 0
  return { ortacha: Math.round(ortacha * 10) / 10, soni, taqsimot }
}

/** Foydalanuvchining shu kitobga yozgan bahosi va sharhi */
export async function getMeningSharhim(userId: number, bookId: string): Promise<{ baho: number; matn: string | null } | null> {
  const r = await qator<{ baho: number; matn: string | null }>("SELECT baho, matn FROM sharhlar WHERE user_id = ? AND book_id = ?", [
    userId,
    bookId,
  ])
  return r ? { baho: Number(r.baho), matn: r.matn ? String(r.matn) : null } : null
}

/** Baho va sharhni saqlaydi (bor bo'lsa yangilaydi) */
export async function sharhYoz(userId: number, bookId: string, baho: number, matn: string | null) {
  const now = Date.now()
  await bajar(
    `INSERT INTO sharhlar (user_id, book_id, baho, matn, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, book_id) DO UPDATE SET baho = excluded.baho, matn = excluded.matn, updated_at = excluded.updated_at`,
    [userId, bookId, baho, matn, now, now]
  )
}

/** Foydalanuvchining shu kitobdagi sharhini o'chiradi */
export async function sharhOchir(userId: number, bookId: string) {
  await bajar("DELETE FROM sharhlar WHERE user_id = ? AND book_id = ?", [userId, bookId])
}

/** Matnni tozalaydi: boshqaruv belgilari olib tashlanadi, ortiqcha bo'sh qatorlar qisqartiriladi */
export function sharhMatniniTozala(matn: unknown): string | null {
  if (typeof matn !== "string") return null
  const t = matn
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
  return t ? t.slice(0, SHARH_MAX) : null
}

export type AdminSharh = {
  userId: number
  ism: string
  email: string
  bloklangan: boolean
  bookId: string
  baho: number
  matn: string | null
  sana: number
}

/** Admin uchun: barcha kitoblardagi baho va sharhlar (eng yangisi birinchi) */
export async function barchaSharhlar(limit = 500): Promise<AdminSharh[]> {
  const rows = await qatorlar<{
    user_id: number
    name: string
    email: string
    blocked_at: number | null
    book_id: string
    baho: number
    matn: string | null
    updated_at: number
  }>(
    `SELECT s.user_id, u.name, u.email, u.blocked_at, s.book_id, s.baho, s.matn, s.updated_at
       FROM sharhlar s JOIN users u ON u.id = s.user_id
      ORDER BY s.updated_at DESC
      LIMIT ?`,
    [limit]
  )
  return rows.map((r) => ({
    userId: Number(r.user_id),
    ism: String(r.name),
    email: String(r.email),
    bloklangan: r.blocked_at !== null,
    bookId: String(r.book_id),
    baho: Number(r.baho),
    matn: r.matn ? String(r.matn) : null,
    sana: Number(r.updated_at),
  }))
}
