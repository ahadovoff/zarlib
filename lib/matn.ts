// Kitob matnlarini o'qish (faqat serverda). Manba: lib/ombor.ts — avval Vercel Blob (admin yuklagan),
// keyin repodagi content/kitoblar/{id}.json (scripts/matnlarni-kochir.mjs yaratgan). Natijalar "use cache" bilan keshlanadi —
// matnlar faqat qayta ko'chirilganda o'zgaradi.

import { cacheLife, cacheTag } from "next/cache"

import { oqi, versiya } from "@/lib/ombor"
import { htmlToText, sanitizeHtml } from "@/lib/sanitize"

import type { BlokTuri, KitobMatni } from "@/lib/matn-turlari"

export type { Blok, BlokTuri, Bob, KitobMatni } from "@/lib/matn-turlari"

/** Mundarija va progress hisobi uchun qisqa ma'lumot */
export type MatnInfo = {
  boblar: { sarlavha: string }[]
  /** Har bir bob boshlanishigacha bo'lgan ulush (0..1) — umumiy progress uchun; oxirgi element 1 */
  ulushlar: number[]
}

/** Ko'rsatishga tayyor (xavfsiz HTML) bob */
export type TayyorBob = {
  raqam: number
  jami: number
  sarlavha: string
  bloklar: { t: BlokTuri; html: string }[]
  izohlar: string[]
}

const ID_RE = /^[a-z0-9-]{1,80}$/

/** Kitob matni JSON faylini o'qiydi (id tekshiriladi — boshqa faylga chiqib ketmaslik uchun) */
async function readMatn(id: string): Promise<KitobMatni | null> {
  if (!ID_RE.test(id)) return null // yo'l orqali boshqa faylga chiqib ketmaslik uchun
  try {
    const buf = await oqi("kitoblar", `${id}.json`)
    return buf ? (JSON.parse(buf.toString("utf8")) as KitobMatni) : null
  } catch {
    return null
  }
}

/** Admin matnni almashtirganda tozalanadigan kesh tegi */
export const matnTag = (id: string) => `matn:${id}`

/** Matn versiyasi (AI bo'laklari indeksi uchun): matn o'zgarsa yangilanadi. Matn yo'q bo'lsa null. */
export async function matnVersiyasi(id: string): Promise<string | null> {
  "use cache"
  cacheLife("max")
  cacheTag(matnTag(id))
  if (!ID_RE.test(id)) return null
  return versiya("kitoblar", `${id}.json`)
}

/** Kitob mundarijasi va har bir bobning ulushi (umumiy foizni hisoblash uchun) */
export async function getMatnInfo(id: string): Promise<MatnInfo | null> {
  "use cache"
  cacheLife("max")
  cacheTag(matnTag(id))
  const matn = await readMatn(id)
  if (!matn) return null
  const hajmlar = matn.boblar.map((b) => Math.max(1, b.bloklar.reduce((n, x) => n + x.x.length, 0)))
  const jami = hajmlar.reduce((a, b) => a + b, 0)
  const ulushlar = [0]
  for (const h of hajmlar) ulushlar.push(ulushlar[ulushlar.length - 1] + h / jami)
  ulushlar[ulushlar.length - 1] = 1
  return {
    boblar: matn.boblar.map((b) => ({ sarlavha: b.sarlavha })),
    ulushlar,
  }
}

/** Izoh havolasi: <sup class="fn">3</sup> -> izohga sakraydigan havola */
function linkFootnotes(html: string, izohSoni: number): string {
  return html.replace(/<sup class="fn">(\d+)<\/sup>/g, (m, n) => {
    const k = Number(n)
    if (k < 1 || k > izohSoni) return m
    return `<sup class="fn"><a href="#izoh-${k}" id="havola-${k}" aria-label="${k}-izoh">${k}</a></sup>`
  })
}

/** `raqam` — 1 dan boshlanadi. Bob mavjud bo'lmasa null. */
export async function getBob(id: string, raqam: number): Promise<TayyorBob | null> {
  "use cache"
  cacheLife("max")
  cacheTag(matnTag(id))
  const matn = await readMatn(id)
  if (!matn || !Number.isInteger(raqam) || raqam < 1 || raqam > matn.boblar.length) return null
  const bob = matn.boblar[raqam - 1]
  const izohlar = (bob.izohlar ?? []).map(sanitizeHtml)
  // Ko'p kitoblarda birinchi xatboshi bob sarlavhasining takrori — uni tashlab ketamiz
  const norm = (s: string) => htmlToText(s).replace(/[‘’ʻʼ`']/g, "'").replace(/\s+/g, " ").trim().toLowerCase()
  const bloklar = bob.bloklar.length > 1 && norm(bob.bloklar[0].x) === norm(bob.sarlavha) ? bob.bloklar.slice(1) : bob.bloklar
  return {
    raqam,
    jami: matn.boblar.length,
    sarlavha: sanitizeHtml(bob.sarlavha),
    bloklar: bloklar.map((b) => ({ t: b.t, html: linkFootnotes(sanitizeHtml(b.x), izohlar.length) })),
    izohlar,
  }
}

/** TXT yuklab olish uchun to'liq matn (keshlanmaydi — kam so'raladi) */
export async function getFullMatn(id: string): Promise<KitobMatni | null> {
  return readMatn(id)
}
