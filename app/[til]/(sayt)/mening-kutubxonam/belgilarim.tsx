import Link from "next/link"
import { Bookmark, Quote } from "lucide-react"

import { BookCover } from "@/components/book-cover"
import { barchaBelgilar } from "@/lib/belgilar"
import { belgiHavolasi, type Belgi } from "@/lib/belgilar-shared"
import { getAllBooks } from "@/lib/kitoblar-til"
import { kitobMatniTil } from "@/lib/til"
import { tilOl, tOl } from "@/lib/til/server"

import { BelgiOchirTugma } from "./belgi-ochir-tugma"

/** "Mening kutubxonam": xatcho'plar va iqtiboslar, kitoblar bo'yicha guruhlangan (eng yangisi tepada) */
export async function MeningBelgilarim({ userId }: { userId: number }) {
  const belgilar = await barchaBelgilar(userId)
  if (belgilar.length === 0) return null
  const [t, til, books] = await Promise.all([tOl(), tilOl(), getAllBooks()])
  const byId = new Map(books.map((b) => [b.id, b]))

  const guruhlar = new Map<string, Belgi[]>()
  for (const b of belgilar) {
    if (!byId.has(b.bookId)) continue
    guruhlar.set(b.bookId, [...(guruhlar.get(b.bookId) ?? []), b])
  }
  const iqtibosSoni = belgilar.filter((b) => b.tur === "iqtibos").length

  return (
    <section className="flex flex-col gap-4" aria-labelledby="belgilarim">
      <div>
        <h2 id="belgilarim" className="font-heading text-2xl font-bold sm:text-3xl">
          {t("Xatcho'plar va iqtiboslar")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("{x} ta xatcho'p, {i} ta iqtibos", { x: belgilar.length - iqtibosSoni, i: iqtibosSoni })}
        </p>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {[...guruhlar].map(([bookId, items]) => {
          const book = byId.get(bookId)!
          const k = (s: string) => kitobMatniTil(til, book.matnTili, s)
          return (
            <li key={bookId} className="flex gap-4 rounded-2xl border bg-card/60 p-4">
              <Link href={`/kitob/${bookId}`} className="w-14 shrink-0 self-start">
                <BookCover book={book} sizes="56px" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div>
                  <Link href={`/kitob/${bookId}`} className="font-heading font-semibold hover:text-zar">
                    {book.nomi}
                  </Link>
                  <p className="text-xs text-muted-foreground">{book.muallif}</p>
                </div>
                <ul className="flex flex-col gap-1">
                  {items.slice(0, 6).map((b) => (
                    <li key={b.id} className="group flex items-start gap-1">
                      <Link href={belgiHavolasi(b)} className="flex min-w-0 flex-1 gap-2 rounded-lg px-2 py-1.5 hover:bg-muted">
                        {b.tur === "iqtibos" ? (
                          <Quote className="mt-0.5 size-3.5 shrink-0 text-zar" />
                        ) : (
                          <Bookmark className="mt-0.5 size-3.5 shrink-0 text-zar" />
                        )}
                        <span className="min-w-0 text-sm leading-snug">
                          <span className="text-xs text-muted-foreground">{t("{n}-bob", { n: b.bob })} · </span>
                          <span className={b.tur === "iqtibos" ? "italic" : undefined}>
                            {b.tur === "iqtibos" ? `«${k(b.matn)}»` : k(b.matn).slice(0, 140)}
                          </span>
                        </span>
                      </Link>
                      <BelgiOchirTugma id={b.id} />
                    </li>
                  ))}
                </ul>
                {items.length > 6 && (
                  <p className="px-2 text-xs text-muted-foreground">
                    {t("Yana {n} ta — o'qish oynasidagi xatcho'plar panelida", { n: items.length - 6 })}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
