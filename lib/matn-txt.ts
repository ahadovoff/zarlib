// Kitob matnini oddiy matn (TXT) fayliga aylantirish — eski saytdagi formatda.

import type { Book } from "@/lib/kitob-turlari"
import type { KitobMatni } from "@/lib/matn"
import { htmlToText } from "@/lib/sanitize"

/** TXT fayl oxiriga yoziladigan manba va litsenziya qatorlari */
function manbaQatorlari(book: Book): string[] {
  const m = book.manba
  if (!m) return []
  const out = [`Manba:      ${m.nom}`, `Havola:     ${m.havola}`, `Litsenziya: ${m.litsenziya}`]
  if (m.izoh) out.push(`Izoh:       ${m.izoh}`)
  return out
}

/** Kitobni oddiy TXT matn fayliga aylantiradi */
export function toTxt(book: Book, matn: KitobMatni): string {
  const line = "=".repeat(60)
  const out: string[] = []
  out.push(book.nomi.toUpperCase(), book.muallif, line, ...manbaQatorlari(book), "ZARLIB elektron kutubxonasi", line, "", "MUNDARIJA")
  matn.boblar.forEach((b, i) => out.push(`  ${i + 1}. ${htmlToText(b.sarlavha)}`))
  out.push("")
  for (const bob of matn.boblar) {
    out.push("", line, htmlToText(bob.sarlavha).toUpperCase(), line, "")
    for (const b of bob.bloklar) {
      const t = htmlToText(b.x)
      if (b.t === "c") out.push("        " + t.replace(/\n/g, "\n        "))
      else if (b.t === "s") out.push(t.split("\n").map((l) => "    " + l).join("\n"))
      else out.push(t)
      out.push("")
    }
    if (bob.izohlar?.length) {
      out.push("Izohlar:")
      bob.izohlar.forEach((n, i) => out.push(`  [${i + 1}] ${htmlToText(n)}`))
      out.push("")
    }
  }
  out.push("", line, "MANBA VA LITSENZIYA", line, ...manbaQatorlari(book), "", "Ushbu nusxa ZARLIB elektron kutubxonasi tomonidan tayyorlandi.", line)
  return "﻿" + out.join("\r\n") // BOM — Windows Bloknotida o'zbek harflari to'g'ri chiqishi uchun
}

/** Fayl nomi kitob nomidan: "O'tkan kunlar" -> "O'tkan_kunlar" (Windows'da taqiqlangan belgilarsiz) */
export function txtFileName(book: Book): string {
  const clean = (s: string) =>
    s
      .replace(/[‘’ʻʼ`´]/g, "'")
      .replace(/[\\/:*?"<>|«»“”]+/g, "")
      .replace(/[.,;!]+/g, "")
      .trim()
      .replace(/\s+/g, "_")
  let name = clean(book.nomi)
  // Umumiy nomlar ("She'rlar", "Tanlangan g'azallar") boshqa kitoblar bilan to'qnashmasin — muallif qo'shiladi
  if (/^(tanlangan|she'?r(lar)?|g'?azallar|maqolalar|hikoyalar|asarlar|devon|ruboiylar)/i.test(name.replace(/_/g, " "))) {
    name = clean(book.muallifQisqa || book.muallif.trim().split(/\s+/).pop() || "") + "_-_" + name
  }
  return `${name || book.id}.txt`
}
