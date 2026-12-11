"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { BookCard } from "@/components/book-card"
import { useT } from "@/components/til-provider"
import type { BookSummary } from "@/lib/kitob-utils"

/** Sarlavhali, gorizontal aylantiriladigan kitoblar qatori */
export function BookRow({
  title,
  description,
  books,
  href,
}: {
  title: string
  description?: string
  books: BookSummary[]
  href?: string
}) {
  const t = useT()
  if (books.length === 0) return null
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold sm:text-3xl">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {href && (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-zar hover:underline"
          >
            {t("Barchasi")} <ArrowRight className="size-4" />
          </Link>
        )}
      </div>
      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6">
        {books.map((book) => (
          <li key={book.id} className="w-36 shrink-0 snap-start sm:w-44">
            <BookCard book={book} />
          </li>
        ))}
      </ul>
    </section>
  )
}
