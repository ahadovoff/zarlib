"use server"

import { isAdminEmail } from "@/lib/admin-emails"
import { getBook } from "@/lib/kitoblar"
import { oqi, sana } from "@/lib/limit"
import {
  getMeningSharhim,
  getSharhlar,
  getSharhStat,
  sharhMatniniTozala,
  sharhOchir,
  sharhYoz,
  type Sharh,
  type SharhStat,
} from "@/lib/sharhlar"
import { getCurrentUser } from "@/lib/session"

export type SharhlarJavobi = {
  stat: SharhStat
  sharhlar: (Sharh & { meniki: boolean })[]
  mening: { baho: number; matn: string | null } | null
  kirgan: boolean
  admin: boolean
}

const LIMIT_OYNA = 3600_000
const LIMIT_SONI = 20

/** Kitob bazada bormi va id to'g'ri formatdami — begona qiymat bilan yozuv qilinmasin */
async function kitobBormi(bookId: unknown): Promise<boolean> {
  return typeof bookId === "string" && Boolean(await getBook(bookId))
}

/** Kitob sahifasi ochilganda: o'rtacha baho, sharhlar va foydalanuvchining o'z sharhi */
export async function sharhlarniOl(bookId: string): Promise<SharhlarJavobi | null> {
  if (!(await kitobBormi(bookId))) return null
  const user = await getCurrentUser()
  const [stat, sharhlar, mening] = await Promise.all([
    getSharhStat(bookId),
    getSharhlar(bookId),
    user ? getMeningSharhim(user.id, bookId) : null,
  ])
  const admin = Boolean(user && isAdminEmail(user.email))
  return {
    stat,
    // userId faqat adminga yuboriladi (o'chirish tugmasi uchun), boshqalarga — faqat "meniki" belgisi
    sharhlar: sharhlar.map((s) => ({ ...s, userId: admin ? s.userId : 0, meniki: s.userId === user?.id })),
    mening,
    kirgan: Boolean(user),
    admin,
  }
}

export type SharhNatija = { ok: true } | { ok: false; error: "login" | "invalid" | "limit" }

/** Server amali: foydalanuvchining bahosi va sharhini saqlaydi (kirish, kitob va matn tekshiriladi) */
export async function sharhSaqla(bookId: string, baho: number, matn: string): Promise<SharhNatija> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "login" }
  if (!(await kitobBormi(bookId)) || !Number.isInteger(baho) || baho < 1 || baho > 5) return { ok: false, error: "invalid" }
  const key = `sharh:${user.id}`
  const bor = await oqi(key, LIMIT_OYNA)
  if (bor && bor.count >= LIMIT_SONI) return { ok: false, error: "limit" }
  await sana(key, LIMIT_OYNA)
  await sharhYoz(user.id, bookId, baho, sharhMatniniTozala(matn))
  return { ok: true }
}

/** O'z sharhini o'chirish. Admin boshqalarning sharhini ham o'chira oladi (tartib uchun). */
export async function sharhniOchir(bookId: string, kimniki: "meniki" | number): Promise<SharhNatija> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "login" }
  if (!(await kitobBormi(bookId))) return { ok: false, error: "invalid" }
  if (kimniki === "meniki") {
    await sharhOchir(user.id, bookId)
    return { ok: true }
  }
  if (!isAdminEmail(user.email) || !Number.isInteger(kimniki)) return { ok: false, error: "invalid" }
  await sharhOchir(kimniki, bookId)
  return { ok: true }
}
