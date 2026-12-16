// Kitoblar ma'lumotiga kirish — saytning YAGONA manbai (faqat serverda).
// Kitoblar SQLite bazasidan (kitoblar jadvali) o'qiladi va "use cache" bilan keshlanadi.
// Admin kitob qo'shsa/tahrirlasa/o'chirsa, KITOBLAR_TAG tozalanadi va sayt darhol yangilanadi
// (lib/admin-kitob.ts → revalidateTag).

import { cacheLife, cacheTag } from "next/cache"

import { readAllBooks } from "@/lib/kitob-db"
import type { Book } from "@/lib/kitob-turlari"
import { compareUz } from "@/lib/kitob-utils"

export * from "@/lib/kitob-utils"

export const KITOBLAR_TAG = "kitoblar"

/** Barcha kitoblar (qo'shilish tartibida) */
export async function getAllBooks(): Promise<Book[]> {
  "use cache"
  cacheLife("max")
  cacheTag(KITOBLAR_TAG)
  return readAllBooks()
}

/**
 * generateStaticParams uchun: build paytida bazadagi kitoblar oldindan tayyorlanadi,
 * keyin qo'shilganlari birinchi so'rovda yaratiladi. Cache Components kamida bitta
 * param talab qiladi — baza bo'sh bo'lsa (masalan, yangi serverda migratsiyadan oldin)
 * mavjud bo'lmagan id beriladi va u build paytida 404 sifatida tayyorlanadi.
 */
export async function staticBookParams(filter?: (b: Book) => boolean): Promise<{ id: string }[]> {
  const ids = (await getAllBooks()).filter((b) => !filter || filter(b)).map((b) => ({ id: b.id }))
  return ids.length > 0 ? ids : [{ id: "kitob-topilmadi" }]
}

/** Bitta kitob id bo'yicha (keshdan) */
export async function getBook(id: string): Promise<Book | undefined> {
  return (await getAllBooks()).find((b) => b.id === id)
}

/** Takrorlanmas qiymatlar, o'zbek alifbosi tartibida */
function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values)).sort(compareUz)
}

/** Barcha janrlar ro'yxati */
export async function getJanrlar(): Promise<string[]> {
  return uniqueSorted((await getAllBooks()).map((b) => b.janr))
}

/** Barcha mualliflar ro'yxati */
export async function getMualliflar(): Promise<string[]> {
  return uniqueSorted((await getAllBooks()).map((b) => b.muallif))
}

/** janr -> kitoblar soni */
export async function getJanrSonlari(): Promise<Record<string, number>> {
  const out: Record<string, number> = {}
  for (const b of await getAllBooks()) out[b.janr] = (out[b.janr] ?? 0) + 1
  return out
}

/** Bosh sahifa uchun sonlar: kitoblar, mualliflar va janrlar */
export async function getStatistika() {
  const books = await getAllBooks()
  return {
    kitoblar: books.length,
    mualliflar: new Set(books.map((b) => b.muallif)).size,
    janrlar: new Set(books.map((b) => b.janr)).size,
    matnli: books.filter((b) => b.holat === "matn").length,
  }
}

/** Eng yangi qo'shilganlar (qo'shilgan sana bo'yicha; bir kunda qo'shilganlar — ro'yxatdagi tartibda) */
export async function yangiQoshilganlar(limit = 12): Promise<Book[]> {
  return (await getAllBooks())
    .map((b, i) => ({ b, i }))
    .sort((x, y) => y.b.qoshilgan.localeCompare(x.b.qoshilgan) || x.i - y.i)
    .slice(0, limit)
    .map((x) => x.b)
}

/** Tahririyat tavsiyasi — to'liq matni bor mumtoz va mashhur asarlar */
const TAVSIYA_IDLAR = [
  "otkan-kunlar",
  "kecha-va-kunduz",
  "mehrobdan-chayon",
  "navoiy-gazallar",
  "bobur-gazallar",
  "padarkush",
  "cholpon-sherlar",
  "tohir-va-zuhra",
  "gulshan-ul-asror",
  "mashrab-sherlar",
  "baxtsiz-kuyov",
  "doxtur-muhammadyor",
]

/** Tavsiya etiladigan kitoblar: avval matni borlari, tartib raqami bo'yicha */
export async function tavsiyaEtamiz(limit = 12): Promise<Book[]> {
  const books = await getAllBooks()
  const byId = new Map(books.map((b) => [b.id, b]))
  const tanlangan = TAVSIYA_IDLAR.map((id) => byId.get(id)).filter((b): b is Book => Boolean(b))
  if (tanlangan.length >= limit) return tanlangan.slice(0, limit)
  // Ro'yxat kam bo'lsa (masalan, admin biror kitobni o'chirgan bo'lsa), matni bor boshqa kitoblar bilan to'ldiramiz
  const qolgan = books.filter((b) => b.holat === "matn" && !tanlangan.includes(b))
  return [...tanlangan, ...qolgan].slice(0, limit)
}

/** Shu muallifning boshqa kitoblari */
export async function shuMuallifning(book: Book, limit = 8): Promise<Book[]> {
  return (await getAllBooks()).filter((b) => b.muallif === book.muallif && b.id !== book.id).slice(0, limit)
}

/** O'xshash kitoblar: bir xil janr va yaqin davrdagilar */
export async function oxshashKitoblar(book: Book, limit = 8): Promise<Book[]> {
  return (await getAllBooks())
    .filter((b) => b.janr === book.janr && b.id !== book.id && b.muallif !== book.muallif)
    .slice(0, limit)
}
