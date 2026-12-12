// Xatcho'p va iqtiboslar: brauzer va server uchun umumiy turlar.

export type BelgiTur = "xatchop" | "iqtibos"

export type Belgi = {
  id: number
  bookId: string
  tur: BelgiTur
  /** Bob raqami (1 dan) */
  bob: number
  /** Bob ichidagi xatboshi tartibi (0 dan) */
  blok: number
  matn: string
  t: number
}

/** Iqtibos matni chegarasi (belgi) */
export const BELGI_MATN_MAX = 1000

/** Belgilangan joyga olib boradigan havola */
export const belgiHavolasi = (b: Pick<Belgi, "bookId" | "bob" | "blok">) => `/oqish/${b.bookId}?bob=${b.bob}&blok=${b.blok}`
