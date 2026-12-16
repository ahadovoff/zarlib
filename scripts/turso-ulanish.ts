// Skriptlar uchun Turso ulanishi. Manzil va token .env.turso faylidan (yoki muhitdan) olinadi.
// .env.turso ni foydalanuvchi o'zi Notepad'da yaratadi; u gitga tushmaydi (.gitignore: .env*).
// Token HECH QACHON ekranga chiqarilmaydi.

import { existsSync } from "node:fs"
import path from "node:path"
import { createClient, type Client } from "@libsql/client"

/** Turso bazasiga ulanish (skriptlar uchun, sozlama faylidan) */
export function tursoClient(): { client: Client; manzil: string } {
  const fayl = path.join(process.cwd(), ".env.turso")
  if (existsSync(fayl)) process.loadEnvFile(fayl)
  const url = process.env.TURSO_DATABASE_URL?.trim()
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim()
  const fayl_ = url?.startsWith("file:") // sinov uchun: mahalliy fayl (token kerak emas)
  if (!url || (!authToken && !fayl_)) {
    console.error(
      "TURSO_DATABASE_URL va TURSO_AUTH_TOKEN topilmadi.\n" +
        "web papkasida .env.turso faylini yarating va ikkala qatorni yozing:\n" +
        "  TURSO_DATABASE_URL=libsql://...\n  TURSO_AUTH_TOKEN=..."
    )
    process.exit(1)
  }
  if (!fayl_ && !/^(libsql|https|wss?):\/\//.test(url)) {
    console.error("TURSO_DATABASE_URL libsql:// bilan boshlanishi kerak.")
    process.exit(1)
  }
  // Ekranga faqat bazaning nomi chiqadi (token emas)
  return { client: createClient({ url, authToken }), manzil: fayl_ ? url : url.replace(/^\w+:\/\//, "").split(/[/?]/)[0] }
}
