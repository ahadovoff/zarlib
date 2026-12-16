// Sahifalar uchun kitoblar — joriy tilda (lib/kitoblar.ts ning tilga moslangan o'rami).
// Kirillda kitob nomi, muallif, janr va tavsiflar avtomatik o'giriladi; rus tilida faqat janr va
// kitob tili tarjima qilinadi (asarlarning o'zi o'zbekcha). API'lar lib/kitoblar.ts dan foydalanadi.

import { cacheLife, cacheTag } from "next/cache"
import { til as tilParam } from "next/root-params"

import * as K from "@/lib/kitoblar"
import type { Book } from "@/lib/kitob-turlari"
import { compareUz } from "@/lib/kitob-utils"
import { matnTil, tarjima, tilmi, type Til } from "@/lib/til"
import { kiril } from "@/lib/til/kiril"

export * from "@/lib/kitob-utils"
export { KITOBLAR_TAG } from "@/lib/kitoblar"
export type { Book }

/** Bitta kitobni tilga moslaydi */
export function kitobTil(b: Book, til: Til): Book {
  if (til === "uz") return b
  if (til === "ru") {
    return { ...b, janr: tarjima("ru", b.janr), til: tarjima("ru", b.til), yil: typeof b.yil === "string" ? tarjima("ru", b.yil) : b.yil }
  }
  return {
    ...b,
    nomi: kiril(b.nomi),
    muallif: kiril(b.muallif),
    janr: kiril(b.janr),
    til: kiril(b.til),
    yil: typeof b.yil === "string" ? kiril(b.yil) : b.yil,
    qisqa: kiril(b.qisqa),
    tavsif: kiril(b.tavsif),
    izoh: b.izoh && kiril(b.izoh),
    manba: b.manba && { ...b.manba, izoh: b.manba.izoh && kiril(b.manba.izoh) },
  }
}

/** Foydalanuvchi tanlagan til (cookie dan) */
async function joriyTil(): Promise<Til> {
  const t = await tilParam()
  return tilmi(t) ? t : "uz"
}

/** Kitoblarni tanlangan tilga moslaydi (kirillda — o'giriladi, ruschada — tarjima) */
async function tildagiKitoblar(til: Til): Promise<Book[]> {
  "use cache"
  cacheLife("max")
  cacheTag(K.KITOBLAR_TAG)
  const xom = await K.getAllBooks()
  return til === "uz" ? xom : xom.map((b) => kitobTil(b, til))
}

/** Barcha kitoblar — joriy tilda */
export async function getAllBooks(): Promise<Book[]> {
  return tildagiKitoblar(await joriyTil())
}

/** Bitta kitob — tanlangan tilda */
export async function getBook(id: string): Promise<Book | undefined> {
  return (await getAllBooks()).find((b) => b.id === id)
}

export const staticBookParams = K.staticBookParams

const tartibla = (v: string[]) => Array.from(new Set(v)).sort(compareUz)

/** Janrlar ro'yxati — tanlangan tilda */
export async function getJanrlar(): Promise<string[]> {
  return tartibla((await getAllBooks()).map((b) => b.janr))
}

/** Mualliflar ro'yxati — tanlangan tilda */
export async function getMualliflar(): Promise<string[]> {
  return tartibla((await getAllBooks()).map((b) => b.muallif))
}

/** Har bir janrdagi kitoblar soni — tanlangan tilda */
export async function getJanrSonlari(): Promise<Record<string, number>> {
  const out: Record<string, number> = {}
  for (const b of await getAllBooks()) out[b.janr] = (out[b.janr] ?? 0) + 1
  return out
}

export const getStatistika = K.getStatistika

const ogir = async (kitoblar: Promise<Book[]>) => {
  const til = await joriyTil()
  return (await kitoblar).map((b) => kitobTil(b, til))
}

/** Yaqinda qo'shilgan kitoblar — tanlangan tilda */
export const yangiQoshilganlar = (limit?: number) => ogir(K.yangiQoshilganlar(limit))
/** Tavsiya etiladigan kitoblar — tanlangan tilda */
export const tavsiyaEtamiz = (limit?: number) => ogir(K.tavsiyaEtamiz(limit))

/** book — joriy tildagi kitob; qidiruv asl ma'lumot bo'yicha */
export async function shuMuallifning(book: Book, limit?: number): Promise<Book[]> {
  const asl = await K.getBook(book.id)
  return asl ? ogir(K.shuMuallifning(asl, limit)) : []
}

/** O'xshash kitoblar (janr va davr bo'yicha) — tanlangan tilda */
export async function oxshashKitoblar(book: Book, limit?: number): Promise<Book[]> {
  const asl = await K.getBook(book.id)
  return asl ? ogir(K.oxshashKitoblar(asl, limit)) : []
}

export { matnTil }
