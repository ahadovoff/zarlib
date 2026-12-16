// O'qish jarayoni — server va brauzerda umumiy turlar va localStorage yordamchilari.

export type Progress = {
  /** Bob raqami (1 dan) */
  bob: number
  /** Bob ichidagi aylantirish foizi (0..100) */
  foiz: number
  /** Butun kitob bo'yicha foiz (0..100) */
  umumiy: number
  /** Yangilangan vaqt (ms) */
  t: number
}

export const PROGRESS_KEY = "zarlib-oqish"

/** Qiymat to'g'ri o'qish jarayoni obyektimi (bob, foiz, umumiy, vaqt) */
export function isProgress(v: unknown): v is Progress {
  if (!v || typeof v !== "object") return false
  const p = v as Record<string, unknown>
  const num = (x: unknown, min: number, max: number) => typeof x === "number" && Number.isFinite(x) && x >= min && x <= max
  return (
    num(p.bob, 1, 100_000) && Number.isInteger(p.bob) && num(p.foiz, 0, 100) && num(p.umumiy, 0, 100) && num(p.t, 0, 8.64e15)
  )
}

/** Brauzer: barcha kitoblar bo'yicha qolgan joy (kirmagan foydalanuvchi uchun asosiy manba) */
export function readLocalProgress(): Record<string, Progress> {
  try {
    const all = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}")
    return all && typeof all === "object" ? all : {}
  } catch {
    return {}
  }
}

/** Brauzer xotirasidan shu kitobning o'qish joyini o'qiydi */
export function readLocalBookProgress(bookId: string): Progress | null {
  const p = readLocalProgress()[bookId]
  return isProgress(p) ? p : null
}

/** O'qish joyini brauzer xotirasiga yozadi */
export function writeLocalProgress(bookId: string, p: Progress) {
  try {
    const all = readLocalProgress()
    all[bookId] = p
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(all))
  } catch {
    // localStorage yo'q yoki to'lgan — e'tiborsiz qoldiramiz
  }
}

/** Ikki manbadan (brauzer va baza) eng yangisini tanlaydi */
export function newest(a: Progress | null | undefined, b: Progress | null | undefined): Progress | null {
  if (!a) return b ?? null
  if (!b) return a
  return b.t > a.t ? b : a
}

/** Foizni matnga aylantiradi: 42.6 → "43%" */
export const foizMatni = (n: number) => `${Math.round(n)}%`
