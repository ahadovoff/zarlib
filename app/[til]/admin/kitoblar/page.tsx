import Link from "next/link"
import { CheckCircle2, Plus } from "lucide-react"

import { KitoblarJadvali, type AdminKitobQatori } from "@/components/admin/kitoblar-jadvali"
import { buttonVariants } from "@/components/ui/button"
import { requireAdminPage } from "@/lib/admin"
import { saqlashlarSoni } from "@/lib/admin-stats"
import { readAllBooks } from "@/lib/kitob-db"
import { compareUz, yilMatni } from "@/lib/kitob-utils"

export const metadata = { title: "Kitoblar" }

/** Admin: kitoblar jadvali (qidiruv, janr bo'yicha filtr, tahrirlash va o'chirish) */
export default async function AdminKitoblarPage({ searchParams }: PageProps<"/[til]/admin/kitoblar">) {
  await requireAdminPage()
  const sp = await searchParams
  const saqlandiId = typeof sp.saqlandi === "string" ? sp.saqlandi : undefined
  // Admin uchun keshsiz — har doim bazadagi eng so'nggi holat
  const [books, saqlagan] = await Promise.all([readAllBooks(), saqlashlarSoni()])
  const qatorlar: AdminKitobQatori[] = books
    .map((b) => ({
      id: b.id,
      nomi: b.nomi,
      muallif: b.muallif,
      janr: b.janr,
      yil: yilMatni(b.yil),
      holat: b.holat,
      muqova: b.muqova,
      rang: b.rang,
      saqlagan: saqlagan[b.id] ?? 0,
    }))
    .reverse() // eng oxirgi qo'shilganlar tepada
  const janrlar = Array.from(new Set(books.map((b) => b.janr))).sort(compareUz)

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold">Kitoblar</h1>
          <p className="text-sm text-muted-foreground">Jami {books.length} ta kitob</p>
        </div>
        <Link href="/admin/kitoblar/yangi" className={buttonVariants({ className: "h-10 px-4" })}>
          <Plus /> Yangi kitob
        </Link>
      </div>
      {saqlandiId && (() => {
        const b = books.find((x) => x.id === saqlandiId)
        return b ? (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-4 text-sm">
            <CheckCircle2 className="size-4 shrink-0 text-success" />
            <span>
              &ldquo;{b.nomi}&rdquo; saqlandi.{" "}
              <Link href={`/kitob/${b.id}`} className="font-medium text-zar hover:underline">
                Saytda ko&apos;rish
              </Link>
            </span>
          </div>
        ) : null
      })()}
      <KitoblarJadvali qatorlar={qatorlar} janrlar={janrlar} />
    </>
  )
}
