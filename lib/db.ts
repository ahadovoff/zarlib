// Baza (faqat serverda): libSQL — mahalliyda SQLite fayli, internetda Turso.
//   TURSO_DATABASE_URL bo'lsa (libsql://...) — Turso (TURSO_AUTH_TOKEN bilan);
//   aks holda — file:data/kutubxona.db (hozirgi mahalliy fayl).
// Barcha so'rovlar asinxron. Sxema lib/schema.ts da; birinchi ulanishda "IF NOT EXISTS" bilan tekshiriladi.

import { mkdirSync } from "node:fs"
import path from "node:path"
import { createClient, type Client, type InArgs, type ResultSet, type Transaction } from "@libsql/client"

import { sxemaniTayyorla } from "@/lib/schema"

export type Args = InArgs

const store = globalThis as unknown as { zarlibDb?: Client; zarlibDbTayyor?: Promise<Client> }

export function bazaManzili(): { url: string; authToken?: string; mahalliy: boolean } {
  const url = process.env.TURSO_DATABASE_URL?.trim()
  if (url) return { url, authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined, mahalliy: url.startsWith("file:") }
  return { url: "file:data/kutubxona.db", mahalliy: true }
}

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

async function ijro(e: Ijrochi, sql: string, args?: Args) {
  return e.execute(args === undefined ? sql : { sql, args })
}

export async function qatorlar<T>(sql: string, args?: Args, e?: Ijrochi): Promise<T[]> {
  return obyektlar<T>(await ijro(e ?? (await getDb()), sql, args))
}

export async function qator<T>(sql: string, args?: Args, e?: Ijrochi): Promise<T | undefined> {
  return (await qatorlar<T>(sql, args, e))[0]
}

export async function bajar(sql: string, args?: Args, e?: Ijrochi): Promise<{ changes: number; lastId: number }> {
  const rs = await ijro(e ?? (await getDb()), sql, args)
  return { changes: rs.rowsAffected, lastId: rs.lastInsertRowid === undefined ? 0 : Number(rs.lastInsertRowid) }
}

/** Bir nechta yozuvni atomar bajaradi (hammasi yoki hech biri). Har biri uchun o'zgargan qatorlar soni. */
export async function paket(stmts: [string, Args?][]): Promise<number[]> {
  const rs = await (await getDb()).batch(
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
