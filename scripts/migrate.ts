// Turso bazasida jadvallarni yaratadi (takror ishga tushirish xavfsiz — hammasi "IF NOT EXISTS").
// Ishga tushirish (web papkasida):  node scripts/migrate.ts
// Mahalliy fayl uchun:              node scripts/migrate.ts --mahalliy

import { createClient } from "@libsql/client"

import { sxemaniTayyorla } from "../lib/schema.ts"
import { tursoClient } from "./turso-ulanish.ts"

const mahalliy = process.argv.includes("--mahalliy")
const { client, manzil } = mahalliy
  ? { client: createClient({ url: "file:data/kutubxona.db" }), manzil: "data/kutubxona.db" }
  : tursoClient()

try {
  await sxemaniTayyorla(client)
  const r = await client.execute("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
  console.log(`Tayyor: ${manzil}`)
  console.log(`Jadvallar (${r.rows.length}): ${r.rows.map((x) => x.name).join(", ")}`)
} catch (err) {
  console.error("Migratsiya xatosi:", err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  client.close()
}
