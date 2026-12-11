import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { getBook } from "@/lib/kitoblar"
import { getFullMatn } from "@/lib/matn"
import { htmlToText, sanitizeHtml } from "@/lib/sanitize"

import { ChopPanel } from "./chop-panel"

export const metadata: Metadata = { title: "PDF sifatida saqlash", robots: { index: false } }

/**
 * Kitobni chop etish / PDF sifatida saqlash sahifasi. Butun kitob bitta sahifada, bosma uchun bezatilgan
 * (har bir bob yangi varaqdan). Brauzerning "Chop etish → PDF sifatida saqlash" oynasi avtomatik ochiladi.
 */
export default function ChopPage({ params }: PageProps<"/chop/[id]">) {
  return (
    <Suspense fallback={<p className="p-10 text-center">Kitob tayyorlanmoqda…</p>}>
      <Chop params={params} />
    </Suspense>
  )
}

async function Chop({ params }: Pick<PageProps<"/chop/[id]">, "params">) {
  const { id } = await params
  const book = await getBook(id)
  const matn = book?.holat === "matn" ? await getFullMatn(id) : null
  if (!book || !matn) notFound()

  return (
    <div className="chop">
      <ChopPanel nomi={book.nomi} orqaga={`/kitob/${book.id}`} />

      <section className="chop-muqova">
        <p className="chop-zarlib">ZARLIB</p>
        <h1>{book.nomi}</h1>
        <p className="chop-muallif">{book.muallif}</p>
        {book.yil && <p className="chop-yil">{book.yil}</p>}
      </section>

      <section className="chop-mundarija">
        <h2>Mundarija</h2>
        <ol>
          {matn.boblar.map((b, i) => (
            <li key={i}>{htmlToText(b.sarlavha)}</li>
          ))}
        </ol>
      </section>

      {matn.boblar.map((bob, i) => (
        <article key={i} className="chop-bob">
          <h2 dangerouslySetInnerHTML={{ __html: sanitizeHtml(bob.sarlavha) }} />
          {bob.bloklar.map((b, k) => (
            <p key={k} className={`blok-${b.t}`} dangerouslySetInnerHTML={{ __html: sanitizeHtml(b.x) }} />
          ))}
          {bob.izohlar && bob.izohlar.length > 0 && (
            <ol className="chop-izohlar">
              {bob.izohlar.map((z, k) => (
                <li key={k} dangerouslySetInnerHTML={{ __html: sanitizeHtml(z) }} />
              ))}
            </ol>
          )}
        </article>
      ))}

      {book.manba && (
        <section className="chop-manba">
          <h2>Manba va litsenziya</h2>
          <p>Manba: {book.manba.nom}</p>
          <p>Havola: {book.manba.havola}</p>
          <p>Litsenziya: {book.manba.litsenziya}</p>
          {book.manba.izoh && <p>Izoh: {book.manba.izoh}</p>}
          <p>Ushbu nusxa ZARLIB elektron kutubxonasi tomonidan tayyorlandi.</p>
        </section>
      )}
    </div>
  )
}
