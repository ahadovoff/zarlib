// Fayl ombori (faqat serverda): admin yuklagan muqovalar va kitob matnlari.
//   BLOB_READ_WRITE_TOKEN bo'lsa — Vercel Blob (private store) ga yoziladi;
//   aks holda — diskka (mahalliy ishlash uchun, hozirgidek).
// O'qishda: avval Blob, topilmasa — diskdagi/repodagi fayl (content/kitoblar dagi mavjud matnlar shunday ishlaydi).
// Fayl nomlarini chaqiruvchi tekshiradi (faqat [a-z0-9-] va kengaytma) — bu yerda ham qayta tekshiriladi.

import { access, mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import { del, get, head, put } from "@vercel/blob"

export type Joy = "kitoblar" | "muqovalar"

const NOM_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z]{2,5})$/

/** Fayllar Vercel Blob omborida saqlanadimi (internetda) yoki diskda (kompyuterda) */
export const blobYoqilgan = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim())

/** Fayl nomini tekshiradi (papkadan tashqariga chiqib ketmaslik uchun) */
function tekshir(nom: string) {
  if (!NOM_RE.test(nom)) throw new Error("noto'g'ri fayl nomi")
}

const blobNomi = (joy: Joy, nom: string) => `${joy}/${nom}`
// Yo'llar ochiq yozilgan — build faqat shu papkalarni kuzatadi (butun loyihani emas)
const diskYoli = (joy: Joy, nom: string) =>
  joy === "kitoblar"
    ? path.join(process.cwd(), "content", "kitoblar", path.basename(nom))
    : path.join(process.cwd(), "uploads", "muqovalar", path.basename(nom))

/** Faylni saqlaydi (bor bo'lsa — almashtiradi) */
export async function yoz(joy: Joy, nom: string, data: Uint8Array | string, contentType: string) {
  tekshir(nom)
  if (blobYoqilgan()) {
    await put(blobNomi(joy, nom), typeof data === "string" ? data : Buffer.from(data), {
      access: "private",
      contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
    })
    return
  }
  // Diskka: vaqtinchalik faylga yozib, keyin almashtiramiz (yarim yozilgan fayl qolmasin)
  const file = diskYoli(joy, nom)
  await mkdir(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  await writeFile(tmp, data)
  await rename(tmp, file)
}

/** Fayl mazmuni yoki topilmasa null. Blob vaqtincha ishlamasa — diskdagi nusxa (bo'lsa). */
export async function oqi(joy: Joy, nom: string): Promise<Buffer | null> {
  if (!NOM_RE.test(nom)) return null
  if (blobYoqilgan()) {
    try {
      // Kitob matni almashtirilganda eski nusxa CDN keshidan kelmasin
      const r = await get(blobNomi(joy, nom), { access: "private", useCache: joy !== "kitoblar" })
      if (r?.stream) return Buffer.from(await new Response(r.stream).arrayBuffer())
    } catch (err) {
      console.error(`[zarlib] Blob'dan o'qib bo'lmadi (${joy}/${nom}):`, err instanceof Error ? err.message : err)
    }
  }
  try {
    return await readFile(diskYoli(joy, nom))
  } catch {
    return null
  }
}

/** Fayl bormi (Blob yoki disk) */
export async function bormi(joy: Joy, nom: string): Promise<boolean> {
  return (await versiya(joy, nom)) !== null
}

/** Faylning o'zgarganini bilish uchun belgi (Blob: yuklangan vaqti; disk: o'zgarish vaqti). Yo'q bo'lsa null. */
export async function versiya(joy: Joy, nom: string): Promise<string | null> {
  if (!NOM_RE.test(nom)) return null
  if (blobYoqilgan()) {
    try {
      const h = await head(blobNomi(joy, nom))
      return `blob:${h.uploadedAt.getTime()}:${h.size}`
    } catch {
      /* Blob'da yo'q — diskdan qidiramiz */
    }
  }
  try {
    await access(diskYoli(joy, nom))
    return `disk:${(await stat(diskYoli(joy, nom))).mtimeMs}`
  } catch {
    return null
  }
}

/** Faylni o'chiradi (Blob'dagisini; disk rejimida — diskdagisini). Repodagi fayllarga internetda tegilmaydi. */
export async function ochir(joy: Joy, nom: string) {
  if (!NOM_RE.test(nom)) return
  if (blobYoqilgan()) {
    await del(blobNomi(joy, nom)).catch(() => {})
    return
  }
  await unlink(diskYoli(joy, nom)).catch(() => {})
}
