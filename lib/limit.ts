// Cheklovlar bazada (rate_limits jadvali) — internetda bir nechta server nusxasi bo'lsa ham umumiy hisob.

import { bajar, qator } from "@/lib/db"

type Yozuv = { count: number; since: number; last: number }

/** Cheklov yozuvini o'qiydi (oyna muddati o'tgan bo'lsa — null) */
export async function oqi(key: string, oynaMs: number): Promise<Yozuv | null> {
  const r = await qator<Yozuv>("SELECT count, since, last FROM rate_limits WHERE key = ?", [key])
  if (!r || Date.now() - r.since > oynaMs) return null
  return r
}

/** Urinishni sanaydi: oyna o'tib ketgan bo'lsa — yangidan 1 dan boshlaydi */
export async function sana(key: string, oynaMs: number) {
  const now = Date.now()
  await bajar(
    `INSERT INTO rate_limits (key, count, since, last) VALUES (?, 1, ?, ?)
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN ? - rate_limits.since > ? THEN 1 ELSE rate_limits.count + 1 END,
       since = CASE WHEN ? - rate_limits.since > ? THEN excluded.since ELSE rate_limits.since END,
       last  = excluded.last`,
    [key, now, now, now, oynaMs, now, oynaMs]
  )
}

/** Cheklov hisobini tozalaydi */
export async function tozala(key: string) {
  await bajar("DELETE FROM rate_limits WHERE key = ?", [key])
}

/** Eski yozuvlarni vaqti-vaqti bilan tozalash (1 kundan eski) */
export async function eskilariniTozala() {
  await bajar("DELETE FROM rate_limits WHERE last < ?", [Date.now() - 24 * 3600_000])
}
