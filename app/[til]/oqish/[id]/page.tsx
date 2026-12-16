import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ChevronLeft, ChevronRight, Download, ExternalLink, PartyPopper, Scale } from "lucide-react"

import { BookCover } from "@/components/book-cover"
import { getBook, shuMuallifning, staticBookParams, type Book } from "@/lib/kitoblar-til"
import { getBob, getMatnInfo, type MatnInfo } from "@/lib/matn"
import { htmlToText } from "@/lib/sanitize"
import { kitobMatniTil, type T } from "@/lib/til"
import { tilOl, tOl } from "@/lib/til/server"

import { ChapterTracker, OverallProgress } from "./chapter-tracker"
import { MarkReadButton } from "./mark-read-button"
import { ReaderFrame } from "./reader-frame"
import { Tushuntir } from "./tushuntir"

/** Matni bor barcha kitoblarning o'qish sahifalarini oldindan tayyorlash uchun id lar */
export function generateStaticParams() {
  return staticBookParams((b) => b.holat === "matn")
}

/** O'qish sahifasining sarlavhasi va tavsifi */
export async function generateMetadata({ params }: PageProps<"/[til]/oqish/[id]">): Promise<Metadata> {
  const { id } = await params
  const book = await getBook(id)
  const t = await tOl()
  if (!book || book.holat !== "matn") return { title: t("Kitob topilmadi") }
  return {
    title: `${book.nomi} — ${t("o'qish")}`,
    description: `${book.muallif}. ${book.qisqa}`,
  }
}

/** O'qish sahifasi: kitob ma'lumoti yuklanguncha skelet ko'rsatiladi */
export default function OqishPage({ params, searchParams }: PageProps<"/[til]/oqish/[id]">) {
  return (
    <Suspense fallback={<ReaderSkeleton />}>
      <Reader params={params} searchParams={searchParams} />
    </Suspense>
  )
}

/** Kitob ma'lumoti va mundarija — params orqali, oldindan statik yaratiladi */
async function Reader({ params, searchParams }: Pick<PageProps<"/[til]/oqish/[id]">, "params" | "searchParams">) {
  const { id } = await params
  const book = await getBook(id)
  if (!book || book.holat !== "matn") notFound()
  const info = await getMatnInfo(id)
  if (!info) notFound()
  const til = await tilOl()

  return (
    <ReaderFrame
      book={{ id: book.id, nomi: book.nomi, muallif: book.muallif, matnTili: book.matnTili ?? "uz" }}
      mundarija={info.boblar.map((b) => kitobMatniTil(til, book.matnTili, htmlToText(b.sarlavha)))}
    >
      {/* ?bob= faqat shu yerda o'qiladi — so'rov vaqtida, faqat bitta bob yuboriladi */}
      <Suspense fallback={<ChapterSkeleton />}>
        <Chapter book={book} info={info} searchParams={searchParams} />
      </Suspense>
    </ReaderFrame>
  )
}

/** Bitta bob: matn, izohlar, boblar orasida o'tish, progress va oxirgi bobda "Kitob tugadi" ekrani */
async function Chapter({
  book,
  info,
  searchParams,
}: {
  book: Book
  info: MatnInfo
  searchParams: PageProps<"/[til]/oqish/[id]">["searchParams"]
}) {
  const sp = await searchParams
  const raw = Array.isArray(sp.bob) ? sp.bob[0] : sp.bob
  const jami = info.boblar.length
  const parsed = Number.parseInt(raw ?? "", 10)
  const raqam = Number.isInteger(parsed) ? Math.min(jami, Math.max(1, parsed)) : 1
  // ?blok= — xatcho'p yoki iqtibosdan kelinganda shu xatboshiga aylantiriladi
  const blokRaw = Number.parseInt((Array.isArray(sp.blok) ? sp.blok[0] : sp.blok) ?? "", 10)
  const blok = Number.isInteger(blokRaw) && blokRaw >= 0 ? blokRaw : undefined
  const asl = await getBob(book.id, raqam)
  if (!asl) notFound()
  const til = await tilOl()
  const t = await tOl()
  // Kirillda kitob matni ham avtomatik kirillga o'giriladi (HTML teglariga tegilmaydi)
  const k = (s: string) => kitobMatniTil(til, book.matnTili, s)
  const bob =
    til === "kr" && !book.matnTili
      ? {
          ...asl,
          sarlavha: k(asl.sarlavha),
          bloklar: asl.bloklar.map((b) => ({ ...b, html: k(b.html) })),
          izohlar: asl.izohlar.map((z) => k(z)),
        }
      : asl

  const oxirgi = raqam === jami
  const base = `/oqish/${book.id}`

  return (
    <>
      <ChapterTracker bookId={book.id} bob={raqam} jami={jami} ulushlar={info.ulushlar} explicit={raw !== undefined} blok={blok} />
      {/* AI: matndan parcha belgilansa "Tushuntir" tugmasi (kalit bo'lmasa ko'rinmaydi) */}
      <Tushuntir bookId={book.id} bob={raqam} />

      <main className="flex-1 px-4 pt-8 pb-10 sm:px-6 sm:pt-12">
        <article className="oqish-matn mx-auto" lang={book.matnTili ?? "uz"}>
          <p className="mb-2 text-center font-sans text-xs tracking-[0.2em] text-[var(--r-muted)] uppercase">
            {t("{n}-bob · {jami} tadan", { n: raqam, jami })}
          </p>
          <h1
            className="mb-10 text-center font-heading text-[1.6em] leading-tight font-bold text-balance"
            dangerouslySetInnerHTML={{ __html: bob.sarlavha }}
          />

          {bob.bloklar.map((b, i) => (
            <p key={i} data-blok={i} className={`blok-${b.t}`} dangerouslySetInnerHTML={{ __html: b.html }} />
          ))}

          {bob.izohlar.length > 0 && (
            <section aria-labelledby="izohlar-sarlavha" className="mt-12 border-t border-[var(--r-border)] pt-6 text-[0.85em]">
              <h2 id="izohlar-sarlavha" className="mb-3 font-sans text-sm font-semibold tracking-wide text-[var(--r-muted)] uppercase">
                {t("Izohlar")}
              </h2>
              <ol className="flex flex-col gap-2">
                {bob.izohlar.map((izoh, i) => (
                  <li key={i} id={`izoh-${i + 1}`} className="flex gap-2 px-1">
                    <a
                      href={`#havola-${i + 1}`}
                      aria-label={t("{n}-izoh havolasiga qaytish", { n: i + 1 })}
                      className="shrink-0 font-sans font-semibold text-[var(--r-accent)] no-underline"
                    >
                      {i + 1}.↩
                    </a>
                    <span dangerouslySetInnerHTML={{ __html: izoh }} />
                  </li>
                ))}
              </ol>
            </section>
          )}
        </article>

        {oxirgi && <BookEnd book={book} raqam={raqam} t={t} />}
      </main>

      <nav
        aria-label={t("Boblar bo'yicha")}
        className="sticky bottom-0 z-20 border-t border-[var(--r-border)] bg-[var(--r-panel)] backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4">
          <OverallProgress />
          <div className="flex items-center justify-between gap-2">
            {raqam > 1 ? <NavLink href={`${base}?bob=${raqam - 1}`} dir="prev" t={t} /> : <span className="h-11" />}
            <span className="text-xs text-[var(--r-muted)] tabular-nums">
              {raqam} / {jami}
            </span>
            {!oxirgi ? <NavLink href={`${base}?bob=${raqam + 1}`} dir="next" t={t} /> : <span className="h-11" />}
          </div>
        </div>
      </nav>
    </>
  )
}

/** "Oldingi bob" / "Keyingi bob" havolasi */
function NavLink({ href, dir, t }: { href: string; dir: "prev" | "next"; t: T }) {
  return (
    <Link
      href={href}
      className="inline-flex h-11 items-center gap-1 rounded-lg px-3 text-sm font-medium text-[var(--r-text)] transition-colors hover:bg-[var(--r-accent-soft)]"
    >
      {dir === "prev" && <ChevronLeft className="size-4" />}
      {dir === "prev" ? t("Oldingi bob") : t("Keyingi bob")}
      {dir === "next" && <ChevronRight className="size-4" />}
    </Link>
  )
}

/** "Kitob tugadi" ekrani: belgilash, manba/litsenziya, shu muallifning boshqa kitoblari */
async function BookEnd({ book, raqam, t }: { book: Book; raqam: number; t: T }) {
  const boshqa = await shuMuallifning(book, 6)
  return (
    <section aria-labelledby="kitob-tugadi" className="mx-auto mt-16 flex max-w-2xl flex-col items-center gap-6 font-sans">
      <div className="flex w-full flex-col items-center gap-4 rounded-2xl border border-[var(--r-border)] px-6 py-10 text-center">
        <PartyPopper className="size-10 text-[var(--r-accent)]" />
        <div className="flex flex-col gap-1">
          <h2 id="kitob-tugadi" className="font-heading text-3xl font-bold">
            {t("Kitob tugadi")}
          </h2>
          <p className="text-[var(--r-muted)]">
            &ldquo;{book.nomi}&rdquo; — {book.muallif}. {t("Tabriklaymiz!")}
          </p>
        </div>
        <MarkReadButton bookId={book.id} bob={raqam} />
        <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1.5 text-[var(--r-muted)]">
            <Download className="size-4" /> {t("Yuklab olish:")}
          </span>
          <a href={`/api/kitob/${book.id}/epub`} download className="font-medium text-[var(--r-accent)] hover:underline">
            EPUB
          </a>
          <Link href={`/chop/${book.id}`} className="font-medium text-[var(--r-accent)] hover:underline">
            PDF
          </Link>
          <a href={`/api/kitob/${book.id}/txt`} download className="font-medium text-[var(--r-accent)] hover:underline">
            TXT
          </a>
        </p>
      </div>

      {book.manba && (
        <div className="w-full rounded-2xl border border-[var(--r-border)] p-5 text-sm">
          <h3 className="mb-3 flex items-center gap-2 font-semibold">
            <Scale className="size-4 text-[var(--r-accent)]" /> {t("Manba va litsenziya")}
          </h3>
          <dl className="grid gap-2">
            <div>
              <dt className="text-[var(--r-muted)]">{t("Manba")}</dt>
              <dd>
                <a
                  href={book.manba.havola}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 break-all text-[var(--r-accent)] hover:underline"
                >
                  {book.manba.nom} <ExternalLink className="size-3.5 shrink-0" />
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-[var(--r-muted)]">{t("Litsenziya")}</dt>
              <dd>{book.manba.litsenziya}</dd>
            </div>
            {book.manba.izoh && (
              <div>
                <dt className="text-[var(--r-muted)]">{t("Izoh")}</dt>
                <dd>{book.manba.izoh}</dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {boshqa.length > 0 && (
        <div className="w-full">
          <h3 className="mb-4 font-heading text-xl font-bold">{t("Shu muallifning boshqa kitoblari")}</h3>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {boshqa.map((b) => (
              <li key={b.id}>
                <Link href={`/kitob/${b.id}`} className="group flex flex-col gap-2">
                  <BookCover book={b} sizes="120px" />
                  <span className="line-clamp-2 text-xs leading-snug font-medium group-hover:text-[var(--r-accent)]">{b.nomi}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

/** O'qish oynasi yuklanayotganda ko'rinadigan skelet */
function ReaderSkeleton() {
  return (
    <div className="oqish flex min-h-dvh flex-col">
      <div className="h-14 border-b border-[var(--r-border)]" />
      <ChapterSkeleton />
    </div>
  )
}

/** Bob matni yuklanayotganda ko'rinadigan skelet (kulrang qatorlar) */
function ChapterSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-12">
      <div className="mx-auto h-3 w-24 animate-pulse rounded bg-[var(--r-accent-soft)]" />
      <div className="mx-auto mb-8 h-8 w-2/3 animate-pulse rounded bg-[var(--r-accent-soft)]" />
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="h-4 animate-pulse rounded bg-[var(--r-accent-soft)]" style={{ width: `${85 + ((i * 7) % 15)}%` }} />
      ))}
    </div>
  )
}
