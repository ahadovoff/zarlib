"use client"

import Link from "next/link"
import { Fragment } from "react"

import { BookCover } from "@/components/book-cover"
import { useTil } from "@/components/til-provider"
import { matnTil } from "@/lib/til"
import type { BookSummary } from "@/lib/kitob-utils"
import { cn } from "@/lib/utils"

/**
 * AI javobini chizadi (HTML emas — faqat React elementlari, shuning uchun xavfsiz):
 * xatboshilar, "- " ro'yxatlar, **qalin**, [[kitob-id]] -> bosiladigan kitob kartochkasi.
 * Katalogda yo'q id — oddiy matn sifatida (kitob "bor" deb ko'rsatilmaydi).
 */
export function AiMatn({
  text,
  kitoblar,
  className,
}: {
  text: string
  kitoblar?: Map<string, BookSummary>
  className?: string
}) {
  // Oqim paytida yarim kelgan belgi ("[[otkan-ku") ko'rinmasin
  const toza = text.replace(/\[\[[^\]\n]*$/, "").replace(/\*\*([^*\n]*)$/, "$1")
  const bloklar = toza.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)

  return (
    <div className={cn("flex flex-col gap-2.5 text-[15px] leading-relaxed break-words", className)}>
      {bloklar.flatMap((blok, i) =>
        // Bir xatboshi ichida oddiy qatorlar va ro'yxat aralash kelishi mumkin ("**Ma'nosi:**" + "- ..." qatorlar)
        guruhla(blok.split("\n").map((q) => q.trimEnd())).map((g, k) => {
          const key = `${i}-${k}`
          if (g.turi === "royxat") {
            const Tag = g.tartibli ? "ol" : "ul"
            return (
              <Tag key={key} className={cn("flex flex-col gap-1.5 pl-5", g.tartibli ? "list-decimal" : "list-disc")}>
                {g.qatorlar.map((q, j) => (
                  <li key={j} className="pl-0.5 marker:text-zar">
                    <Qator text={q.replace(ROYXAT_RE, "")} kitoblar={kitoblar} />
                  </li>
                ))}
              </Tag>
            )
          }
          return (
            <p key={key}>
              {g.qatorlar.map((q, j) => (
                <Fragment key={j}>
                  {j > 0 && <br />}
                  <Qator text={q.replace(/^#{1,4}\s+/, "")} kitoblar={kitoblar} />
                </Fragment>
              ))}
            </p>
          )
        })
      )}
    </div>
  )
}

const ROYXAT_RE = /^\s*(?:[-*•]|\d+[.)])\s+/

type Guruh = { turi: "matn" | "royxat"; tartibli?: boolean; qatorlar: string[] }

/** Ketma-ket ro'yxat qatorlarini bitta ro'yxatga, qolganlarini xatboshiga yig'adi */
function guruhla(qatorlar: string[]): Guruh[] {
  const out: Guruh[] = []
  for (const q of qatorlar) {
    if (!q.trim()) continue
    const turi = ROYXAT_RE.test(q) ? "royxat" : "matn"
    const oxirgi = out[out.length - 1]
    if (oxirgi?.turi === turi) oxirgi.qatorlar.push(q)
    else out.push({ turi, tartibli: turi === "royxat" && /^\s*\d/.test(q), qatorlar: [q] })
  }
  return out
}

/** AI javobining bitta qatori: **qalin** matn va [[kitob]] belgilarini chizadi */
function Qator({ text, kitoblar }: { text: string; kitoblar?: Map<string, BookSummary> }) {
  // AI lotin yozuvida javob beradi — kirill tanlangan bo'lsa shu yerda o'giriladi ([[id]] belgilariga tegilmaydi)
  const til = useTil()
  // [[id]] va **qalin** bo'yicha bo'lamiz
  const qismlar = text.split(/(\[\[[a-z0-9-]+\]\]|\*\*[^*]+\*\*)/g)
  return (
    <>
      {qismlar.map((q, i) => {
        const kitob = q.match(/^\[\[([a-z0-9-]+)\]\]$/)
        if (kitob) {
          const b = kitoblar?.get(kitob[1])
          return b ? <KitobChip key={i} book={b} /> : <Fragment key={i}>{kitoblar ? "" : kitob[1]}</Fragment>
        }
        const qalin = q.match(/^\*\*([^*]+)\*\*$/)
        if (qalin) {
          // Model ba'zan kitob belgisini ham qalin qiladi: **[[otkan-kunlar]]** — ichini ham qayta ishlaymiz
          return (
            <strong key={i} className="font-semibold">
              <Qator text={qalin[1]} kitoblar={kitoblar} />
            </strong>
          )
        }
        return <Fragment key={i}>{matnTil(til, q)}</Fragment>
      })}
    </>
  )
}

/** Javob ichidagi kichik kitob kartochkasi (/kitob/{id} ga havola) */
export function KitobChip({ book: asl }: { book: BookSummary }) {
  const til = useTil()
  const book = til === "kr" ? { ...asl, nomi: matnTil(til, asl.nomi), muallif: matnTil(til, asl.muallif) } : asl
  return (
    <Link
      href={`/kitob/${book.id}`}
      className="mx-0.5 my-1 inline-flex max-w-full items-center gap-2 rounded-lg border bg-card/80 py-1 pr-2.5 pl-1 align-middle text-sm leading-tight no-underline shadow-xs transition-colors hover:border-zar/60 hover:bg-accent"
    >
      <span className="w-7 shrink-0">
        <BookCover book={book} sizes="28px" className="rounded-[3px] shadow-none" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-medium text-foreground">{book.nomi}</span>
        <span className="truncate text-xs text-muted-foreground">{book.muallif}</span>
      </span>
    </Link>
  )
}
