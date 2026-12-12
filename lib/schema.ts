// Baza sxemasi — YAGONA manba. Ilova (lib/db.ts) birinchi ulanishda va scripts/migrate.ts shu ro'yxatni
// ishga tushiradi. Hammasi "IF NOT EXISTS" — takror ishga tushirish xavfsiz. Bu faylda "@/" importlar YO'Q
// (skriptlar ham to'g'ridan-to'g'ri ishlatadi: node scripts/migrate.ts).

import type { Client } from "@libsql/client"

export const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY,
      name          TEXT    NOT NULL,
      email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT    NOT NULL,          -- bcrypt xeshi, parolning o'zi saqlanmaydi
      created_at    INTEGER NOT NULL,
      last_login_at INTEGER
    )`,
  `-- Parol to'g'ri bo'lgach yuborilgan 6 xonali kod. Kodning o'zi emas, xeshi saqlanadi.
    CREATE TABLE IF NOT EXISTS login_codes (
      id         TEXT    PRIMARY KEY,           -- brauzerdagi "pending" cookie qiymatining xeshi
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      code_hash  TEXT    NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts   INTEGER NOT NULL DEFAULT 0,
      sent_at    INTEGER NOT NULL
    )`,
  `-- Kod tasdiqlangach ochiladigan sessiya. Cookie qiymatining xeshi saqlanadi.
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT    PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    )`,
  `-- "Mening kutubxonam": foydalanuvchi saqlagan kitoblar va ularning holati.
    -- book_id — data/books.ts dagi kitob id'si.
    CREATE TABLE IF NOT EXISTS saved_books (
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id    TEXT    NOT NULL,
      status     TEXT    NOT NULL CHECK (status IN ('oqilmoqda', 'oqildi', 'rejada')),
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, book_id)
    )`,
  `-- O'qish oynasida qolgan joy: bob (1 dan), bob ichidagi aylantirish foizi va umumiy foiz (0..100).
    CREATE TABLE IF NOT EXISTS reading_progress (
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id    TEXT    NOT NULL,
      bob        INTEGER NOT NULL CHECK (bob >= 1),
      foiz       REAL    NOT NULL CHECK (foiz >= 0 AND foiz <= 100),
      umumiy     REAL    NOT NULL CHECK (umumiy >= 0 AND umumiy <= 100),
      yangilangan INTEGER NOT NULL,
      PRIMARY KEY (user_id, book_id)
    )`,
  `-- Kitoblar katalogi (4-bosqichdan boshlab manba shu jadval; data/books.ts — faqat zaxira).
    -- yil: "1926" yoki "XV asr" kabi matn; rang va manba — JSON.
    CREATE TABLE IF NOT EXISTS kitoblar (
      id            TEXT    PRIMARY KEY CHECK (id GLOB '[a-z0-9]*' AND id NOT GLOB '*[^a-z0-9-]*'),
      nomi          TEXT    NOT NULL,
      muallif       TEXT    NOT NULL,
      janr          TEXT    NOT NULL,
      yil           TEXT    NOT NULL,
      sahifalar     INTEGER,
      til           TEXT    NOT NULL,
      qisqa         TEXT    NOT NULL,
      tavsif        TEXT    NOT NULL,
      rang          TEXT,                       -- JSON: ["#rrggbb", "#rrggbb"]
      muqova        TEXT,                       -- "/muqovalar/x.svg" yoki "/muqova/yuklangan-fayl.jpg"
      muallif_qisqa TEXT,
      holat         TEXT    NOT NULL CHECK (holat IN ('matn', 'mavjud')),
      matn          TEXT,
      manba         TEXT,                       -- JSON: {nom, havola, litsenziya, izoh?}
      izoh          TEXT,
      qoshilgan     TEXT    NOT NULL,           -- YYYY-MM-DD
      tartib        INTEGER NOT NULL DEFAULT 0, -- bir kunda qo'shilganlar orasidagi tartib
      yangilangan   INTEGER NOT NULL
    )`,
  `-- Parolni tiklash: pochtaga yuborilgan 6 xonali kod (xeshi). Ro'yxatda yo'q pochta uchun ham
    -- yozuv yaratiladi (user_id = NULL, kod hech kimga yuborilmaydi) — javoblardan pochta bor-yo'qligi bilinmasin.
    CREATE TABLE IF NOT EXISTS password_resets (
      id          TEXT    PRIMARY KEY,           -- brauzerdagi "reset" cookie qiymatining xeshi
      user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
      code_hash   TEXT    NOT NULL,
      expires_at  INTEGER NOT NULL,
      attempts    INTEGER NOT NULL DEFAULT 0,
      sent_at     INTEGER NOT NULL,
      verified_at INTEGER                        -- kod to'g'ri kiritilgan vaqt; shundan keyin yangi parol qo'yish mumkin
    )`,
  `-- AI so'rovlari: kunlik limit va xarajat hisobi uchun. Matnlar saqlanmaydi, faqat raqamlar.
    CREATE TABLE IF NOT EXISTS ai_usage (
      id            INTEGER PRIMARY KEY,
      user_id       INTEGER REFERENCES users(id) ON DELETE SET NULL,
      tur           TEXT    NOT NULL,            -- yordamchi | kitob | mazmun | tushuntir | admin-tavsif
      kun           TEXT    NOT NULL,            -- Toshkent vaqti bo'yicha YYYY-MM-DD
      created_at    INTEGER NOT NULL,
      provider      TEXT    NOT NULL,
      model         TEXT    NOT NULL,
      holat         TEXT    NOT NULL DEFAULT 'boshlandi', -- boshlandi | ok | xato (xato limitga kirmaydi)
      input_tokens  INTEGER NOT NULL DEFAULT 0,
      output_tokens INTEGER NOT NULL DEFAULT 0
    )`,
  `CREATE INDEX IF NOT EXISTS ai_usage_user_kun ON ai_usage(user_id, kun)`,
  `CREATE INDEX IF NOT EXISTS ai_usage_kun ON ai_usage(kun)`,
  `-- Bir marta yaratilib, qayta ishlatiladigan AI javoblari ("Qisqacha mazmuni").
    -- Admin kitob matnini almashtirsa, shu kitobning yozuvlari o'chiriladi.
    CREATE TABLE IF NOT EXISTS ai_kesh (
      book_id    TEXT    NOT NULL,
      tur        TEXT    NOT NULL,
      javob      TEXT    NOT NULL,
      boblar     TEXT    NOT NULL DEFAULT '[]',  -- JSON: javob tayangan bob raqamlari
      created_at INTEGER NOT NULL,
      PRIMARY KEY (book_id, tur)
    )`,
  `-- Cheklovlar (kirish urinishlari, parolni tiklash xatlari): server nusxalari ko'p bo'lsa ham umumiy hisob
CREATE TABLE IF NOT EXISTS rate_limits (
      key        TEXT    PRIMARY KEY,           -- masalan: "login:ali@x.uz", "reset:ali@x.uz"
      count      INTEGER NOT NULL,
      since      INTEGER NOT NULL,              -- oyna boshlangan payt (ms)
      last       INTEGER NOT NULL               -- oxirgi urinish (ms)
    )`,
  `-- Kitobga baho (1..5) va ixtiyoriy sharh. Har foydalanuvchi har kitobga bitta yozuv qoldiradi.
    CREATE TABLE IF NOT EXISTS sharhlar (
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id    TEXT    NOT NULL,
      baho       INTEGER NOT NULL CHECK (baho BETWEEN 1 AND 5),
      matn       TEXT,                          -- bo'sh bo'lishi mumkin (faqat baho)
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, book_id)
    )`,
  `CREATE INDEX IF NOT EXISTS sharhlar_kitob ON sharhlar(book_id, updated_at)`,
  `-- Yillik o'qish maqsadi: "bu yil nechta kitob o'qiyman"
    CREATE TABLE IF NOT EXISTS oqish_maqsad (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      yil     INTEGER NOT NULL,
      maqsad  INTEGER NOT NULL CHECK (maqsad BETWEEN 1 AND 500),
      PRIMARY KEY (user_id, yil)
    )`,
  `-- Kod bilan qo'shilgan kitoblar (lib/jahon-kitoblar.ts): bir marta qo'shiladi, admin o'chirsa qaytmaydi
    CREATE TABLE IF NOT EXISTS kitob_urug (id TEXT PRIMARY KEY)`,
  `-- Xatcho'plar va iqtiboslar: o'qish oynasida belgilangan joy (bob + xatboshi) yoki saqlangan parcha
    CREATE TABLE IF NOT EXISTS belgilar (
      id         INTEGER PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id    TEXT    NOT NULL,
      tur        TEXT    NOT NULL CHECK (tur IN ('xatchop', 'iqtibos')),
      bob        INTEGER NOT NULL CHECK (bob >= 1),
      blok       INTEGER NOT NULL DEFAULT 0,    -- bob ichidagi xatboshi tartibi (0 dan)
      matn       TEXT    NOT NULL,              -- iqtibos matni yoki xatcho'p joyidagi parcha
      created_at INTEGER NOT NULL
    )`,
  `CREATE INDEX IF NOT EXISTS belgilar_user_kitob ON belgilar(user_id, book_id, created_at)`,
]

/** Eski bazalar uchun qo'shimcha ustunlar: [jadval, ustun, ta'rif] */
export const QOSHIMCHA_USTUNLAR: [string, string, string][] = [
  ["users", "last_login_at", "INTEGER"],
  ["users", "blocked_at", "INTEGER"], // admin bloklagan payt; NULL — bloklanmagan
]

/** Sxemani yaratadi/tekshiradi (takror ishga tushsa xavfsiz) */
export async function sxemaniTayyorla(c: Client) {
  await c.batch(SCHEMA, "write")
  for (const [jadval, ustun, tarif] of QOSHIMCHA_USTUNLAR) {
    const cols = await c.execute(`PRAGMA table_info(${jadval})`)
    if (!cols.rows.some((r) => r.name === ustun)) await c.execute(`ALTER TABLE ${jadval} ADD COLUMN ${ustun} ${tarif}`)
  }
}
