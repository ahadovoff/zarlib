// AI API yo'llari uchun umumiy tekshiruv (faqat serverda).

import { aiOchiqEmas, kirishKerak } from "@/lib/ai"
import { aiYoqilgan } from "@/lib/ai-config"
import { isSameOrigin, type User } from "@/lib/auth"
import { getCurrentUser } from "@/lib/session"

/**
 * Boshqa saytdan kelgan so'rov — 403, AI o'chiq — 503, kirmagan — 401.
 * Hammasi joyida bo'lsa — foydalanuvchi.
 */
export async function aiFoydalanuvchi(request: Request): Promise<{ user: User } | { response: Response }> {
  if (!isSameOrigin(request)) return { response: Response.json({ error: "Ruxsat yo'q." }, { status: 403 }) }
  if (!aiYoqilgan()) return { response: aiOchiqEmas() }
  const user = await getCurrentUser()
  if (!user) return { response: kirishKerak() }
  return { user }
}

/** JSON tanani xavfsiz o'qiydi (juda katta tana — null) */
export async function jsonTana(request: Request, maxBytes = 64 * 1024): Promise<Record<string, unknown> | null> {
  const len = Number(request.headers.get("content-length") ?? 0)
  if (len > maxBytes) return null
  try {
    const text = await request.text()
    if (text.length > maxBytes) return null
    const v = JSON.parse(text)
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null
  } catch {
    return null
  }
}

/** Xato javobi: { error: "..." } va status */
export const xato = (error: string, status = 400) => Response.json({ error }, { status })

/**
 * Javob tili: brauzer { til: "uz" | "kr" | "ru" } yuboradi. Kirill uchun model lotinda yozadi —
 * brauzer o'zi kirillga o'giradi. Rus tili uchun tizim ko'rsatmasiga qo'shimcha qator qo'shiladi.
 */
export function tilKorsatmasi(body: Record<string, unknown> | null): string {
  return body?.til === "ru"
    ? "\n\nMUHIM: Foydalanuvchi saytni rus tilida ishlatyapti. Javobni RUS TILIDA yoz (kitob nomlari, muallif ismlari va asardan iqtiboslar o'zbekcha qolsin). Kitob belgilari ([[id]]) va boblar belgisi o'zgarmasin."
    : ""
}
