// Kitoblar jadvali bilan to'g'ridan-to'g'ri ishlash (faqat serverda, keshsiz).
// Sayt sahifalari lib/kitoblar.ts dagi keshlangan funksiyalardan foydalanadi;
// bu fayl — o'sha kesh manbai, admin yozuvlari va migratsiya skripti uchun.

import { bajar, paket, qator, qatorlar } from "@/lib/db"
import { matnTiliniAniqla, type Book, type Manba } from "@/lib/kitob-turlari"

type Row = {
  id: string
  nomi: string
  muallif: string
  janr: string
  yil: string
  sahifalar: number | null
  til: string
  qisqa: string
  tavsif: string
  rang: string | null
  muqova: string | null
  muallif_qisqa: string | null
  holat: "matn" | "mavjud"
  matn: string | null
  manba: string | null
  izoh: string | null
  qoshilgan: string
}

/** Bazadagi JSON matnni obyektga aylantiradi (buzilgan bo'lsa — undefined) */
function parseJson<T>(s: string | null): T | undefined {
  if (!s) return undefined
  try {
    return JSON.parse(s) as T
  } catch {
    return undefined
  }
}

/** Bazadagi kitob qatorini Book obyektiga aylantiradi */
function rowToBook(r: Row): Book {
  const b: Book = {
    id: r.id,
    nomi: r.nomi,
    muallif: r.muallif,
    janr: r.janr,
    yil: /^\d{1,4}$/.test(r.yil) ? Number(r.yil) : r.yil,
    til: r.til,
    qisqa: r.qisqa,
    tavsif: r.tavsif,
    holat: r.holat,
    qoshilgan: r.qoshilgan,
  }
  // Ixtiyoriy maydonlar faqat qiymati bo'lsa qo'shiladi (eski books.ts bilan bir xil ko'rinish)
  if (r.sahifalar != null) b.sahifalar = r.sahifalar
  const rang = parseJson<[string, string]>(r.rang)
  if (rang) b.rang = rang
  if (r.muqova) b.muqova = r.muqova
  if (r.muallif_qisqa) b.muallifQisqa = r.muallif_qisqa
  if (r.matn) b.matn = r.matn
  const manba = parseJson<Manba>(r.manba)
  if (manba) b.manba = manba
  if (r.izoh) b.izoh = r.izoh
  const mt = matnTiliniAniqla(r.til)
  if (mt !== "uz") b.matnTili = mt
  return b
}

/** Book obyektini bazaga yozish uchun qiymatlar ro'yxatiga aylantiradi */
function bookToParams(b: Book) {
  return {
    id: b.id,
    nomi: b.nomi,
    muallif: b.muallif,
    janr: b.janr,
    yil: String(b.yil),
    sahifalar: b.sahifalar ?? null,
    til: b.til,
    qisqa: b.qisqa,
    tavsif: b.tavsif,
    rang: b.rang ? JSON.stringify(b.rang) : null,
    muqova: b.muqova ?? null,
    muallif_qisqa: b.muallifQisqa ?? null,
    holat: b.holat,
    matn: b.matn ?? null,
    manba: b.manba ? JSON.stringify(b.manba) : null,
    izoh: b.izoh ?? null,
    qoshilgan: b.qoshilgan,
  }
}

/** Barcha kitoblar: qo'shilish tartibida (eski books.ts dagi tartib saqlanadi) */
export async function readAllBooks(): Promise<Book[]> {
  return (await qatorlar<Row>("SELECT * FROM kitoblar ORDER BY tartib, rowid")).map(rowToBook)
}

/** Bitta kitobni bazadan o'qiydi */
export async function readBook(id: string): Promise<Book | undefined> {
  const r = await qator<Row>("SELECT * FROM kitoblar WHERE id = ?", [id])
  return r ? rowToBook(r) : undefined
}

/** Shu id li kitob bazada bormi */
export async function bookExists(id: string): Promise<boolean> {
  return Boolean(await qator("SELECT 1 AS bor FROM kitoblar WHERE id = ?", [id]))
}

/** Yangi kitob. tartib — ro'yxat oxiriga. Mavjud id bo'lsa — false (hech narsa o'zgarmaydi). */
export async function insertBook(b: Book, tartib?: number): Promise<boolean> {
  const t = tartib ?? ((await qator<{ m: number | null }>("SELECT MAX(tartib) AS m FROM kitoblar"))?.m ?? 0) + 1
  const res = await bajar(
    `INSERT OR IGNORE INTO kitoblar
      (id, nomi, muallif, janr, yil, sahifalar, til, qisqa, tavsif, rang, muqova, muallif_qisqa, holat, matn, manba, izoh, qoshilgan, tartib, yangilangan)
     VALUES (:id, :nomi, :muallif, :janr, :yil, :sahifalar, :til, :qisqa, :tavsif, :rang, :muqova, :muallif_qisqa, :holat, :matn, :manba, :izoh, :qoshilgan, :tartib, :yangilangan)`,
    { ...bookToParams(b), tartib: t, yangilangan: Date.now() }
  )
  return res.changes > 0
}

/** Mavjud kitobni yangilash (id o'zgarmaydi). Topilmasa — false. */
export async function updateBook(b: Book): Promise<boolean> {
  // qoshilgan sanasi tahrirda o'zgarmaydi — so'rovda yo'q parametr bo'lmasligi uchun olib tashlaymiz
  const { qoshilgan: _q, ...p } = bookToParams(b)
  void _q
  const res = await bajar(
    `UPDATE kitoblar SET nomi = :nomi, muallif = :muallif, janr = :janr, yil = :yil, sahifalar = :sahifalar, til = :til,
       qisqa = :qisqa, tavsif = :tavsif, rang = :rang, muqova = :muqova, muallif_qisqa = :muallif_qisqa, holat = :holat,
       matn = :matn, manba = :manba, izoh = :izoh, yangilangan = :yangilangan
     WHERE id = :id`,
    { ...p, yangilangan: Date.now() }
  )
  return res.changes > 0
}

/** Kitobni va unga bog'liq yozuvlarni (kutubxona, qolgan joy, AI keshi) bitta atomar paketda o'chiradi */
export async function deleteBook(id: string): Promise<boolean> {
  const [, , , kitob] = await paket([
    ["DELETE FROM saved_books WHERE book_id = ?", [id]],
    ["DELETE FROM reading_progress WHERE book_id = ?", [id]],
    ["DELETE FROM ai_kesh WHERE book_id = ?", [id]],
    ["DELETE FROM kitoblar WHERE id = ?", [id]],
  ])
  return kitob > 0
}
