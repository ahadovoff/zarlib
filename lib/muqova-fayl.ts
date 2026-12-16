// Admin yuklagan muqova rasmlari (faqat serverda).
// Fayllar lib/ombor.ts orqali saqlanadi (internetda — Vercel Blob, mahalliyda — web/uploads/muqovalar/)
// va /muqova/{fayl} manzili orqali beriladi (app/muqova/[fayl]/route.ts). Fayl nomini foydalanuvchi emas, server yasaydi —
// "../" kabi yo'l belgilari bilan boshqa papkaga yozib bo'lmaydi.

import { randomBytes } from "node:crypto"

import { ochir, oqi, yoz } from "@/lib/ombor"
import { ID_PATTERN } from "@/lib/slug"

export const MUQOVA_MAX_BYTES = 2 * 1024 * 1024
export const MUQOVA_URL_PREFIX = "/muqova/"

export type MuqovaTuri = "jpg" | "png" | "webp" | "svg"

export const MUQOVA_MIME: Record<MuqovaTuri, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  svg: "image/svg+xml",
}

/** Faqat server yasagan nomlar: {kitob-id}-{16 hex}.{tur} */
const FAYL_RE = /^([a-z0-9]+(?:-[a-z0-9]+)*)-([0-9a-f]{16})\.(jpg|png|webp|svg)$/

/** Fayl nomi bizning formatdami ("../" kabi belgilar bilan boshqa joyga chiqib bo'lmaydi) */
export const muqovaNomiTogri = (fayl: string) => FAYL_RE.test(fayl)

/** Fayl kengaytmasidan muqova turini aniqlaydi (svg, png, jpg, webp) */
export function muqovaTuriFayldan(fayl: string): MuqovaTuri | null {
  const m = fayl.match(FAYL_RE)
  return m ? (m[3] as MuqovaTuri) : null
}

/** SVG ichida skript yoki tashqi manba bo'lmasin */
function svgXavfsizmi(text: string): boolean {
  if (!/<svg[\s>]/i.test(text)) return false
  const xavfli = [
    /<script/i,
    /<foreignObject/i,
    /<!ENTITY/i,
    /<iframe|<embed|<object/i,
    /\son[a-z]+\s*=/i, // onload=, onclick= ...
    /javascript:/i,
    // havolalar faqat ichki (#id) yoki data:image bo'lishi mumkin
    /(?:xlink:)?href\s*=\s*["']?\s*(?!#|data:image\/)[^\s"'>]/i,
    /url\(\s*["']?\s*(?!#|data:image\/)/i,
  ]
  return !xavfli.some((re) => re.test(text))
}

/** Fayl turini mazmunidan aniqlaydi (kengaytma yoki brauzer aytgan turga ishonilmaydi) */
export function muqovaTuriniAniqla(bytes: Uint8Array): MuqovaTuri | null {
  const b = bytes
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg"
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return "png"
  if (
    b.length >= 12 &&
    String.fromCharCode(...b.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...b.subarray(8, 12)) === "WEBP"
  )
    return "webp"
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(b)
    if (svgXavfsizmi(text)) return "svg"
  } catch {
    /* matn emas */
  }
  return null
}

export type MuqovaNatija = { ok: true; url: string } | { ok: false; xato: string }

/** Yuklangan faylni tekshiradi va saqlaydi. Qaytaradi: saytdagi manzil (/muqova/...). */
export async function muqovaniSaqla(kitobId: string, file: File): Promise<MuqovaNatija> {
  if (!ID_PATTERN.test(kitobId)) return { ok: false, xato: "Kitob manzili noto'g'ri" }
  if (file.size === 0) return { ok: false, xato: "Muqova fayli bo'sh" }
  if (file.size > MUQOVA_MAX_BYTES) return { ok: false, xato: "Muqova 2 MB dan oshmasin" }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const tur = muqovaTuriniAniqla(bytes)
  if (!tur) {
    return {
      ok: false,
      xato: "Muqova JPG, PNG, WEBP yoki SVG bo'lsin (SVG ichida skript va tashqi havolalar bo'lmasin)",
    }
  }
  const fayl = `${kitobId}-${randomBytes(8).toString("hex")}.${tur}`
  if (!muqovaNomiTogri(fayl)) return { ok: false, xato: "Fayl nomini yasab bo'lmadi" }
  await yoz("muqovalar", fayl, bytes, MUQOVA_MIME[tur])
  return { ok: true, url: MUQOVA_URL_PREFIX + fayl }
}

/** Admin yuklagan muqovani o'chiradi. Eski (public/muqovalar) muqovalarga tegilmaydi. */
export async function muqovaniOchir(url: string | undefined) {
  if (!url?.startsWith(MUQOVA_URL_PREFIX)) return
  const fayl = url.slice(MUQOVA_URL_PREFIX.length)
  if (muqovaNomiTogri(fayl)) await ochir("muqovalar", fayl).catch(() => {})
}

/** Yuklangan muqova faylini o'qiydi */
export async function muqovaniOqi(fayl: string): Promise<{ bytes: Buffer; tur: MuqovaTuri } | null> {
  const tur = muqovaTuriFayldan(fayl)
  if (!tur) return null
  const bytes = await oqi("muqovalar", fayl)
  return bytes ? { bytes, tur } : null
}
