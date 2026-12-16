import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { BookCheck, BookMarked, BookOpen, LibraryBig } from "lucide-react"

import { BookCard } from "@/components/book-card"
import { SizUchun } from "@/components/siz-uchun"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getAllBooks, toSummary, type BookSummary } from "@/lib/kitoblar-til"
import { getSavedList } from "@/lib/library"
import { buYilOqilgan, getMaqsad, joriyYil } from "@/lib/maqsad"
import { getProgressMap } from "@/lib/progress"
import { SAVED_STATUSES, STATUS_LABEL, type SavedStatus } from "@/lib/library-shared"
import { getCurrentUser } from "@/lib/session"
import { tOl } from "@/lib/til/server"

import { MeningBelgilarim } from "./belgilarim"
import { LibraryTabs } from "./library-tabs"
import { MaqsadKarta } from "./maqsad-karta"

/** Sahifa sarlavhasi (qidiruv tizimlari bu sahifani indekslamaydi) */
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await tOl())("Mening kutubxonam"), robots: { index: false } }
}

/** "Mening kutubxonam" sahifasi: sessiya tekshirilguncha skelet ko'rsatiladi */
export default function MeningKutubxonamPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6">
      {/* Sessiya bazadan tekshirilmaguncha skelet ko'rsatiladi */}
      <Suspense fallback={<LibrarySkeleton />}>
        <Library />
      </Suspense>
    </div>
  )
}

/** Foydalanuvchi kutubxonasi: statistika, yillik maqsad, kitoblar (holat bo'yicha), xatcho'plar va tavsiyalar */
async function Library() {
  const user = await getCurrentUser()
  if (!user) redirect("/kirish?keyin=/mening-kutubxonam")
  const t = await tOl()

  const { yil, boshi } = joriyYil()
  const [rows, progress, maqsad, oqilganBuYil] = await Promise.all([
    getSavedList(user.id),
    getProgressMap(user.id),
    getMaqsad(user.id, yil),
    buYilOqilgan(user.id, boshi),
  ])
  const byStatus: Record<SavedStatus, BookSummary[]> = { oqilmoqda: [], oqildi: [], rejada: [] }
  const byId = new Map((await getAllBooks()).map((b) => [b.id, b]))
  for (const row of rows) {
    const book = byId.get(row.book_id)
    if (book) byStatus[row.status].push(toSummary(book))
  }
  const jami = SAVED_STATUSES.reduce((n, s) => n + byStatus[s].length, 0)

  return (
    <>
      <header className="flex flex-col gap-2">
        <p className="text-sm font-semibold tracking-widest text-zar uppercase">{t("Mening kutubxonam")}</p>
        <h1 className="font-heading text-3xl font-bold sm:text-4xl">{t("Salom, {ism}!", { ism: user.name })}</h1>
      </header>

      <dl className="grid grid-cols-3 gap-3 sm:max-w-xl">
        <Stat icon={<LibraryBig />} label={t("Jami saqlangan")} value={jami} />
        <Stat icon={<BookCheck />} label={t("O'qilgan")} value={byStatus.oqildi.length} />
        <Stat icon={<BookOpen />} label={t("O'qilmoqda")} value={byStatus.oqilmoqda.length} />
      </dl>

      <MaqsadKarta yil={yil} oqilgan={oqilganBuYil} boshlangich={maqsad} />

      {jami === 0 ? (
        <EmptyState />
      ) : (
        <LibraryTabs
          tabs={SAVED_STATUSES.map((status) => ({
            value: status,
            label: t(STATUS_LABEL[status]),
            count: byStatus[status].length,
            content:
              byStatus[status].length > 0 ? (
                <ul className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {byStatus[status].map((book) => (
                    <li key={book.id}>
                      <BookCard book={book} progress={progress[book.id]?.umumiy} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
                  {t("“{bolim}” bo'limida hali kitob yo'q.", { bolim: t(STATUS_LABEL[status]) })}
                </p>
              ),
          }))}
        />
      )}

      <Suspense fallback={null}>
        <MeningBelgilarim userId={user.id} />
      </Suspense>

      <Suspense fallback={null}>
        <SizUchun />
      </Suspense>
    </>
  )
}

/** Kutubxonada hali kitob bo'lmaganda ko'rinadigan taklif (katalogga o'tish) */
async function EmptyState() {
  const t = await tOl()
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-muted text-zar">
        <BookMarked className="size-7" />
      </span>
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-xl font-semibold">{t("Hali kitob qo'shmadingiz")}</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          {t("Katalogdan kitob tanlang va kitob sahifasidagi “Kutubxonamga qo'shish” tugmasini bosing.")}
        </p>
      </div>
      <Link href="/katalog" className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>
        {t("Katalogga o'tish")}
      </Link>
    </div>
  )
}

/** Bitta statistika kartochkasi (belgi, nomi va soni) */
function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-card/60 p-3">
      <dt className="flex items-start gap-1.5 text-xs leading-tight text-muted-foreground [&_svg]:mt-px [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-zar">
        {icon} <span>{label}</span>
      </dt>
      <dd className="font-heading text-2xl font-bold">{value}</dd>
    </div>
  )
}

/** Kutubxona yuklanayotganda ko'rinadigan skelet */
function LibrarySkeleton() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-10 w-64" />
      </div>
      <div className="grid grid-cols-3 gap-3 sm:max-w-xl">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
      <Skeleton className="h-10 w-full max-w-md" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="aspect-[2/3] w-full" />
        ))}
      </div>
    </div>
  )
}
