// Foydalanuvchi saqlagan kitoblar (faqat serverda).

import { bajar, qatorlar } from "@/lib/db"
import { isSavedStatus, type SavedStatus } from "@/lib/library-shared"

export type SavedRow = { book_id: string; status: SavedStatus; updated_at: number }

/** Foydalanuvchi kutubxonasidagi kitoblar (eng oxirgi o'zgargani birinchi) */
export async function getSavedList(userId: number): Promise<SavedRow[]> {
  const rows = await qatorlar<SavedRow>(
    "SELECT book_id, status, updated_at FROM saved_books WHERE user_id = ? ORDER BY updated_at DESC",
    [userId]
  )
  return rows.filter((r) => isSavedStatus(r.status))
}

/** Kitob id → holat ko'rinishidagi ro'yxat (tez tekshirish uchun) */
export async function getSavedMap(userId: number): Promise<Record<string, SavedStatus>> {
  return Object.fromEntries((await getSavedList(userId)).map((r) => [r.book_id, r.status]))
}

/** Kitob holatini saqlaydi (yo'q bo'lsa qo'shadi, bor bo'lsa yangilaydi) */
export async function setSavedStatus(userId: number, bookId: string, status: SavedStatus) {
  await bajar(
    `INSERT INTO saved_books (user_id, book_id, status, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id, book_id) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at`,
    [userId, bookId, status, Date.now()]
  )
}

/** Kitobni kutubxonadan olib tashlaydi */
export async function removeSaved(userId: number, bookId: string) {
  await bajar("DELETE FROM saved_books WHERE user_id = ? AND book_id = ?", [userId, bookId])
}

/** Kitob kutubxonada bo'lmasa — qo'shadi (bor bo'lsa holatiga tegmaydi). Qo'shilgan bo'lsa true. */
export async function addIfMissing(userId: number, bookId: string, status: SavedStatus): Promise<boolean> {
  const r = await bajar(
    "INSERT OR IGNORE INTO saved_books (user_id, book_id, status, updated_at) VALUES (?, ?, ?, ?)",
    [userId, bookId, status, Date.now()]
  )
  return r.changes > 0
}
