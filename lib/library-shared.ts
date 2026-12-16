// "Mening kutubxonam" holatlari — server va mijozda bir xil ishlatiladi.

import type { Progress } from "@/lib/progress-shared"

export const SAVED_STATUSES = ["oqilmoqda", "oqildi", "rejada"] as const
export type SavedStatus = (typeof SAVED_STATUSES)[number]

export const STATUS_LABEL: Record<SavedStatus, string> = {
  oqilmoqda: "O'qilmoqda",
  oqildi: "O'qildi",
  rejada: "Rejada",
}

/** Qiymat to'g'ri holatmi: o'qilmoqda, o'qildi yoki rejada */
export function isSavedStatus(value: unknown): value is SavedStatus {
  return typeof value === "string" && (SAVED_STATUSES as readonly string[]).includes(value)
}

/** Brauzerga yuboriladigan sessiya ma'lumoti (faqat kerakli maydonlar) */
export type SessionInfo = {
  /** isAdmin — faqat menyuda "Admin panel" bandini ko'rsatish uchun; ruxsat har doim serverda tekshiriladi */
  user: { name: string; email: string; isAdmin: boolean } | null
  /** kitob id -> holat */
  saved: Record<string, SavedStatus>
  /** kitob id -> qolgan joy (bazadan) */
  progress: Record<string, Progress>
  /** AI yordamchi yoqilganmi (serverda API kaliti bor) — false bo'lsa AI tugmalari ko'rinmaydi */
  ai?: boolean
}

export const EMPTY_SESSION: SessionInfo = { user: null, saved: {}, progress: {} }

/** `?keyin=` qiymatini xavfsiz qiladi: faqat sayt ichidagi yo'l (open redirect bo'lmasin) */
export function safeNextPath(value: string | null | undefined, fallback = "/mening-kutubxonam"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback
  return value
}
