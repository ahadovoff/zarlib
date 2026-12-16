// Parolni tiklash: pochta -> 6 xonali kod -> yangi parol. Faqat serverda.
//
// Pochta ro'yxatda bor-yo'qligi oshkor bo'lmasligi uchun:
//  - ro'yxatda yo'q pochta uchun ham yozuv va cookie yaratiladi (user_id = NULL), faqat xat yuborilmaydi;
//    bunday yozuvning kodi tasodifiy va hech kimga yuborilmagan — "kod mos kelmadi" bo'lib turaveradi;
//  - cheklovlar (60 soniyada bir marta, soatiga 5 ta) pochta bo'yicha, bor-yo'qligidan qat'i nazar ishlaydi;
//  - xat javobdan keyin yuboriladi (route'lardagi after()), javob vaqti bir xil bo'lsin.

import { randomInt, timingSafeEqual } from "node:crypto"

import { CODE_TTL_MS, hashPassword, MAX_CODE_ATTEMPTS, newToken, RESEND_COOLDOWN_MS, sha256 } from "@/lib/auth"
import { bajar, qator, tranzaksiya } from "@/lib/db"
import { eskilariniTozala, oqi, sana } from "@/lib/limit"

export const RESET_COOKIE = "kutubxona_reset"
/** Kod to'g'ri kiritilgach, yangi parol qo'yish uchun beriladigan vaqt */
export const RESET_PASSWORD_TTL_MS = 10 * 60 * 1000

const HOURLY_WINDOW_MS = 60 * 60 * 1000
const HOURLY_MAX = 5

type Mail = { to: string; name: string; code: string }
type ResetRow = {
  id: string
  user_id: number | null
  code_hash: string
  expires_at: number
  attempts: number
  sent_at: number
  verified_at: number | null
}

const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0")
const codeHash = (id: string, code: string) => sha256(`reset:${id}:${code}`)

/* ---------- Pochta bo'yicha cheklov (bazada — barcha server nusxalari uchun umumiy) ---------- */

/** Bitta emailga juda ko'p kod yuborilmasligini tekshiradi */
async function checkEmailLimit(email: string): Promise<{ ok: true } | { ok: false; retryAfterSec: number }> {
  const key = `reset:${email}`
  const now = Date.now()
  const e = await oqi(key, HOURLY_WINDOW_MS)
  if (e) {
    const wait = RESEND_COOLDOWN_MS - (now - e.last)
    if (wait > 0) return { ok: false, retryAfterSec: Math.ceil(wait / 1000) }
    if (e.count >= HOURLY_MAX) return { ok: false, retryAfterSec: Math.ceil((e.since + HOURLY_WINDOW_MS - now) / 1000) }
  }
  await sana(key, HOURLY_WINDOW_MS)
  return { ok: true }
}

/* ---------- 1. Kod so'rash ---------- */

export type StartResult =
  | { ok: true; token: string; mail: Mail | null }
  | { ok: false; retryAfterSec: number }

/** Yangi tiklash urinishini boshlaydi. `mail` — pochta ro'yxatda bo'lsa yuboriladigan xat (aks holda null). */
export async function startPasswordReset(email: string): Promise<StartResult> {
  const limit = await checkEmailLimit(email)
  if (!limit.ok) return limit

  const now = Date.now()
  const user = await qator<{ id: number; name: string; email: string }>("SELECT id, name, email FROM users WHERE email = ?", [email])

  const token = newToken()
  const id = sha256(token)
  const code = newCode()
  await bajar("DELETE FROM password_resets WHERE expires_at < ?", [now])
  if (user) await bajar("DELETE FROM password_resets WHERE user_id = ?", [user.id]) // eski kodlar bekor
  await bajar("INSERT INTO password_resets (id, user_id, code_hash, expires_at, sent_at) VALUES (?, ?, ?, ?, ?)", [
    id,
    user?.id ?? null,
    codeHash(id, code),
    now + CODE_TTL_MS,
    now,
  ])
  if (Math.random() < 0.05) await eskilariniTozala() // vaqti-vaqti bilan eski cheklov yozuvlarini tozalash
  return { ok: true, token, mail: user ? { to: user.email, name: user.name, code } : null }
}

/** Parolni tiklash yozuvini token bo'yicha topadi */
async function findRow(token: string | undefined): Promise<ResetRow | undefined> {
  if (!token) return undefined
  return qator<ResetRow>("SELECT * FROM password_resets WHERE id = ?", [sha256(token)])
}

const deleteRow = (id: string) => bajar("DELETE FROM password_resets WHERE id = ?", [id])

/* ---------- 2. Kodni qayta yuborish ---------- */

export type ResendResult =
  | { ok: true; mail: Mail | null }
  | { ok: false; reason: "expired" }
  | { ok: false; reason: "cooldown"; retryAfterSec: number }

/** Shu urinish uchun yangi kod (eski kod bekor, urinishlar nolga tushadi). 60 soniyada bir marta. */
export async function resendResetCode(token: string | undefined): Promise<ResendResult> {
  const row = await findRow(token)
  const now = Date.now()
  if (!row || row.expires_at < now || row.verified_at) return { ok: false, reason: "expired" }
  const wait = RESEND_COOLDOWN_MS - (now - row.sent_at)
  if (wait > 0) return { ok: false, reason: "cooldown", retryAfterSec: Math.ceil(wait / 1000) }

  const code = newCode()
  await bajar("UPDATE password_resets SET code_hash = ?, expires_at = ?, sent_at = ?, attempts = 0 WHERE id = ?", [
    codeHash(row.id, code),
    now + CODE_TTL_MS,
    now,
    row.id,
  ])
  if (row.user_id === null) return { ok: true, mail: null }
  const user = await qator<{ name: string; email: string }>("SELECT name, email FROM users WHERE id = ?", [row.user_id])
  return { ok: true, mail: user ? { to: user.email, name: user.name, code } : null }
}

/* ---------- 3. Kodni tekshirish ---------- */

export type VerifyResult = { ok: true } | { ok: false; reason: "wrong" | "locked" | "expired" }

/** Kod to'g'ri bo'lsa urinish "tasdiqlangan" bo'ladi va yangi parol uchun 10 daqiqa beriladi. */
export async function verifyResetCode(token: string | undefined, code: string): Promise<VerifyResult> {
  const row = await findRow(token)
  const now = Date.now()
  if (!row || row.expires_at < now || row.attempts >= MAX_CODE_ATTEMPTS) {
    if (row) await deleteRow(row.id)
    return { ok: false, reason: "expired" }
  }
  if (row.verified_at) return { ok: true }

  const expected = Buffer.from(row.code_hash, "hex")
  const given = Buffer.from(codeHash(row.id, code), "hex")
  if (!/^\d{6}$/.test(code) || !timingSafeEqual(expected, given)) {
    if (row.attempts + 1 >= MAX_CODE_ATTEMPTS) {
      await deleteRow(row.id) // 5-xato urinishda kod bekor qilinadi
      return { ok: false, reason: "locked" }
    }
    await bajar("UPDATE password_resets SET attempts = attempts + 1 WHERE id = ?", [row.id])
    return { ok: false, reason: "wrong" }
  }
  await bajar("UPDATE password_resets SET verified_at = ?, expires_at = ? WHERE id = ?", [
    now,
    now + RESET_PASSWORD_TTL_MS,
    row.id,
  ])
  return { ok: true }
}

/* ---------- 4. Yangi parol ---------- */

/**
 * Tasdiqlangan urinish uchun yangi parolni saqlaydi. Muvaffaqiyatli bo'lsa: foydalanuvchining
 * barcha sessiyalari va kodlari bekor qilinadi (eski qurilmalardan ham chiqariladi).
 * Qaytaradi: foydalanuvchi pochtasi (kirish sahifasiga yo'naltirish uchun) yoki null.
 */
export async function completePasswordReset(token: string | undefined, password: string): Promise<string | null> {
  const row = await findRow(token)
  if (!row || !row.verified_at || row.user_id === null || row.expires_at < Date.now()) return null

  const passwordHash = await hashPassword(password)
  const user = await qator<{ email: string }>("SELECT email FROM users WHERE id = ?", [row.user_id])
  if (!user) return null

  // Bitta tranzaksiyada: avval urinishni o'chiramiz — bcrypt vaqtida boshqa so'rov ishlatib ulgurgan
  // bo'lsa (o'chirilgan qator yo'q), hech narsa o'zgarmaydi. Bitta kod bilan faqat bir marta.
  const ok = await tranzaksiya(async (tx) => {
    const del = await bajar("DELETE FROM password_resets WHERE id = ? AND verified_at IS NOT NULL", [row.id], tx)
    if (del.changes === 0) return false
    await bajar("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, row.user_id], tx)
    await bajar("DELETE FROM sessions WHERE user_id = ?", [row.user_id], tx)
    await bajar("DELETE FROM login_codes WHERE user_id = ?", [row.user_id], tx)
    await bajar("DELETE FROM password_resets WHERE user_id = ?", [row.user_id], tx)
    return true
  })
  if (!ok) return null
  return user.email
}
