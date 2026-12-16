// proxy.ts uchun yengil baza so'rovlari (sahifalardan oldin ishlaydi).
// Tekshiruvlar: kitob mavjudligi, sessiya amaldaligi va sessiya egasi adminligi.
// Asosiy tekshiruvlar sahifa/API ning o'zida takrorlanadi.

import { createHash } from "node:crypto"

import { isAdminEmail } from "@/lib/admin-emails"
import { qator } from "@/lib/db"

// Qisqa muddatli xotira keshi: har bir sahifa ochilishida bazaga qayta-qayta borilmasin (sayt tezroq ochiladi).
// Xavfsizlikka ta'sir qilmaydi — sahifa va API foydalanuvchini bazadan o'zi qayta tekshiradi.
const SESSIYA_TTL = 60_000
const KITOB_TTL = 5 * 60_000
const sessiyaKesh = new Map<string, number>() // token xeshi -> amal qilish muddati (kesh)
const kitobKesh = new Map<string, { holat: string | null; gacha: number }>()

/** Kesh juda kattalashib ketmasligi uchun eng eski yozuvni o'chiradi */
function chekla<K, V>(m: Map<K, V>, max = 5000) {
  if (m.size > max) m.delete(m.keys().next().value as K)
}

/** Kitob holati ("matn" | "mavjud") yoki topilmasa null. Bazaga ulanib bo'lmasa — undefined (tekshirib bo'lmadi). */
export async function kitobHolati(id: string): Promise<string | null | undefined> {
  const k = kitobKesh.get(id)
  if (k && k.gacha > Date.now()) return k.holat
  try {
    const r = await qator<{ holat: string }>("SELECT holat FROM kitoblar WHERE id = ?", [id])
    const holat = r ? r.holat : null
    // Topilmagan kitob qisqa vaqt eslab qolinadi (admin yangi kitob qo'shsa tez ko'rinsin)
    kitobKesh.set(id, { holat, gacha: Date.now() + (holat ? KITOB_TTL : 15_000) })
    chekla(kitobKesh)
    return holat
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
  const xesh = createHash("sha256").update(token).digest("hex")
  if ((sessiyaKesh.get(xesh) ?? 0) > Date.now()) return true
  try {
    const r = await qator<{ ok: number }>("SELECT 1 AS ok FROM sessions WHERE token_hash = ? AND expires_at > ?", [xesh, Date.now()])
    if (r) {
      sessiyaKesh.set(xesh, Date.now() + SESSIYA_TTL)
      chekla(sessiyaKesh)
    } else sessiyaKesh.delete(xesh)
    return Boolean(r)
  } catch {
    return undefined
  }
}
