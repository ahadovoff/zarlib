// Bir martalik skript: ../kitoblar/*.js (ZARLIB_MATN({...})) -> web/content/kitoblar/{id}.json
//
// Ishga tushirish (web/ papkasidan):  node scripts/matnlarni-kochir.mjs
// Eski fayllar faqat o'qiladi, o'zgartirilmaydi.
//
// Qaysi kitobning matni borligi data/books.ts dagi `holat: "matn"` va `matn` maydonidan olinadi.
// .js bo'lsa — undan (tuzilgan: boblar, bloklar, izohlar). Faqat .txt bo'lsa — oddiy matndan
// boblarga ajratib olinadi (zaxira yo'l).

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const rootDir = path.resolve(webDir, "..")
const outDir = path.join(webDir, "content", "kitoblar")
fs.mkdirSync(outDir, { recursive: true })

// data/books.ts — JSON.stringify bilan yozilgan massiv, uni to'g'ridan-to'g'ri o'qiymiz
const booksTs = fs.readFileSync(path.join(webDir, "data", "books.ts"), "utf8")
const marker = "export const BOOKS: Book[] = "
const books = JSON.parse(booksTs.slice(booksTs.indexOf(marker) + marker.length))

/** Vikimanbadan qolgan texnik belgilarni tozalash (HTML xavfsizligi ko'rsatishda alohida tekshiriladi) */
function cleanX(x) {
  return String(x ?? "")
    .replace(/&lt;\/?nowiki&gt;/gi, "")
    .replace(/<\/?nowiki>/gi, "")
    .replace(/\r\n?/g, "\n")
}

/** Eski saytning JS kitob faylidan matnni ajratib oladi */
function fromJs(file) {
  const src = fs.readFileSync(file, "utf8").replace(/^﻿/, "")
  const start = src.indexOf("ZARLIB_MATN(")
  const end = src.lastIndexOf(")")
  if (start < 0 || end < start) throw new Error("ZARLIB_MATN(...) topilmadi")
  return JSON.parse(src.slice(start + "ZARLIB_MATN(".length, end))
}

/** Zaxira: .txt (eski saytning eksport formati yoki oddiy matn) -> boblar */
function fromTxt(file, id) {
  const lines = fs.readFileSync(file, "utf8").replace(/^﻿/, "").replace(/\r\n?/g, "\n").split("\n")
  const rule = /^={10,}\s*$/
  const boblar = []
  let current = null
  let para = []
  const flush = () => {
    if (current && para.length) current.bloklar.push({ t: "p", x: para.join(" ").trim() })
    para = []
  }
  for (let i = 0; i < lines.length; i++) {
    // "=====\nSARLAVHA\n=====" ko'rinishidagi bob boshlanishi
    if (rule.test(lines[i]) && rule.test(lines[i + 2] ?? "") && lines[i + 1]?.trim()) {
      flush()
      current = { sarlavha: lines[i + 1].trim(), bloklar: [] }
      boblar.push(current)
      i += 2
      continue
    }
    if (!current) continue // sarlavha/manba qismi
    if (!lines[i].trim()) flush()
    else para.push(lines[i].trim())
  }
  flush()
  const real = boblar.filter((b) => b.bloklar.length && !/^MANBA VA LITSENZIYA$/i.test(b.sarlavha))
  if (real.length === 0) {
    // Bob belgilari yo'q — butun matn bitta bob
    const text = lines.join("\n").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    return { id, boblar: [{ sarlavha: "Matn", bloklar: text.map((x) => ({ t: "p", x })) }] }
  }
  return { id, boblar: real }
}

const natija = { js: 0, txt: 0 }
const topilmadi = []
let jamiBob = 0
let engKattaBob = { id: "", bob: "", hajm: 0 }

for (const book of books) {
  if (book.holat !== "matn") continue
  const rel = book.matn || `kitoblar/${book.id}.js`
  const jsFile = path.join(rootDir, rel.replace(/\.txt$/, ".js"))
  const txtFile = path.join(rootDir, rel.replace(/\.js$/, ".txt"))

  let data
  try {
    if (fs.existsSync(jsFile)) {
      data = fromJs(jsFile)
      natija.js++
    } else if (fs.existsSync(txtFile)) {
      data = fromTxt(txtFile, book.id)
      natija.txt++
    } else {
      topilmadi.push(`${book.id} (${rel})`)
      continue
    }
  } catch (err) {
    topilmadi.push(`${book.id} — o'qib bo'lmadi: ${err.message}`)
    continue
  }

  const boblar = (data.boblar ?? [])
    .map((bob, i) => ({
      sarlavha: cleanX(bob.sarlavha).trim() || `${i + 1}-bob`,
      bloklar: (bob.bloklar ?? [])
        .map((b) => ({ t: ["p", "s", "c"].includes(b.t) ? b.t : "p", x: cleanX(b.x).trim() }))
        .filter((b) => b.x),
      ...(bob.izohlar?.length ? { izohlar: bob.izohlar.map(cleanX) } : {}),
    }))
    .filter((bob) => bob.bloklar.length)

  if (boblar.length === 0) {
    topilmadi.push(`${book.id} — matn bo'sh`)
    continue
  }

  for (const bob of boblar) {
    const hajm = bob.bloklar.reduce((n, b) => n + b.x.length, 0)
    if (hajm > engKattaBob.hajm) engKattaBob = { id: book.id, bob: bob.sarlavha, hajm }
  }
  jamiBob += boblar.length

  const out = { id: book.id, ...(data.manbaSahifalar ? { manbaSahifalar: data.manbaSahifalar } : {}), boblar }
  fs.writeFileSync(path.join(outDir, `${book.id}.json`), JSON.stringify(out), "utf8")
}

console.log(`Ko'chirildi: ${natija.js + natija.txt} ta kitob (.js dan: ${natija.js}, .txt dan: ${natija.txt}), jami ${jamiBob} bob`)
console.log(`Eng katta bob: ${engKattaBob.id} / "${engKattaBob.bob}" — ${Math.round(engKattaBob.hajm / 1024)} KB`)
if (topilmadi.length) {
  console.log(`Matni topilmagan "matn" holatidagi kitoblar (${topilmadi.length}):`)
  for (const t of topilmadi) console.log(`  - ${t}`)
} else {
  console.log(`Matni topilmagan "matn" holatidagi kitob yo'q.`)
}
