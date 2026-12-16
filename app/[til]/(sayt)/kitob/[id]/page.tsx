import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ExternalLink,
  FileText,
  Info,
  Languages,
  Library,
  Scale,
  Tag,
} from "lucide-react"

import { KitobSavol } from "@/components/ai/kitob-savol"
import { BookCover } from "@/components/book-cover"
import { BookRow } from "@/components/book-row"
import { LibraryButton } from "@/components/library-button"
import { ReadButton } from "@/components/read-button"
import { Sharhlar } from "@/components/sharhlar"
import { YuklabOlish } from "@/components/yuklab-olish"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import {
  getBook,
  staticBookParams,
  oxshashKitoblar,
  shuMuallifning,
  toSummary,
  yilMatni,
} from "@/lib/kitoblar-til"
import { getMatnInfo } from "@/lib/matn"
import { htmlToText } from "@/lib/sanitize"
import { kitobMatniTil } from "@/lib/til"
import { tilOl, tOl } from "@/lib/til/server"

/** Barcha kitob sahifalarini oldindan (build paytida) tayyorlash uchun id lar ro'yxati */
export function generateStaticParams() {
  return staticBookParams()
}

/** Kitob nomi va qisqa tavsifidan sahifa sarlavhasi va tavsifi */
export async function generateMetadata({ params }: PageProps<"/[til]/kitob/[id]">): Promise<Metadata> {
  const { id } = await params
  const book = await getBook(id)
  if (!book) return { title: (await tOl())("Kitob topilmadi") }
  return {
    title: `${book.nomi} — ${book.muallif}`,
    description: book.qisqa,
    openGraph: {
      title: `${book.nomi} — ${book.muallif}`,
      description: book.qisqa,
      type: "book",
      images: book.muqova ? [book.muqova] : undefined,
    },
  }
}

/** Kitob sahifasi: ma'lumot yuklanguncha skelet, keyin KitobContent */
export default function KitobPage({ params }: PageProps<"/[til]/kitob/[id]">) {
  // params Suspense ichida o'qiladi — umumiy sahifa qobig'i barcha kitob havolalari uchun bitta bo'ladi
  return (
    <Suspense fallback={<KitobSkeleton />}>
      <KitobContent params={params} />
    </Suspense>
  )
}

/** Kitob sahifasi yuklanayotganda ko'rinadigan skelet */
function KitobSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-6 sm:py-12 md:grid-cols-[280px_1fr] md:gap-12 lg:grid-cols-[320px_1fr]">
      <Skeleton className="mx-auto aspect-[2/3] w-52 sm:w-64 md:w-full" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  )
}

/** Kitob sahifasining asosiy qismi: muqova, tavsif, o'qish tugmalari, AI savollar, sharhlar va o'xshash kitoblar */
async function KitobContent({ params }: { params: PageProps<"/[til]/kitob/[id]">["params"] }) {
  const { id } = await params
  const book = await getBook(id)
  if (!book) notFound()
  const til = await tilOl()
  const t = await tOl()

  const muallifKitoblari = (await shuMuallifning(book)).map(toSummary)
  const oxshash = (await oxshashKitoblar(book)).map(toSummary)
  const matnBor = book.holat === "matn"
  const boblar = matnBor ? ((await getMatnInfo(book.id))?.boblar.map((b) => kitobMatniTil(til, book.matnTili, htmlToText(b.sarlavha).trim())) ?? []) : []

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-8 sm:px-6 sm:py-12">
      <article className="flex flex-col gap-8">
        <Link
          href="/katalog"
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-zar"
        >
          <ChevronLeft className="size-4" /> {t("Katalogga qaytish")}
        </Link>

        <div className="grid gap-8 md:grid-cols-[280px_1fr] md:gap-12 lg:grid-cols-[320px_1fr]">
          <div className="mx-auto w-52 sm:w-64 md:w-full">
            <BookCover book={book} priority sizes="(min-width: 768px) 320px, 256px" />
          </div>

          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                <Link href={`/katalog?janr=${encodeURIComponent(book.janr)}`}>
                  <Badge variant="secondary" className="cursor-pointer">{book.janr}</Badge>
                </Link>
                {matnBor ? (
                  <Badge className="bg-success/15 text-success">
                    <FileText /> {t("To'liq matn bor")}
                  </Badge>
                ) : (
                  <Badge variant="outline">
                    <Library /> {t("Kutubxonada mavjud")}
                  </Badge>
                )}
              </div>
              <h1 className="font-heading text-3xl leading-tight font-bold text-balance sm:text-5xl">
                {book.nomi}
              </h1>
              <Link
                href={`/katalog?muallif=${encodeURIComponent(book.muallif)}`}
                className="w-fit text-lg text-zar hover:underline"
              >
                {book.muallif}
              </Link>
            </div>

            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Meta icon={<Calendar />} label={t("Yil")} value={yilMatni(book.yil, t)} />
              <Meta icon={<Tag />} label={t("Janr")} value={book.janr} />
              <Meta icon={<Languages />} label={t("Til")} value={book.til} />
              <Meta
                icon={<BookOpen />}
                label={t("Sahifalar")}
                value={book.sahifalar ? t("{n} bet", { n: book.sahifalar }) : "—"}
              />
            </dl>

            <div className="flex flex-wrap items-center gap-3">
              {matnBor ? (
                <ReadButton bookId={book.id} />
              ) : (
                <Badge variant="outline" className="h-11 gap-1.5 rounded-lg px-4 text-sm">
                  <Library /> {t("Kutubxonada mavjud")}
                </Badge>
              )}
              <LibraryButton bookId={book.id} />
              {matnBor && <YuklabOlish bookId={book.id} />}
            </div>

            <Separator />

            <section className="flex flex-col gap-3">
              <h2 className="font-heading text-xl font-semibold">{t("Kitob haqida")}</h2>
              <p className="leading-relaxed whitespace-pre-line text-foreground/90">{book.tavsif}</p>
            </section>

            {/* AI: kitob matniga tayangan savol-javob (kalit bo'lmasa yoki kitob matnsiz bo'lsa ko'rinmaydi) */}
            {matnBor && boblar.length > 0 && (
              <Suspense fallback={null}>
                <KitobSavol bookId={book.id} boblar={boblar} />
              </Suspense>
            )}

            {book.manba && (
              <section className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-sm sm:p-5">
                <h2 className="flex items-center gap-2 font-heading text-base font-semibold">
                  <Scale className="size-4 text-zar" /> {t("Manba va litsenziya")}
                </h2>
                <dl className="grid gap-2">
                  <div>
                    <dt className="text-muted-foreground">{t("Manba")}</dt>
                    <dd>
                      <a
                        href={book.manba.havola}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 break-all text-zar hover:underline"
                      >
                        {book.manba.nom} <ExternalLink className="size-3.5 shrink-0" />
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{t("Litsenziya")}</dt>
                    <dd>{book.manba.litsenziya}</dd>
                  </div>
                  {book.manba.izoh && (
                    <div>
                      <dt className="text-muted-foreground">{t("Izoh")}</dt>
                      <dd>{book.manba.izoh}</dd>
                    </div>
                  )}
                </dl>
              </section>
            )}

            {!matnBor && book.izoh && (
              <section className="flex gap-3 rounded-xl border bg-card p-4 text-sm sm:p-5">
                <Info className="mt-0.5 size-4 shrink-0 text-zar" />
                <p className="leading-relaxed text-muted-foreground">{book.izoh}</p>
              </section>
            )}
          </div>
        </div>
      </article>

      <Sharhlar bookId={book.id} />

      <BookRow
        title={t("Shu muallifning boshqa kitoblari")}
        books={muallifKitoblari}
        href={`/katalog?muallif=${encodeURIComponent(book.muallif)}`}
      />
      <BookRow
        title={t("O'xshash kitoblar")}
        description={t("{janr} janridagi boshqa asarlar", { janr: book.janr })}
        books={oxshash}
        href={`/katalog?janr=${encodeURIComponent(book.janr)}`}
      />
    </div>
  )
}

/** Kitob haqidagi bitta ma'lumot qatori (belgi, nomi va qiymati), masalan "Yil: 1926" */
function Meta({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-card/60 p-3">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5 [&_svg]:text-zar">
        {icon} {label}
      </dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  )
}

