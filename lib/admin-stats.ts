// Admin sahifalari uchun so'rovlar (faqat serverda, keshsiz — har doim yangi ma'lumot).
// Foydalanuvchilar ro'yxatida parol xeshi va kirish kodlari HECH QACHON so'ralmaydi.

import { qator, qatorlar } from "@/lib/db"

const KUN = 24 * 3600_000
const TOSHKENT = 5 * 3600_000 // UTC+5, yozgi vaqt yo'q

/** Toshkent vaqti bo'yicha bugun boshlangan payt (ms) */
export function bugunBoshi(now = Date.now()) {
  return Math.floor((now + TOSHKENT) / KUN) * KUN - TOSHKENT
}

/** Admin bosh sahifasi uchun umumiy statistika (kitoblar, foydalanuvchilar, o'qishlar, sharhlar) */
export async function boshqaruvStatistikasi() {
  const kitob = (await qator<{ jami: number; matn: number | null; mavjud: number | null }>(
    "SELECT COUNT(*) AS jami, SUM(holat = 'matn') AS matn, SUM(holat = 'mavjud') AS mavjud FROM kitoblar"
  ))!
  const users = (await qator<{ n: number }>("SELECT COUNT(*) AS n FROM users"))!.n
  const bugun = (await qator<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE created_at >= ?", [bugunBoshi()]))!.n

  // "O'qilayotgan": o'qish oynasida joyi saqlangan yoki "O'qilmoqda" deb belgilagan foydalanuvchilar
  const top = await qatorlar<{ id: string; nomi: string; muallif: string; muqova: string | null; rang: string | null; oquvchilar: number }>(
    `SELECT k.id, k.nomi, k.muallif, k.muqova, k.rang, COUNT(*) AS oquvchilar
         FROM (SELECT user_id, book_id FROM reading_progress
               UNION
               SELECT user_id, book_id FROM saved_books WHERE status = 'oqilmoqda') o
         JOIN kitoblar k ON k.id = o.book_id
        GROUP BY k.id
        ORDER BY oquvchilar DESC, k.nomi
        LIMIT 5`
  )

  return {
    kitoblar: { jami: kitob.jami, matn: kitob.matn ?? 0, mavjud: kitob.mavjud ?? 0 },
    foydalanuvchilar: users,
    bugunRoyxatdan: bugun,
    engKopOqilayotgan: top.map((t) => ({
      id: t.id,
      nomi: t.nomi,
      muallif: t.muallif,
      muqova: t.muqova ?? undefined,
      rang: t.rang ? (JSON.parse(t.rang) as [string, string]) : undefined,
      oquvchilar: t.oquvchilar,
    })),
  }
}

/** kitob id -> nechta foydalanuvchi saqlagan */
export async function saqlashlarSoni(): Promise<Record<string, number>> {
  const rows = await qatorlar<{ book_id: string; n: number }>("SELECT book_id, COUNT(*) AS n FROM saved_books GROUP BY book_id")
  return Object.fromEntries(rows.map((r) => [r.book_id, r.n]))
}

export type AdminFoydalanuvchi = {
  id: number
  name: string
  email: string
  createdAt: number
  lastLoginAt: number | null
  blockedAt: number | null
  saqlagan: number
  oqilgan: number
  sharhlar: number
}

/** Admin uchun foydalanuvchilar ro'yxati: o'qigan kitoblari va sharhlari soni bilan */
export async function foydalanuvchilar(): Promise<AdminFoydalanuvchi[]> {
  // Faqat kerakli ustunlar — password_hash va login_codes bu yerda yo'q
  return qatorlar<AdminFoydalanuvchi>(
    `SELECT u.id, u.name, u.email, u.created_at AS createdAt, u.last_login_at AS lastLoginAt, u.blocked_at AS blockedAt,
              (SELECT COUNT(*) FROM saved_books s WHERE s.user_id = u.id) AS saqlagan,
              (SELECT COUNT(*) FROM saved_books s WHERE s.user_id = u.id AND s.status = 'oqildi') AS oqilgan,
              (SELECT COUNT(*) FROM sharhlar h WHERE h.user_id = u.id) AS sharhlar
         FROM users u
        ORDER BY u.created_at DESC`
  )
}
