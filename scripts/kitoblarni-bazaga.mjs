// Bir martalik migratsiya: data/books.ts dagi kitoblarni SQLite bazasiga (kitoblar jadvali) yozadi.
// Takror ishga tushirilsa dublikat qilmaydi: bazada bor id lar o'tkazib yuboriladi (INSERT OR IGNORE),
// admin paneli orqali kiritilgan o'zgarishlar ustidan yozilmaydi.
//
// Ishga tushirish (web papkasida):  node scripts/kitoblarni-bazaga.mjs

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
process.chdir(webDir) // lib/db.ts bazani process.cwd()/data ichida ochadi

// Jadval sxemasi bitta joyda — lib/db.ts (Node TypeScript turlarini o'zi olib tashlaydi)
const { getDb } = await import(pathToFileURL(path.join(webDir, "lib", "db.ts")).href)

const src = fs.readFileSync(path.join(webDir, "data", "books.ts"), "utf8")
const marker = "export const BOOKS: Book[] = "
const at = src.indexOf(marker)
if (at < 0) throw new Error("data/books.ts da BOOKS massivi topilmadi")
const books = JSON.parse(src.slice(at + marker.length).trim().replace(/;?\s*$/, ""))

const db = getDb()
const insert = db.prepare(
  `INSERT OR IGNORE INTO kitoblar
    (id, nomi, muallif, janr, yil, sahifalar, til, qisqa, tavsif, rang, muqova, muallif_qisqa, holat, matn, manba, izoh, qoshilgan, tartib, yangilangan)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
)

let qoshildi = 0
db.exec("BEGIN")
try {
  books.forEach((b, i) => {
    const r = insert.run(
      b.id,
      b.nomi,
      b.muallif,
      b.janr,
      String(b.yil),
      b.sahifalar ?? null,
      b.til,
      b.qisqa,
      b.tavsif,
      b.rang ? JSON.stringify(b.rang) : null,
      b.muqova ?? null,
      b.muallifQisqa ?? null,
      b.holat,
      b.matn ?? null,
      b.manba ? JSON.stringify(b.manba) : null,
      b.izoh ?? null,
      b.qoshilgan,
      i + 1,
      Date.now()
    )
    qoshildi += Number(r.changes)
  })
  db.exec("COMMIT")
} catch (e) {
  db.exec("ROLLBACK")
  throw e
}

const jami = db.prepare("SELECT COUNT(*) AS n FROM kitoblar").get().n
console.log(`books.ts da: ${books.length} ta kitob. Yangi yozildi: ${qoshildi}, allaqachon bor edi: ${books.length - qoshildi}. Bazada jami: ${jami}.`)
