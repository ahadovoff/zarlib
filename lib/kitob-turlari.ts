// Kitob ma'lumotlari turlari. Kitoblar bazada (kitoblar jadvali) saqlanadi;
// data/books.ts faqat zaxira nusxa sifatida qoldirilgan va sayt uni ishlatmaydi.

export interface Manba {
  /** Manba nomi, masalan "Vikimanba (wikisource.org)" */
  nom: string
  /** Manba havolasi */
  havola: string
  /** Litsenziya matni */
  litsenziya: string
  /** Qo'shimcha izoh */
  izoh?: string
}

export type Holat = "matn" | "mavjud"

export interface Book {
  /** Takrorlanmas, lotin harflarda, bo'sh joysiz */
  id: string
  nomi: string
  muallif: string
  /** Katalog filtrida shu nom bilan chiqadi */
  janr: string
  /** Son (1926) yoki matn ("XV asr", "1914–1936") */
  yil: number | string
  sahifalar?: number
  til: string
  /** Kartochkadagi qisqa tavsif */
  qisqa: string
  /** Kitob sahifasidagi batafsil tavsif */
  tavsif: string
  /** Avtomatik muqova gradienti ranglari */
  rang?: [string, string]
  /** Muqova rasmi yo'li, masalan "/muqovalar/otkan-kunlar.svg" */
  muqova?: string
  /** Umumiy nomli kitob fayli uchun muallifning qisqa nomi */
  muallifQisqa?: string
  /** "matn" — to'liq matn bor; "mavjud" — faqat tavsif */
  holat: Holat
  /** Kitob matni fayli (holat "matn" bo'lsa) */
  matn?: string
  /** Manba va litsenziya (holat "matn" bo'lsa) */
  manba?: Manba
  /** Nega elektron matn yo'qligi (holat "mavjud" bo'lsa) */
  izoh?: string
  /** Kutubxonaga qo'shilgan sana (YYYY-MM-DD) */
  qoshilgan: string
  /** Matn qaysi tilda: o'zbekcha matnlargina kirillga o'giriladi; ovozli o'qish shu tilda */
  matnTili?: MatnTili
}

export type MatnTili = "uz" | "ru" | "en"

/** Bazadagi "til" maydonidan matn tilini aniqlaydi */
export function matnTiliniAniqla(til: string): MatnTili {
  if (/^Ingliz/i.test(til)) return "en"
  if (/^Rus/i.test(til)) return "ru"
  return "uz"
}
