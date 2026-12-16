// Baza (faqat serverda): libSQL — mahalliyda SQLite fayli, internetda Turso.
//   TURSO_DATABASE_URL bo'lsa (libsql://...) — Turso (TURSO_AUTH_TOKEN bilan);
//   aks holda — file:data/kutubxona.db (hozirgi mahalliy fayl).
// Barcha so'rovlar asinxron. Sxema lib/schema.ts da; birinchi ulanishda "IF NOT EXISTS" bilan tekshiriladi.

import { mkdirSync } from "node:fs"
import path from "node:path"
import { createClient, type Client, type InArgs, type ResultSet, type Transaction } from "@libsql/client"

import { JAHON_KITOBLARI } from "@/lib/jahon-kitoblar"
import { sxemaniTayyorla } from "@/lib/schema"

export type Args = InArgs

const store = globalThis as unknown as { zarlibDb?: Client; zarlibDbTayyor?: Promise<Client> }

/** Baza manzili: Turso (internetda) yoki mahalliy fayl (kompyuterda sinash uchun) */
export function bazaManzili(): { url: string; authToken?: string; mahalliy: boolean } {
  const url = process.env.TURSO_DATABASE_URL?.trim()
  if (url) return { url, authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined, mahalliy: url.startsWith("file:") }
  return { url: "file:data/kutubxona.db", mahalliy: true }
}

/** lib/jahon-kitoblar.ts dagi kitoblarni bazaga bir marta qo'shadi (kitob_urug jadvali eslab qoladi) */
async function jahonKitoblariniQosh(c: Client) {
  const ids = JAHON_KITOBLARI.map((k) => k.id)
  const bor = await c.execute({ sql: `SELECT COUNT(*) AS n FROM kitob_urug WHERE id IN (${ids.map(() => "?").join(",")})`, args: ids })
  if (Number(bor.rows[0]?.n ?? 0) >= ids.length) return
  const sana = "2026-12-13"
  const stmts = JAHON_KITOBLARI.flatMap((k) => [
    {
      sql: `INSERT OR IGNORE INTO kitoblar
              (id, nomi, muallif, janr, yil, til, qisqa, tavsif, muqova, holat, matn, manba, qoshilgan, tartib, yangilangan)
            SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, 'matn', ?, ?, ?, (SELECT COALESCE(MAX(tartib), 0) + 1 FROM kitoblar), ?
             WHERE NOT EXISTS (SELECT 1 FROM kitob_urug WHERE id = ?)`,
      args: [
        k.id,
        k.nomi,
        k.muallif,
        k.janr,
        k.yil,
        k.til,
        k.qisqa,
        k.tavsif,
        `/muqovalar/${k.id}.svg`,
        `kitoblar/${k.id}.json`,
        JSON.stringify(k.manba),
        sana,
        Date.now(),
        k.id,
      ],
    },
    { sql: "INSERT OR IGNORE INTO kitob_urug (id) VALUES (?)", args: [k.id] },
  ])
  await c.batch(stmts, "write")
}

/** Bazaga ulanadi va birinchi marta jadvallarni yaratadi, jahon kitoblarini qo'shadi */
async function ochish(): Promise<Client> {
  const { url, authToken, mahalliy } = bazaManzili()
  if (mahalliy) mkdirSync(path.join(process.cwd(), "data"), { recursive: true })
  const c = createClient({ url, authToken })
  if (mahalliy) {
    await c.execute("PRAGMA journal_mode = WAL")
    await c.execute("PRAGMA busy_timeout = 5000")
  }
  await c.execute("PRAGMA foreign_keys = ON")
  await sxemaniTayyorla(c)
  await jahonKitoblariniQosh(c)
  store.zarlibDb = c
  return c
}

/** Ulanish (dev-serverning qayta yuklanishlarida va bitta server nusxasida qayta ishlatiladi) */
export function getDb(): Promise<Client> {
  if (store.zarlibDb) return Promise.resolve(store.zarlibDb)
  store.zarlibDbTayyor ??= ochish().catch((err) => {
    store.zarlibDbTayyor = undefined // keyingi so'rov qayta urinsin
    throw err
  })
  return store.zarlibDbTayyor
}

/* ---------- Qulay yordamchilar ---------- */

type Ijrochi = Pick<Client, "execute"> | Transaction

/** libSQL qatorini oddiy obyektga aylantiradi (ustun nomi -> qiymat) */
function obyektlar<T>(rs: ResultSet): T[] {
  return rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, r[i]])) as T)
}

/** SQL so'rovni bajaradi (oddiy ulanishda yoki tranzaksiya ichida) */
async function ijro(e: Ijrochi, sql: string, args?: Args) {
  return e.execute(args === undefined ? sql : { sql, args })
}

/** SELECT: barcha qatorlar ro'yxati */
export async function qatorlar<T>(sql: string, args?: Args, e?: Ijrochi): Promise<T[]> {
  return obyektlar<T>(await ijro(e ?? (await getDb()), sql, args))
}

/** SELECT: bitta qator (yo'q bo'lsa undefined) */
export async function qator<T>(sql: string, args?: Args, e?: Ijrochi): Promise<T | undefined> {
  return (await qatorlar<T>(sql, args, e))[0]
}

/** INSERT / UPDATE / DELETE: o'zgargan qatorlar soni va yangi yozuv id si */
export async function bajar(sql: string, args?: Args, e?: Ijrochi): Promise<{ changes: number; lastId: number }> {
  const rs = await ijro(e ?? (await getDb()), sql, args)
  return { changes: rs.rowsAffected, lastId: rs.lastInsertRowid === undefined ? 0 : Number(rs.lastInsertRowid) }
}

/** Bir nechta yozuvni atomar bajaradi (hammasi yoki hech biri). Har biri uchun o'zgargan qatorlar soni. */
export async function paket(stmts: [string, Args?][]): Promise<number[]> {
  const rs = await (
    await getDb()
  ).batch(
    stmts.map(([sql, args]) => (args === undefined ? sql : { sql, args })),
    "write"
  )
  return rs.map((r) => r.rowsAffected)
}

/** Yozish tranzaksiyasi: fn ichida tx bilan qatorlar/qator/bajar chaqiring. Xato bo'lsa — bekor qilinadi. */
export async function tranzaksiya<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
  const tx = await (await getDb()).transaction("write")
  try {
    const natija = await fn(tx)
    await tx.commit()
    return natija
  } catch (err) {
    await tx.rollback().catch(() => {})
    throw err
  } finally {
    tx.close()
  }
}
