// Bir martalik skript: eski saytdagi js/books.js -> web/data/books.ts
// va muqovalar/*.svg -> web/public/muqovalar/
//
// Ishga tushirish (web/ papkasidan):  node scripts/kitoblarni-kochir.mjs
// Eski fayllar faqat o'qiladi, o'zgartirilmaydi.

import fs from "node:fs"
import path from "node:path"
import vm from "node:vm"
import { fileURLToPath } from "node:url"

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const rootDir = path.resolve(webDir, "..")

const booksJs = fs.readFileSync(path.join(rootDir, "js", "books.js"), "utf8")

// books.js oddiy skript (const BOOKS = [...]) — uni alohida kontekstda bajaramiz
const context = {}
vm.createContext(context)
vm.runInContext(`${booksJs}\n;globalThis.__BOOKS = BOOKS;`, context)
const books = context.__BOOKS

if (!Array.isArray(books) || books.length === 0) {
  throw new Error("books.js dan BOOKS massivi o'qilmadi")
}

// Muqovalarni nusxalash
const srcCovers = path.join(rootDir, "muqovalar")
const dstCovers = path.join(webDir, "public", "muqovalar")
fs.mkdirSync(dstCovers, { recursive: true })
let copied = 0
for (const file of fs.readdirSync(srcCovers)) {
  if (!file.endsWith(".svg")) continue
  fs.copyFileSync(path.join(srcCovers, file), path.join(dstCovers, file))
  copied++
}

// Har bir kitob uchun muqova yo'lini aniqlash
const ids = new Set()
const out = books.map((b) => {
  if (ids.has(b.id)) throw new Error(`Takroriy id: ${b.id}`)
  ids.add(b.id)

  const book = { ...b }
  if (!book.muqova && fs.existsSync(path.join(dstCovers, `${b.id}.svg`))) {
    book.muqova = `/muqovalar/${b.id}.svg`
  }
  // Bo'sh qatorlarni olib tashlaymiz
  for (const [k, v] of Object.entries(book)) {
    if (v === "" || v === undefined || v === null) delete book[k]
  }
  if (book.manba) {
    for (const [k, v] of Object.entries(book.manba)) {
      if (v === "") delete book.manba[k]
    }
  }
  return book
})

const header = `// AVTOMATIK YARATILGAN FAYL — scripts/kitoblarni-kochir.mjs
// Manba: ../js/books.js (${new Date().toISOString().slice(0, 10)})
// Qo'lda tahrirlash mumkin, lekin skript qayta ishga tushirilsa ustidan yoziladi.

export interface Manba {
  /** Manba nomi, masalan "Vikimanba (wikisource.org)" */
  nom: string
  /** Manba havolasi */
  havola: string
  /** Litsenziya matni */
  litsenziya: string
  /** Qo'shimcha izoh */
  izoh?: string
}

export type Holat = "matn" | "mavjud"

export interface Book {
  /** Takrorlanmas, lotin harflarda, bo'sh joysiz */
  id: string
  nomi: string
  muallif: string
  /** Katalog filtrida shu nom bilan chiqadi */
  janr: string
  /** Son (1926) yoki matn ("XV asr", "1914–1936") */
  yil: number | string
  sahifalar?: number
  til: string
  /** Kartochkadagi qisqa tavsif */
  qisqa: string
  /** Kitob sahifasidagi batafsil tavsif */
  tavsif: string
  /** Avtomatik muqova gradienti ranglari */
  rang?: [string, string]
  /** Muqova rasmi yo'li, masalan "/muqovalar/otkan-kunlar.svg" */
  muqova?: string
  /** Umumiy nomli kitob fayli uchun muallifning qisqa nomi */
  muallifQisqa?: string
  /** "matn" — to'liq matn bor; "mavjud" — faqat tavsif */
  holat: Holat
  /** Kitob matni fayli (holat "matn" bo'lsa) */
  matn?: string
  /** Manba va litsenziya (holat "matn" bo'lsa) */
  manba?: Manba
  /** Nega elektron matn yo'qligi (holat "mavjud" bo'lsa) */
  izoh?: string
  /** Kutubxonaga qo'shilgan sana (YYYY-MM-DD) */
  qoshilgan: string
}

export const BOOKS: Book[] = `

fs.writeFileSync(
  path.join(webDir, "data", "books.ts"),
  header + JSON.stringify(out, null, 2) + "\n",
  "utf8"
)

console.log(`${out.length} ta kitob -> data/books.ts, ${copied} ta muqova -> public/muqovalar/`)
