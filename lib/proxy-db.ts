// proxy.ts uchun yengil baza so'rovlari (sahifalardan oldin ishlaydi).
// Tekshiruvlar: kitob mavjudligi, sessiya amaldaligi va sessiya egasi adminligi.
// Asosiy tekshiruvlar sahifa/API ning o'zida takrorlanadi.

import { createHash } from "node:crypto"

import { isAdminEmail } from "@/lib/admin-emails"
import { qator } from "@/lib/db"

/** Kitob holati ("matn" | "mavjud") yoki topilmasa null. Bazaga ulanib bo'lmasa — undefined (tekshirib bo'lmadi). */
export async function kitobHolati(id: string): Promise<string | null | undefined> {
  try {
    const r = await qator<{ holat: string }>("SELECT holat FROM kitoblar WHERE id = ?", [id])
    return r ? r.holat : null
  } catch {
    return undefined
  }
}

/** Sessiya cookie'si admin foydalanuvchiga tegishlimi */
export async function isAdminSession(token: string | undefined): Promise<boolean> {
  if (!token) return false
  try {
    const r = await qator<{ email: string }>(
      "SELECT u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?",
      [createHash("sha256").update(token).digest("hex"), Date.now()]
    )
    return isAdminEmail(r?.email)
  } catch {
    return false
  }
}

/**
 * Sessiya cookie'si amaldagi (muddati o'tmagan) sessiyaga tegishlimi.
 * Bazani o'qib bo'lmasa — undefined (tekshirib bo'lmadi).
 */
export async function sessiyaAmalda(token: string | undefined): Promise<boolean | undefined> {
  if (!token) return false
  try {
    const r = await qator<{ ok: number }>("SELECT 1 AS ok FROM sessions WHERE token_hash = ? AND expires_at > ?", [
      createHash("sha256").update(token).digest("hex"),
      Date.now(),
    ])
    return Boolean(r)
  } catch {
    return undefined
  }
}
