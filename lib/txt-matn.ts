// Admin yuklagan .txt faylni o'qish oynasi formatiga (content/kitoblar/{id}.json) aylantirish.
// Mijozda (oldindan ko'rish) ham, serverda (saqlash) ham aynan shu funksiya ishlaydi.
//
// Qoidalar:
//   # Bob nomi      — alohida qatorda: yangi bob boshlanadi
//   (bo'sh qator)   — yangi xatboshi
//   > she'r qatori  — she'r bandi (ketma-ket ">" qatorlari bitta band; bo'sh qator yoki ">" — bandlar orasi)
//   boshqa qatorlar — joriy xatboshiga qo'shiladi
// Matndagi HTML 3-bosqichdagi qoidalar bo'yicha tozalanadi (faqat b, i, em, strong, br, sup, sub, a, span).

import type { Blok, Bob } from "@/lib/matn-turlari"
import { sanitizeHtml } from "@/lib/sanitize"

export type TxtNatija = {
  boblar: Bob[]
  bobSoni: number
  xatboshiSoni: number
  bandSoni: number
  /** Ogohlantirishlar (masalan, bo'sh bob) — saqlashga to'sqinlik qilmaydi */
  ogohlantirishlar: string[]
}

export const TXT_MAX_BYTES = 15 * 1024 * 1024

/** Baytlarni qat'iy UTF-8 sifatida o'qiydi; UTF-8 bo'lmasa — null */
export function decodeUtf8(bytes: ArrayBuffer | Uint8Array): string | null {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    return null
  }
}

/** Admin yuklagan TXT faylni boblar va xatboshilarga ajratadi */
export function parseTxt(raw: string, standartSarlavha: string): TxtNatija {
  const lines = raw.replace(/^﻿/, "").replace(/\r\n?/g, "\n").split("\n")
  const boblar: Bob[] = []
  let bob: Bob | null = null
  let para: string[] = []
  let band: string[] = []

  const ensureBob = () => {
    if (!bob) {
      bob = { sarlavha: boblar.length === 0 ? standartSarlavha : "Davomi", bloklar: [] }
      boblar.push(bob)
    }
    return bob
  }
  const push = (t: Blok["t"], text: string) => {
    const x = sanitizeHtml(text.trim())
    if (x) ensureBob().bloklar.push({ t, x })
  }
  const flushPara = () => {
    if (para.length) push("p", para.join(" ").replace(/\s+/g, " "))
    para = []
  }
  const flushBand = () => {
    if (band.length) push("s", band.join("\n"))
    band = []
  }

  for (const line of lines) {
    const heading = line.match(/^#\s+(.+?)\s*$/)
    if (heading) {
      flushPara()
      flushBand()
      bob = { sarlavha: sanitizeHtml(heading[1]), bloklar: [] }
      boblar.push(bob)
      continue
    }
    const poem = line.match(/^>\s?(.*)$/)
    if (poem) {
      flushPara()
      const text = poem[1].trimEnd()
      if (text.trim()) band.push(text.trim())
      else flushBand()
      continue
    }
    if (!line.trim()) {
      flushPara()
      flushBand()
      continue
    }
    flushBand()
    para.push(line.trim())
  }
  flushPara()
  flushBand()

  // Sarlavhadan oldingi kirish matni bo'lmasa va birinchi bob bo'sh bo'lsa ham saqlaymiz — ogohlantiramiz
  const ogohlantirishlar: string[] = []
  boblar.forEach((b, i) => {
    if (b.bloklar.length === 0) ogohlantirishlar.push(`${i + 1}-bob ("${b.sarlavha}") bo'sh — unda matn yo'q.`)
  })

  let xatboshiSoni = 0
  let bandSoni = 0
  for (const b of boblar)
    for (const x of b.bloklar) {
      if (x.t === "s") bandSoni++
      else xatboshiSoni++
    }

  return { boblar, bobSoni: boblar.length, xatboshiSoni, bandSoni, ogohlantirishlar }
}
