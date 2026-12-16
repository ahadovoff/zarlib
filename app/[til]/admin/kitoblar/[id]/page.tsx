import { notFound } from "next/navigation"

import { KitobForma } from "@/components/admin/kitob-forma"
import { requireAdminPage } from "@/lib/admin"
import { aiYoqilgan } from "@/lib/ai-config"
import { readAllBooks } from "@/lib/kitob-db"
import { compareUz } from "@/lib/kitob-utils"
import { getMatnInfo } from "@/lib/matn"

export const metadata = { title: "Kitobni tahrirlash" }

/** Admin: mavjud kitobni tahrirlash formasi */
export default async function KitobTahrirPage({ params }: PageProps<"/[til]/admin/kitoblar/[id]">) {
  await requireAdminPage()
  const { id } = await params
  const books = await readAllBooks()
  const book = books.find((b) => b.id === id)
  if (!book) notFound()
  const info = await getMatnInfo(id)

  return (
    <>
      <div>
        <p className="text-sm text-muted-foreground">Kitobni tahrirlash</p>
        <h1 className="font-heading text-3xl font-bold">{book.nomi}</h1>
      </div>
      <KitobForma
        aiYoqilgan={aiYoqilgan()}
        rejim="tahrir"
        janrlar={Array.from(new Set(books.map((b) => b.janr))).sort(compareUz)}
        bandIdlar={[]}
        mavjudMuqova={book.muqova}
        mavjudMatn={info ? { bobSoni: info.boblar.length } : null}
        boshlangich={{
          id: book.id,
          nomi: book.nomi,
          muallif: book.muallif,
          janr: book.janr,
          yil: String(book.yil),
          sahifalar: book.sahifalar ? String(book.sahifalar) : "",
          til: book.til,
          qisqa: book.qisqa,
          tavsif: book.tavsif,
          holat: book.holat,
          manbaNom: book.manba?.nom ?? "",
          manbaHavola: book.manba?.havola ?? "",
          manbaLitsenziya: book.manba?.litsenziya ?? "",
          manbaIzoh: book.manba?.izoh ?? "",
          izoh: book.izoh ?? "",
          rang1: book.rang?.[0] ?? "#1d3a6e",
          rang2: book.rang?.[1] ?? "#0b1a33",
        }}
      />
    </>
  )
}
