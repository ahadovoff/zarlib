// Joriy foydalanuvchini o'qish (faqat serverda). cookies() o'qilgani uchun
// bu funksiyalarni ishlatadigan komponentlar <Suspense> ichida turishi kerak.

import { io } from "next/cache"
import { cookies } from "next/headers"

import { isAdminEmail } from "@/lib/admin-emails"
import { aiYoqilgan } from "@/lib/ai-config"
import { getSessionUser, SESSION_COOKIE, type User } from "@/lib/auth"
import { getSavedMap } from "@/lib/library"
import { getProgressMap } from "@/lib/progress"
import type { SessionInfo } from "@/lib/library-shared"

/** Hozirgi so'rovdagi kirgan foydalanuvchi (cookie bo'yicha), yo'q bo'lsa null */
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  // Keyingi qadamlar bazani va Date.now() ni ishlatadi —
  // Next.js ga bu so'rov vaqtidagi ish ekanini bildiramiz (prerender'ga kirmasin).
  await io()
  return getSessionUser(token)
}

/** Brauzerga beriladigan qisqa ma'lumot: ism, pochta va saqlangan kitoblar holati */
export async function loadSessionInfo(): Promise<SessionInfo> {
  const user = await getCurrentUser()
  const ai = aiYoqilgan()
  if (!user) return { user: null, saved: {}, progress: {}, ai }
  return {
    user: { name: user.name, email: user.email, isAdmin: isAdminEmail(user.email) },
    saved: await getSavedMap(user.id),
    progress: await getProgressMap(user.id),
    ai,
  }
}
