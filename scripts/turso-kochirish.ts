// Mahalliy bazadagi ma'lumotlarni (data/kutubxona.db) Turso'ga ko'chiradi.
// Ko'chiriladi: kitoblar, foydalanuvchilar, saqlangan kitoblar, o'qish joyi, AI "qisqacha mazmun" keshi.
// Ko'chirilMAYDI: sessiyalar, kirish/tiklash kodlari, cheklovlar, AI so'rovlar hisobi.
// Takror ishga tushirish xavfsiz: bor yozuvlar ikki marta qo'shilmaydi (kitoblar yangilanadi).
// Ishga tushirish (web papkasida):  node scripts/turso-kochirish.ts

import { existsSync } from "node:fs"
import { createClient, type InValue } from "@libsql/client"

import { sxemaniTayyorla } from "../lib/schema.ts"
import { tursoClient } from "./turso-ulanish.ts"

// Tartib muhim: avval users va kitoblar, keyin ularga bog'liq jadvallar
const JADVALLAR: { nomi: string; kalit: string[]; yangila: boolean }[] = [
  { nomi: "users", kalit: ["id"], yangila: false },
  { nomi: "kitoblar", kalit: ["id"], yangila: true },
  { nomi: "saved_books", kalit: ["user_id", "book_id"], yangila: false },
  { nomi: "reading_progress", kalit: ["user_id", "book_id"], yangila: false },
  { nomi: "ai_kesh", kalit: ["book_id", "tur"], yangila: false },
]

if (!existsSync("data/kutubxona.db")) {
  console.error("data/kutubxona.db topilmadi — skriptni web papkasida ishga tushiring.")
  process.exit(1)
}

const manba = createClient({ url: "file:data/kutubxona.db" })
const { client: turso, manzil } = tursoClient()

try {
  await sxemaniTayyorla(turso)
  console.log(`Manba: data/kutubxona.db  →  Turso: ${manzil}\n`)

  for (const j of JADVALLAR) {
    const rs = await manba.execute(`SELECT * FROM ${j.nomi}`)
    const ustunlar = rs.columns
    const qoshimcha = j.yangila
      ? ` ON CONFLICT (${j.kalit.join(", ")}) DO UPDATE SET ${ustunlar
          .filter((c) => !j.kalit.includes(c))
          .map((c) => `${c} = excluded.${c}`)
          .join(", ")}`
      : ` ON CONFLICT DO NOTHING`
    const sql = `INSERT INTO ${j.nomi} (${ustunlar.join(", ")}) VALUES (${ustunlar.map(() => "?").join(", ")})${qoshimcha}`

    let ozgardi = 0
    for (let i = 0; i < rs.rows.length; i += 100) {
      const bolak = rs.rows.slice(i, i + 100)
      const natija = await turso.batch(
        bolak.map((r) => ({ sql, args: ustunlar.map((_, k) => r[k] as InValue) })),
        "write"
      )
      ozgardi += natija.reduce((n, x) => n + x.rowsAffected, 0)
    }
    const jami = (await turso.execute(`SELECT COUNT(*) AS n FROM ${j.nomi}`)).rows[0].n
    console.log(`${j.nomi.padEnd(17)} mahalliy: ${String(rs.rows.length).padStart(3)}  yozildi: ${String(ozgardi).padStart(3)}  Turso'da jami: ${jami}`)
  }
  console.log("\nTayyor. Parollar faqat xesh ko'rinishida ko'chirildi; sessiyalar ko'chirilmadi (internetda qaytadan kirasiz).")
} catch (err) {
  console.error("Ko'chirish xatosi:", err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  manba.close()
  turso.close()
}
