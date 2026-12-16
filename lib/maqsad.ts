// Yillik o'qish maqsadi (faqat serverda).

import { bajar, qator } from "@/lib/db"

const TOSHKENT = 5 * 3600_000

/** Toshkent vaqti bo'yicha joriy yil va shu yil boshlangan payt (ms) */
export function joriyYil(now = Date.now()): { yil: number; boshi: number } {
  const yil = new Date(now + TOSHKENT).getUTCFullYear()
  return { yil, boshi: Date.UTC(yil, 0, 1) - TOSHKENT }
}

/** Foydalanuvchining shu yilgi o'qish maqsadi (yo'q bo'lsa null) */
export async function getMaqsad(userId: number, yil: number): Promise<number | null> {
  const r = await qator<{ maqsad: number }>("SELECT maqsad FROM oqish_maqsad WHERE user_id = ? AND yil = ?", [userId, yil])
  return r ? Number(r.maqsad) : null
}

/** Yillik o'qish maqsadini saqlaydi (null — o'chiradi) */
export async function setMaqsad(userId: number, yil: number, maqsad: number | null) {
  if (maqsad === null) {
    await bajar("DELETE FROM oqish_maqsad WHERE user_id = ? AND yil = ?", [userId, yil])
    return
  }
  await bajar(
    `INSERT INTO oqish_maqsad (user_id, yil, maqsad) VALUES (?, ?, ?)
     ON CONFLICT (user_id, yil) DO UPDATE SET maqsad = excluded.maqsad`,
    [userId, yil, maqsad]
  )
}

/** Shu yil "O'qildi" deb belgilangan kitoblar soni */
export async function buYilOqilgan(userId: number, boshi: number): Promise<number> {
  const r = await qator<{ n: number }>(
    "SELECT COUNT(*) AS n FROM saved_books WHERE user_id = ? AND status = 'oqildi' AND updated_at >= ?",
    [userId, boshi]
  )
  return Number(r?.n ?? 0)
}
