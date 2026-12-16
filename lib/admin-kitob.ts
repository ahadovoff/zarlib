// Admin: kitobni saqlash (yangi / tahrir) va o'chirish. Faqat admin API yo'llaridan chaqiriladi
// (adminlik u yerda tekshiriladi). Har bir o'zgarishdan keyin sayt keshi darhol tozalanadi.

import { revalidateTag } from "next/cache"

import { bajar } from "@/lib/db"
import { bookExists, deleteBook, insertBook, readBook, updateBook } from "@/lib/kitob-db"
import { kitobniTekshir, type MaydonXatolari } from "@/lib/kitob-schema"
import type { Book } from "@/lib/kitob-turlari"
import { KITOBLAR_TAG } from "@/lib/kitoblar"
import { matnTag } from "@/lib/matn"
import type { KitobMatni } from "@/lib/matn-turlari"
import { muqovaniOchir, muqovaniSaqla } from "@/lib/muqova-fayl"
import { bormi, ochir, yoz } from "@/lib/ombor"
import { ID_PATTERN } from "@/lib/slug"
import { decodeUtf8, parseTxt, TXT_MAX_BYTES } from "@/lib/txt-matn"

const MAYDONLAR = [
  "id", "nomi", "muallif", "janr", "yil", "sahifalar", "til", "qisqa", "tavsif", "holat",
  "manbaNom", "manbaHavola", "manbaLitsenziya", "manbaIzoh", "izoh", "rang1", "rang2",
] as const

/** Kitob matni fayli nomi: {id}.json */
function matnNomi(id: string) {
  if (!ID_PATTERN.test(id)) throw new Error("noto'g'ri id")
  return `${id}.json`
}

/** Kitobning matn fayli mavjudmi */
export async function matnBormi(id: string): Promise<boolean> {
  return ID_PATTERN.test(id) && bormi("kitoblar", matnNomi(id))
}

/** Toshkent vaqti bo'yicha bugungi sana (YYYY-MM-DD) */
function bugun() {
  return new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10)
}

/** Kitobning keshlangan AI javoblari ("Qisqacha mazmuni") — matn o'zgarsa yoki kitob o'chsa eskiradi */
async function aiKeshniOchir(id: string) {
  await bajar("DELETE FROM ai_kesh WHERE book_id = ?", [id])
}

/** Kitob o'zgarganda saytdagi keshni tozalaydi (yangi ma'lumot darhol ko'rinsin) */
function keshniTozala(id: string) {
  revalidateTag(KITOBLAR_TAG, { expire: 0 })
  revalidateTag(matnTag(id), { expire: 0 })
}

export type SaqlashNatijasi = { ok: true; id: string } | { ok: false; errors: MaydonXatolari; status: number }

/**
 * Formani tekshirib saqlaydi. `mavjudId` berilsa — tahrir (id o'zgarmaydi), aks holda yangi kitob.
 * Hamma tekshiruvlar fayllar yozilishidan OLDIN bajariladi: xato bo'lsa diskda hech narsa o'zgarmaydi.
 */
export async function kitobniSaqla(form: FormData, mavjudId?: string): Promise<SaqlashNatijasi> {
  const raw: Record<string, unknown> = {}
  for (const k of MAYDONLAR) {
    const v = form.get(k)
    if (typeof v === "string") raw[k] = v
  }
  const eski = mavjudId ? await readBook(mavjudId) : undefined
  if (mavjudId) {
    if (!eski) return { ok: false, errors: { umumiy: "Kitob topilmadi (o'chirilgan bo'lishi mumkin)" }, status: 404 }
    raw.id = mavjudId // tahrirda manzil o'zgarmaydi
  }

  const res = kitobniTekshir(raw)
  const errors: MaydonXatolari = res.ok ? {} : { ...res.errors }

  if (!mavjudId && typeof raw.id === "string" && !errors.id && (await bookExists(raw.id.trim()))) {
    errors.id = "Bu manzil band — boshqa kitob shu manzilda turibdi"
  }

  // Fayllar (faqat tekshirish; yozish — keyinroq)
  const muqova = form.get("muqova")
  const muqovaFayl = muqova instanceof File && muqova.size > 0 ? muqova : null
  const muqovaOchirilsin = form.get("muqovaOchir") === "1"

  const txt = form.get("matnFayl")
  const txtFayl = txt instanceof File && txt.size > 0 ? txt : null
  let matn: KitobMatni | null = null
  if (txtFayl) {
    if (!/\.txt$/i.test(txtFayl.name)) errors.matnFayl = "Faqat .txt fayl yuklang"
    else if (txtFayl.size > TXT_MAX_BYTES) errors.matnFayl = "Matn fayli 15 MB dan oshmasin"
    else {
      const text = decodeUtf8(await txtFayl.arrayBuffer())
      if (text === null) errors.matnFayl = "Fayl UTF-8 kodlashda emas. Notepad'da \"Saqlash\" → Kodlash: UTF-8 ni tanlang"
      else {
        const nomi = res.ok ? res.data.nomi : String(raw.nomi ?? "Kitob")
        const p = parseTxt(text, nomi)
        if (p.xatboshiSoni + p.bandSoni === 0) errors.matnFayl = "Faylda matn topilmadi"
        else matn = { id: String(raw.id), boblar: p.boblar }
      }
    }
  }
  if (raw.holat === "matn" && !matn && !errors.matnFayl) {
    const bor = mavjudId ? await matnBormi(mavjudId) : false
    if (!bor) errors.matnFayl = "\"To'liq matn\" uchun .txt fayl yuklang"
  }

  if (!res.ok || Object.keys(errors).length > 0) return { ok: false, errors, status: 400 }
  const d = res.data

  // Muqova — endi saqlaymiz (tekshiruvdan o'tmasa, boshqa hech narsa yozilmagan bo'ladi)
  let muqovaUrl = muqovaOchirilsin ? undefined : eski?.muqova
  if (muqovaFayl) {
    const m = await muqovaniSaqla(d.id, muqovaFayl)
    if (!m.ok) return { ok: false, errors: { muqova: m.xato }, status: 400 }
    muqovaUrl = m.url
  }

  const book: Book = {
    id: d.id,
    nomi: d.nomi,
    muallif: d.muallif,
    janr: d.janr,
    yil: /^\d{1,4}$/.test(d.yil) ? Number(d.yil) : d.yil,
    til: d.til,
    qisqa: d.qisqa,
    tavsif: d.tavsif,
    holat: d.holat,
    rang: [d.rang1, d.rang2],
    qoshilgan: eski?.qoshilgan ?? bugun(),
  }
  if (d.sahifalar) book.sahifalar = d.sahifalar
  if (muqovaUrl) book.muqova = muqovaUrl
  if (eski?.muallifQisqa) book.muallifQisqa = eski.muallifQisqa
  if (eski?.matn) book.matn = eski.matn
  if (d.manbaNom || d.manbaHavola || d.manbaLitsenziya) {
    book.manba = { nom: d.manbaNom, havola: d.manbaHavola, litsenziya: d.manbaLitsenziya }
    if (d.manbaIzoh) book.manba.izoh = d.manbaIzoh
  }
  if (d.izoh) book.izoh = d.izoh

  // Matn fayli (internetda — Blob, mahalliyda — content/kitoblar)
  if (matn) {
    await yoz("kitoblar", matnNomi(d.id), JSON.stringify(matn), "application/json; charset=utf-8")
    await aiKeshniOchir(d.id)
  }

  const ok = mavjudId ? await updateBook(book) : await insertBook(book)
  if (!ok) {
    if (muqovaFayl) await muqovaniOchir(muqovaUrl)
    return mavjudId
      ? { ok: false, errors: { umumiy: "Kitob topilmadi (o'chirilgan bo'lishi mumkin)" }, status: 404 }
      : { ok: false, errors: { id: "Bu manzil band — boshqa kitob shu manzilda turibdi" }, status: 400 }
  }
  // Eski yuklangan muqova almashtirilgan yoki olib tashlangan bo'lsa — faylini o'chiramiz
  if (eski?.muqova && eski.muqova !== muqovaUrl) await muqovaniOchir(eski.muqova)

  keshniTozala(d.id)
  return { ok: true, id: d.id }
}

/** Kitobni, uning matnini, yuklangan muqovasini va foydalanuvchilar kutubxonasidagi yozuvlarini o'chiradi */
export async function kitobniOchir(id: string): Promise<boolean> {
  if (!ID_PATTERN.test(id)) return false
  const book = await readBook(id)
  if (!book) return false
  await deleteBook(id) // ai_kesh ham shu yerda o'chadi
  await ochir("kitoblar", matnNomi(id))
  await muqovaniOchir(book.muqova)
  keshniTozala(id)
  return true
}
