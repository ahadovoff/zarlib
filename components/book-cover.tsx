"use client"

import Image from "next/image"

import { useT } from "@/components/til-provider"
import type { BookSummary } from "@/lib/kitob-utils"
import { cn } from "@/lib/utils"

const DEFAULT_RANG: [string, string] = ["#1d3a6e", "#0b1a33"]

/**
 * Kitob muqovasi. Rasm bo'lsa — rasm, bo'lmasa `rang` gradienti bilan
 * nomi va muallifi yozilgan muqova chiziladi. Nisbat 2:3.
 */
export function BookCover({
  book,
  className,
  priority = false,
  sizes = "(min-width: 1024px) 200px, 40vw",
}: {
  book: Pick<BookSummary, "nomi" | "muallif" | "muqova" | "rang">
  className?: string
  priority?: boolean
  sizes?: string
}) {
  const t = useT()
  const alt = t("{nomi} muqovasi", { nomi: book.nomi })
  const base = cn(
    "relative aspect-[2/3] w-full overflow-hidden rounded-md bg-muted shadow-lg shadow-black/25 ring-1 ring-black/10 dark:ring-white/5",
    className
  )

  if (book.muqova) {
    return (
      <div className={base}>
        <span aria-hidden="true" className="qor-muqova" />
        <Image
          src={book.muqova}
          alt={alt}
          fill
          sizes={sizes}
          preload={priority}
          loading={priority ? "eager" : undefined}
          unoptimized
          className="object-cover"
        />
      </div>
    )
  }

  const [c1, c2] = book.rang ?? DEFAULT_RANG
  return (
    <div
      className={cn(base, "@container flex flex-col justify-between p-[9%] text-[#f5e3b0]")}
      style={{ backgroundImage: `radial-gradient(circle at 50% 35%, rgb(255 255 255 / 0.1), transparent 65%), linear-gradient(135deg, ${c1}, ${c2})` }}
      role="img"
      aria-label={alt}
    >
      <span aria-hidden="true" className="qor-muqova" />
      {/* Umurtqa soyasi */}
      <span className="absolute inset-y-0 left-0 w-[6%] bg-gradient-to-r from-black/35 to-transparent" />
      {/* Ramka */}
      <span className="pointer-events-none absolute inset-[5%] rounded-sm border border-[#d4a24c]/45" />
      <span className="relative mx-auto mt-[6%] text-[clamp(0.5rem,9cqw,1rem)] text-[#d4a24c]">✦</span>
      <span className="relative text-center font-heading text-[clamp(0.7rem,11cqw,1.75rem)] leading-tight font-bold text-balance text-[#fdf6e3]">
        {book.nomi}
      </span>
      <span className="relative mb-[6%] text-center text-[clamp(0.5rem,6.5cqw,0.95rem)] tracking-wide text-[#e4bd5c] uppercase">
        {book.muallif}
      </span>
    </div>
  )
}
