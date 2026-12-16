// Admin tekshiruvi — faqat serverda. Har bir admin sahifasi va admin API yo'li shu yerdan foydalanadi.
// Admin bo'lmaganlarga 404 qaytariladi: admin panel borligi tashqaridan bilinmasin.

import { notFound } from "next/navigation"

import { isAdminEmail } from "@/lib/admin-emails"
import { isSameOrigin, type User } from "@/lib/auth"
import { getCurrentUser } from "@/lib/session"

/** Joriy foydalanuvchi admin bo'lsa — uni qaytaradi, aks holda null */
export async function getAdminUser(): Promise<User | null> {
  const user = await getCurrentUser()
  return user && isAdminEmail(user.email) ? user : null
}

/** Admin sahifalari uchun: admin bo'lmasa — 404 */
export async function requireAdminPage(): Promise<User> {
  const user = await getAdminUser()
  if (!user) notFound()
  return user
}

const notFoundResponse = () => Response.json({ error: "Topilmadi" }, { status: 404 })

/**
 * Admin API yo'llari uchun. Admin bo'lmasa — 404 javobi, boshqa saytdan kelgan
 * o'zgartiruvchi so'rov (CSRF) — 403. Hammasi joyida bo'lsa — foydalanuvchi.
 */
export async function guardAdminApi(request: Request): Promise<{ user: User } | { response: Response }> {
  const user = await getAdminUser()
  if (!user) return { response: notFoundResponse() }
  if (request.method !== "GET" && request.method !== "HEAD" && !isSameOrigin(request)) {
    return { response: Response.json({ error: "Ruxsat yo'q" }, { status: 403 }) }
  }
  return { user }
}
