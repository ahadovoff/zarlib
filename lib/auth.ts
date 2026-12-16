import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto"
import { compare, hash } from "bcryptjs"

import { bajar, qator } from "@/lib/db"
import { oqi, sana, tozala } from "@/lib/limit"

export const SESSION_COOKIE = "kutubxona_session"
export const PENDING_COOKIE = "kutubxona_pending"

export const CODE_TTL_MS = 10 * 60 * 1000 // kod 10 daqiqa amal qiladi
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000 // sessiya 7 kun
export const MAX_CODE_ATTEMPTS = 5 // 5 ta xato urinishdan keyin kod bekor qilinadi
export const RESEND_COOLDOWN_MS = 60 * 1000 // kodni qayta yuborish oralig'i — 60 soniyada bir marta
const BCRYPT_ROUNDS = 12

export type User = { id: number; name: string; email: string }

/* ---------- So'rov manbasini tekshirish (CSRF) ---------- */

/**
 * Brauzer POST so'rovlarida `Origin` sarlavhasini yuboradi. U bo'lsa va boshqa saytdan
 * kelgan bo'lsa — rad etamiz. (Server Actions buni Next.js ichida o'zi tekshiradi.)
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin")
  if (!origin) return true
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

/* ---------- Parol taxminiga cheklov (bazada — barcha server nusxalari uchun umumiy) ---------- */

const LOGIN_WINDOW_MS = 15 * 60 * 1000
const LOGIN_MAX_FAILS = 10
const loginKey = (email: string) => `login:${email}`

/** Bir pochta uchun 15 daqiqada 10 tadan ortiq xato parol bo'lsa — vaqtincha bloklanadi. */
export async function isLoginLocked(email: string): Promise<boolean> {
  const r = await oqi(loginKey(email), LOGIN_WINDOW_MS)
  return Boolean(r && r.count >= LOGIN_MAX_FAILS)
}

/** Noto'g'ri parol urinishini sanaydi (ko'p bo'lsa vaqtincha bloklanadi) */
export async function recordLoginFail(email: string) {
  await sana(loginKey(email), LOGIN_WINDOW_MS)
}

/** Muvaffaqiyatli kirishdan keyin urinishlar hisobini tozalaydi */
export async function clearLoginFails(email: string) {
  await tozala(loginKey(email))
}

/** Matnning SHA-256 xeshi (tokenlar bazada shu ko'rinishda saqlanadi) */
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex")
/** Tasodifiy xavfsiz token (sessiya cookie'si uchun) */
export const newToken = () => randomBytes(32).toString("base64url")

/** Parolni bcrypt bilan xeshlaydi (ro'yxatdan o'tish va parolni tiklash uchun bir xil) */
export const hashPassword = (password: string) => hash(password, BCRYPT_ROUNDS)

/** Sessiya cookie'si sozlamalari: httpOnly (JavaScript o'qiy olmaydi), secure, muddat */
export function cookieOptions(maxAgeMs: number) {
  return {
    httpOnly: true, // JavaScript cookie'ni o'qiy olmaydi
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" || process.env.VERCEL === "1", // internetda faqat HTTPS orqali
    path: "/",
    maxAge: Math.floor(maxAgeMs / 1000),
  }
}

/* ---------- Foydalanuvchilar ---------- */

/** Yangi foydalanuvchi yaratadi: parol bcrypt bilan xeshlanadi; email band bo'lsa — null */
export async function createUser(name: string, email: string, password: string): Promise<User | null> {
  const passwordHash = await hashPassword(password)
  if (await qator("SELECT 1 AS bor FROM users WHERE email = ?", [email])) return null
  const r = await bajar("INSERT OR IGNORE INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)", [
    name,
    email,
    passwordHash,
    Date.now(),
  ])
  if (r.changes === 0) return null // shu orada boshqa so'rov yaratib ulgurdi
  return { id: r.lastId, name, email }
}

// Mavjud bo'lmagan pochta uchun ham bcrypt ishlaydi: javob vaqtidan pochta bazada bor-yo'qligini bilib bo'lmasin.
let dummyHash: Promise<string> | undefined

/** Email va parolni tekshiradi: to'g'ri bo'lsa — foydalanuvchi, aks holda null */
export async function checkPassword(email: string, password: string): Promise<User | null> {
  const row = await qator<User & { password_hash: string }>("SELECT id, name, email, password_hash FROM users WHERE email = ?", [email])
  if (!row) {
    dummyHash ??= hash("kutubxona-dummy-password", BCRYPT_ROUNDS)
    await compare(password, await dummyHash)
    return null
  }
  return (await compare(password, row.password_hash)) ? { id: row.id, name: row.name, email: row.email } : null
}

/* ---------- 6 xonali kodlar ---------- */

const codeHash = (pendingId: string, code: string) => sha256(`${pendingId}:${code}`)

/** Foydalanuvchi uchun yangi kod yaratadi. Eski kodlari bekor bo'ladi. Brauzerga beriladigan token va kodni qaytaradi. */
export async function issueLoginCode(userId: number) {
  const pendingToken = newToken()
  const id = sha256(pendingToken)
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0")
  const now = Date.now()
  await bajar("DELETE FROM login_codes WHERE user_id = ? OR expires_at < ?", [userId, now])
  await bajar("INSERT INTO login_codes (id, user_id, code_hash, expires_at, sent_at) VALUES (?, ?, ?, ?, ?)", [
    id,
    userId,
    codeHash(id, code),
    now + CODE_TTL_MS,
    now,
  ])
  return { pendingToken, code }
}

type CodeRow = { id: string; user_id: number; code_hash: string; expires_at: number; attempts: number; sent_at: number }

/** Tasdiqlash kodi yozuvini vaqtinchalik token bo'yicha topadi */
function findCode(pendingToken: string) {
  return qator<CodeRow>("SELECT * FROM login_codes WHERE id = ?", [sha256(pendingToken)])
}

/** Kodni serverda tekshiradi. To'g'ri bo'lsa kod o'chiriladi (qayta ishlatib bo'lmaydi) va foydalanuvchi id'si qaytadi. */
export async function verifyLoginCode(
  pendingToken: string,
  code: string
): Promise<{ ok: true; userId: number } | { ok: false; reason: "expired" | "wrong" | "locked" }> {
  const row = await findCode(pendingToken)
  if (!row || row.expires_at < Date.now() || row.attempts >= MAX_CODE_ATTEMPTS) {
    if (row) await bajar("DELETE FROM login_codes WHERE id = ?", [row.id])
    return { ok: false, reason: "expired" }
  }
  const expected = Buffer.from(row.code_hash, "hex")
  const given = Buffer.from(codeHash(row.id, code), "hex")
  if (!/^\d{6}$/.test(code) || !timingSafeEqual(expected, given)) {
    // 5-xato urinishda kod darhol bekor qilinadi
    if (row.attempts + 1 >= MAX_CODE_ATTEMPTS) {
      await bajar("DELETE FROM login_codes WHERE id = ?", [row.id])
      return { ok: false, reason: "locked" }
    }
    await bajar("UPDATE login_codes SET attempts = attempts + 1 WHERE id = ?", [row.id])
    return { ok: false, reason: "wrong" }
  }
  // Bir vaqtda ikki so'rov kelsa ham kod faqat bir marta ishlatiladi
  const del = await bajar("DELETE FROM login_codes WHERE id = ?", [row.id])
  if (del.changes === 0) return { ok: false, reason: "expired" }
  return { ok: true, userId: row.user_id }
}

/** Shu kirish urinishi uchun yangi kod yaratadi (eski kod bekor bo'ladi). 60 soniyadan tez so'ralsa "cooldown". */
export async function reissueLoginCode(
  pendingToken: string
): Promise<{ code: string; user: User } | { error: "expired" } | { error: "cooldown"; retryAfterSec: number }> {
  const row = await findCode(pendingToken)
  const now = Date.now()
  if (!row || row.expires_at < now) return { error: "expired" }
  const wait = RESEND_COOLDOWN_MS - (now - row.sent_at)
  if (wait > 0) return { error: "cooldown", retryAfterSec: Math.ceil(wait / 1000) }
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0")
  await bajar("UPDATE login_codes SET code_hash = ?, expires_at = ?, sent_at = ?, attempts = 0 WHERE id = ?", [
    codeHash(row.id, code),
    now + CODE_TTL_MS,
    now,
    row.id,
  ])
  const user = await qator<User>("SELECT id, name, email FROM users WHERE id = ?", [row.user_id])
  if (!user) return { error: "expired" }
  return { code, user }
}

/* ---------- Sessiyalar ---------- */

/** Yangi sessiya ochadi: tokenni qaytaradi, bazaga esa uning xeshini yozadi */
export async function createSession(userId: number) {
  const token = newToken()
  const now = Date.now()
  await bajar("DELETE FROM sessions WHERE expires_at < ?", [now])
  await bajar("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", [sha256(token), userId, now + SESSION_TTL_MS])
  await bajar("UPDATE users SET last_login_at = ? WHERE id = ?", [now, userId])
  return token
}

/** Cookie'dagi token bo'yicha foydalanuvchini topadi (muddati o'tgan yoki bloklangan bo'lsa — null) */
export async function getSessionUser(token: string | undefined): Promise<User | null> {
  if (!token) return null
  const row = await qator<User>(
    "SELECT u.id, u.name, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? AND u.blocked_at IS NULL",
    [sha256(token), Date.now()]
  )
  return row ?? null
}

/** Admin bloklagan foydalanuvchimi */
export async function isBlocked(userId: number): Promise<boolean> {
  return Boolean(await qator("SELECT 1 AS bor FROM users WHERE id = ? AND blocked_at IS NOT NULL", [userId]))
}

/** Bloklash yoki blokdan chiqarish. Bloklanganda barcha sessiyalari va kirish kodlari o'chiriladi. */
export async function setBlocked(userId: number, blocked: boolean) {
  await bajar("UPDATE users SET blocked_at = ? WHERE id = ?", [blocked ? Date.now() : null, userId])
  if (blocked) {
    await bajar("DELETE FROM sessions WHERE user_id = ?", [userId])
    await bajar("DELETE FROM login_codes WHERE user_id = ?", [userId])
  }
}

/** Sessiyani o'chiradi (saytdan chiqish) */
export async function deleteSession(token: string | undefined) {
  if (token) await bajar("DELETE FROM sessions WHERE token_hash = ?", [sha256(token)])
}
