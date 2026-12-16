"use client"

import Link from "next/link"

import { BookCover } from "@/components/book-cover"
import { SavedMark } from "@/components/saved-mark"
import { useT } from "@/components/til-provider"
import { Badge } from "@/components/ui/badge"
import { type BookSummary, yilMatni } from "@/lib/kitob-utils"
import { cn } from "@/lib/utils"

/** Kitob kartochkasi: muqova, nomi, muallif, janr, yil, til belgisi va o'qish foizi */
export function BookCard({
  book,
  className,
  showMeta = true,
  progress,
}: {
  book: BookSummary
  className?: string
  showMeta?: boolean
  /** O'qilgan foiz (0..100) — berilsa muqova ostida progress chizig'i ko'rsatiladi */
  progress?: number
}) {
  const t = useT()
  return (
    <Link
      href={`/kitob/${book.id}`}
      className={cn(
        "group flex flex-col gap-3 rounded-xl p-2 outline-none transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
    >
      <div className="relative transition-transform duration-300 group-hover:-translate-y-1">
        <BookCover book={book} />
        <SavedMark bookId={book.id} />
      </div>
      {progress !== undefined && (
        <div className="flex items-center gap-2 px-0.5" title={t("{n}% o'qildi", { n: Math.round(progress) })}>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
          <span className="text-[11px] text-muted-foreground tabular-nums">{Math.round(progress)}%</span>
        </div>
      )}
      <div className="flex min-w-0 flex-col gap-1 px-0.5">
        <h3 className="line-clamp-2 font-heading text-base leading-snug font-semibold group-hover:text-zar">{book.nomi}</h3>
        <p className="truncate text-sm text-muted-foreground">{book.muallif}</p>
        {showMeta && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{book.janr}</Badge>
            {book.matnTili && (
              <Badge variant="outline" title={book.matnTili === "ru" ? t("Matn rus tilida") : t("Matn ingliz tilida")}>
                {book.matnTili === "ru" ? "RU" : "EN"}
              </Badge>
            )}
            <span className="text-xs text-muted-foreground">{yilMatni(book.yil, t)}</span>
          </div>
        )}
      </div>
    </Link>
  )
}
