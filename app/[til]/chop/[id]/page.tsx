import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { getBook } from "@/lib/kitoblar-til"
import { getFullMatn } from "@/lib/matn"
import { htmlToText, sanitizeHtml } from "@/lib/sanitize"
import { kitobMatniTil } from "@/lib/til"
import { tilOl, tOl } from "@/lib/til/server"

import { ChopPanel } from "./chop-panel"

/** Chop etish sahifasi sarlavhasi (qidiruv tizimlari indekslamaydi) */
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await tOl())("PDF sifatida saqlash"), robots: { index: false } }
}

/**
 * Kitobni chop etish / PDF sifatida saqlash sahifasi. Butun kitob bitta sahifada, bosma uchun bezatilgan
 * (har bir bob yangi varaqdan). Brauzerning "Chop etish → PDF sifatida saqlash" oynasi avtomatik ochiladi.
 */
export default async function ChopPage({ params }: PageProps<"/[til]/chop/[id]">) {
  const t = await tOl()
  return (
    <Suspense fallback={<p className="p-10 text-center">{t("Kitob tayyorlanmoqda…")}</p>}>
      <Chop params={params} />
    </Suspense>
  )
}

/** Kitobning butun matnini chop etish yoki PDF qilib saqlash uchun bitta sahifada chizadi */
async function Chop({ params }: Pick<PageProps<"/[til]/chop/[id]">, "params">) {
  const { id } = await params
  const book = await getBook(id)
  const matn = book?.holat === "matn" ? await getFullMatn(id) : null
  if (!book || !matn) notFound()
  const til = await tilOl()
  const t = await tOl()
  // Kirillda kitob matni ham kirillga o'giriladi
  const kr = (s: string) => kitobMatniTil(til, book.matnTili, s)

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
        <h2>{t("Mundarija")}</h2>
        <ol>
          {matn.boblar.map((b, i) => (
            <li key={i}>{kr(htmlToText(b.sarlavha))}</li>
          ))}
        </ol>
      </section>

      {matn.boblar.map((bob, i) => (
        <article key={i} className="chop-bob">
          <h2 dangerouslySetInnerHTML={{ __html: kr(sanitizeHtml(bob.sarlavha)) }} />
          {bob.bloklar.map((b, k) => (
            <p key={k} className={`blok-${b.t}`} dangerouslySetInnerHTML={{ __html: kr(sanitizeHtml(b.x)) }} />
          ))}
          {bob.izohlar && bob.izohlar.length > 0 && (
            <ol className="chop-izohlar">
              {bob.izohlar.map((z, k) => (
                <li key={k} dangerouslySetInnerHTML={{ __html: kr(sanitizeHtml(z)) }} />
              ))}
            </ol>
          )}
        </article>
      ))}

      {book.manba && (
        <section className="chop-manba">
          <h2>{t("Manba va litsenziya")}</h2>
          <p>{t("Manba")}: {book.manba.nom}</p>
          <p>{t("Havola")}: {book.manba.havola}</p>
          <p>{t("Litsenziya")}: {book.manba.litsenziya}</p>
          {book.manba.izoh && <p>{t("Izoh")}: {book.manba.izoh}</p>}
          <p>{t("Ushbu nusxa ZARLIB elektron kutubxonasi tomonidan tayyorlandi.")}</p>
        </section>
      )}
    </div>
  )
}
