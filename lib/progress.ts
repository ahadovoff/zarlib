// O'qish jarayoni (qolgan joy) — bazada (faqat serverda).

import { bajar, qator, qatorlar } from "@/lib/db"
import type { Progress } from "@/lib/progress-shared"

type Row = { book_id: string; bob: number; foiz: number; umumiy: number; yangilangan: number }

const toProgress = (r: Row): Progress => ({ bob: r.bob, foiz: r.foiz, umumiy: r.umumiy, t: r.yangilangan })

/** Foydalanuvchining shu kitobdagi o'qish joyi (bazadan) */
export async function getProgress(userId: number, bookId: string): Promise<Progress | null> {
  const row = await qator<Row>(
    "SELECT book_id, bob, foiz, umumiy, yangilangan FROM reading_progress WHERE user_id = ? AND book_id = ?",
    [userId, bookId]
  )
  return row ? toProgress(row) : null
}

/** Foydalanuvchining barcha kitoblaridagi o'qish joylari */
export async function getProgressMap(userId: number): Promise<Record<string, Progress>> {
  const rows = await qatorlar<Row>(
    "SELECT book_id, bob, foiz, umumiy, yangilangan FROM reading_progress WHERE user_id = ?",
    [userId]
  )
  return Object.fromEntries(rows.map((r) => [r.book_id, toProgress(r)]))
}

/** Faqat yangiroq ma'lumot yoziladi (boshqa qurilmadagi eski yozuv yangisini bosib ketmasin) */
export async function saveProgress(userId: number, bookId: string, p: Progress) {
  await bajar(
    `INSERT INTO reading_progress (user_id, book_id, bob, foiz, umumiy, yangilangan) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, book_id) DO UPDATE SET bob = excluded.bob, foiz = excluded.foiz,
       umumiy = excluded.umumiy, yangilangan = excluded.yangilangan
     WHERE excluded.yangilangan >= reading_progress.yangilangan`,
    [userId, bookId, p.bob, p.foiz, p.umumiy, p.t]
  )
}
