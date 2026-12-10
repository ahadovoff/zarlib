// Admin kitob formasi uchun tekshiruv qoidalari (zod). Server har bir saqlashda shu sxema bilan
// tekshiradi; mijoz faqat qulaylik uchun maydon nomlari va xabarlardan foydalanadi.
// Barcha matn maydonlaridan HTML teglari olib tashlanadi (sayt ularni oddiy matn sifatida chiqaradi).

import { z } from "zod"

import { htmlToText } from "@/lib/sanitize"
import { ID_MAX, ID_PATTERN } from "@/lib/slug"

/** HTML teglarini olib tashlaydi, satr oxirlarini bir xil qiladi, chetdagi bo'sh joylarni kesadi */
export const oddiyMatn = (s: string) =>
  htmlToText(s.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ""))
    .replace(/<[^>]*>?/g, "") // entity'lardan ochilib qolgan teglar ham qolmasin
    .replace(/\r\n?/g, "\n")
    .replace(/\u0000/g, "")
    .trim()

const matn = (nomi: string, min: number, max: number) =>
  z
    .string({ error: `${nomi} kiritilmagan` })
    .transform(oddiyMatn)
    .pipe(
      z
        .string()
        .min(min, min <= 1 ? `${nomi} kiritilmagan` : `${nomi} kamida ${min} ta belgidan iborat bo'lsin`)
        .max(max, `${nomi} ${max} ta belgidan oshmasin`)
    )

const ixtiyoriy = (nomi: string, max: number) =>
  z
    .string()
    .optional()
    .transform((s) => (s ? oddiyMatn(s) : ""))
    .pipe(z.string().max(max, `${nomi} ${max} ta belgidan oshmasin`))

const rang = z
  .string({ error: "Rang tanlanmagan" })
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Rang #RRGGBB ko'rinishida bo'lsin")
  .transform((s) => s.toLowerCase())

export const HOLATLAR = ["matn", "mavjud"] as const

export const kitobSchema = z
  .object({
    id: z
      .string({ error: "Manzil (id) kiritilmagan" })
      .trim()
      .min(1, "Manzil (id) kiritilmagan")
      .max(ID_MAX, `Manzil ${ID_MAX} ta belgidan oshmasin`)
      .regex(ID_PATTERN, "Faqat kichik lotin harflari, raqamlar va \"-\" (masalan: otkan-kunlar)"),
    nomi: matn("Kitob nomi", 1, 200),
    muallif: matn("Muallif", 2, 120),
    janr: matn("Janr", 2, 60),
    yil: matn("Yil", 1, 30).pipe(
      z.string().regex(/^[0-9IVXLCivxlc\s–—\-.,'ʼasrlomnchy]+$/u, "Yil: masalan 1926, \"XV asr\" yoki \"1914–1936\"")
    ),
    sahifalar: z.preprocess(
      (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
      z.coerce
        .number({ error: "Sahifalar soni raqam bo'lsin" })
        .int("Sahifalar soni butun son bo'lsin")
        .min(1, "Sahifalar soni kamida 1")
        .max(20000, "Sahifalar soni juda katta")
        .optional()
    ),
    til: matn("Til", 2, 40),
    qisqa: matn("Qisqa tavsif", 10, 300),
    tavsif: matn("Batafsil tavsif", 20, 10000),
    holat: z.enum(HOLATLAR, { error: "Holatni tanlang" }),
    manbaNom: ixtiyoriy("Manba nomi", 200),
    manbaHavola: ixtiyoriy("Manba havolasi", 500),
    manbaLitsenziya: ixtiyoriy("Litsenziya", 500),
    manbaIzoh: ixtiyoriy("Manba izohi", 1000),
    izoh: ixtiyoriy("Izoh", 1000),
    rang1: rang,
    rang2: rang,
  })

export type KitobForma = z.infer<typeof kitobSchema>

/** Maydon -> birinchi xato xabari */
export type MaydonXatolari = Partial<Record<keyof KitobForma | "muqova" | "matnFayl" | "umumiy", string>>

/**
 * Formani tekshiradi. Holatga bog'liq qoidalar (to'liq matn uchun manba majburiy) boshqa
 * maydonlardagi xatolardan qat'i nazar tekshiriladi — barcha xatolar bir vaqtda ko'rinadi.
 */
export function kitobniTekshir(
  raw: Record<string, unknown>
): { ok: true; data: KitobForma } | { ok: false; errors: MaydonXatolari } {
  const res = kitobSchema.safeParse(raw)
  const errors: Record<string, string> = {}
  if (!res.success) {
    const flat = z.flattenError(res.error).fieldErrors as Record<string, string[] | undefined>
    for (const [k, v] of Object.entries(flat)) if (v?.[0]) errors[k] = v[0]
  }
  const str = (k: string) => (typeof raw[k] === "string" ? oddiyMatn(raw[k] as string) : "")
  const havola = str("manbaHavola")
  if (!errors.manbaHavola && havola && !/^https?:\/\/[^\s<>"]+$/i.test(havola)) {
    errors.manbaHavola = "Havola http:// yoki https:// bilan boshlansin"
  }
  if (raw.holat === "matn") {
    if (!errors.manbaNom && !str("manbaNom")) errors.manbaNom = "To'liq matn uchun manba nomi kerak"
    if (!errors.manbaHavola && !havola) errors.manbaHavola = "To'liq matn uchun manba havolasi kerak"
    if (!errors.manbaLitsenziya && !str("manbaLitsenziya")) errors.manbaLitsenziya = "To'liq matn uchun litsenziya kerak"
  }
  if (Object.keys(errors).length > 0 || !res.success) return { ok: false, errors: errors as MaydonXatolari }
  return { ok: true, data: res.data }
}
