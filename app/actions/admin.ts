"use server"

import { revalidatePath } from "next/cache"

import { getAdminUser } from "@/lib/admin"
import { isAdminEmail } from "@/lib/admin-emails"
import { setBlocked } from "@/lib/auth"
import { qator } from "@/lib/db"
import { sharhOchir } from "@/lib/sharhlar"

export type AdminNatija = { ok: true } | { ok: false; error: string }

/** Foydalanuvchini bloklash / blokdan chiqarish. Adminni yoki o'zini bloklab bo'lmaydi. */
export async function foydalanuvchiniBloklash(userId: number, bloklash: boolean): Promise<AdminNatija> {
  const admin = await getAdminUser()
  if (!admin) return { ok: false, error: "Ruxsat yo'q." }
  if (!Number.isInteger(userId) || typeof bloklash !== "boolean") return { ok: false, error: "Noto'g'ri so'rov." }
  if (userId === admin.id) return { ok: false, error: "O'zingizni bloklay olmaysiz." }
  const u = await qator<{ email: string }>("SELECT email FROM users WHERE id = ?", [userId])
  if (!u) return { ok: false, error: "Foydalanuvchi topilmadi." }
  if (isAdminEmail(u.email)) return { ok: false, error: "Adminni bloklab bo'lmaydi." }
  await setBlocked(userId, bloklash)
  revalidatePath("/admin/foydalanuvchilar")
  revalidatePath("/admin/sharhlar")
  return { ok: true }
}

/** Istalgan foydalanuvchining sharhini o'chirish */
export async function adminSharhniOchir(userId: number, bookId: string): Promise<AdminNatija> {
  const admin = await getAdminUser()
  if (!admin) return { ok: false, error: "Ruxsat yo'q." }
  if (!Number.isInteger(userId) || typeof bookId !== "string") return { ok: false, error: "Noto'g'ri so'rov." }
  await sharhOchir(userId, bookId)
  revalidatePath("/admin/sharhlar")
  return { ok: true }
}
