import type { Metadata } from "next"
import { Suspense } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { getAllBooks, getJanrlar, getMualliflar, toSummary } from "@/lib/kitoblar"

import { KatalogClient } from "./katalog-client"

export const metadata: Metadata = {
  title: "Katalog",
  description: "ZARLIB katalogi: o'zbek adabiyoti asarlarini nomi, muallifi va janri bo'yicha qidiring.",
}

export default async function KatalogPage() {
  const [all, janrlar, mualliflar] = await Promise.all([getAllBooks(), getJanrlar(), getMualliflar()])
  const books = all.map(toSummary)

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-bold sm:text-4xl">Katalog</h1>
        <p className="text-muted-foreground">
          Kutubxonadagi barcha {books.length} ta asar — nomi yoki muallifi bo&apos;yicha qidiring.
        </p>
      </header>

      {/* Filtrlar URL dan o'qiladi — Suspense ichida, qolgan sahifa oldindan tayyorlanadi */}
      <Suspense fallback={<KatalogSkeleton />}>
        <KatalogClient books={books} janrlar={janrlar} mualliflar={mualliflar} />
      </Suspense>
    </div>
  )
}

function KatalogSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-11 w-full" />
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-9" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2 p-2">
            <Skeleton className="aspect-[2/3] w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  )
}
