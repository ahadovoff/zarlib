import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { Search, SearchX } from "lucide-react"

import { BookCover } from "@/components/book-cover"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { getAllBooks } from "@/lib/kitoblar-til"
import { matndanQidir, QIDIRUV_MAX, QIDIRUV_MIN } from "@/lib/qidiruv"
import { kitobMatniTil } from "@/lib/til"
import { tilOl, tOl } from "@/lib/til/server"

/** Sahifa sarlavhasi va tavsifi (brauzer oynasi va qidiruv tizimlari uchun) */
export async function generateMetadata(): Promise<Metadata> {
  const t = await tOl()
  return {
    title: t("Kitoblar matnidan qidirish"),
    description: t("ZARLIB kitoblari matni ichidan so'z yoki ibora qidiring."),
  }
}

type Props = PageProps<"/[til]/qidiruv">

/** To'liq matnli qidiruv sahifasi: so'rov maydoni va natijalar */
export default async function QidiruvPage({ searchParams }: Props) {
  const t = await tOl()
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-bold sm:text-4xl">{t("Kitoblar matnidan qidirish")}</h1>
        <p className="text-muted-foreground">{t("So'z yoki iborani yozing — u qaysi kitobning qaysi bobida uchrashini ko'rsatamiz.")}</p>
      </header>
      <Suspense fallback={<NatijaSkelet />}>
        <Natijalar searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

/** Kitoblar matnidan topilgan parchalar ro'yxati (kitob va bob bo'yicha guruhlangan) */
async function Natijalar({ searchParams }: Pick<Props, "searchParams">) {
  const t = await tOl()
  const til = await tilOl()
  const sp = await searchParams
  const xom = Array.isArray(sp.q) ? sp.q[0] : sp.q
  const q = (xom ?? "").trim().slice(0, QIDIRUV_MAX)

  const forma = (
    <form action="/qidiruv" method="get" role="search" className="flex gap-2">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          name="q"
          defaultValue={q}
          maxLength={QIDIRUV_MAX}
          minLength={QIDIRUV_MIN}
          required
          placeholder={t("Masalan: Kumush, Marg'ilon, vatan…")}
          aria-label={t("Kitoblar matnidan qidirish")}
          className="h-11 pl-9 text-base"
        />
      </div>
      <Button type="submit" className="h-11 px-5 text-base">
        {t("Qidirish")}
      </Button>
    </form>
  )

  if (q.length < QIDIRUV_MIN) {
    return (
      <>
        {forma}
        {q.length > 0 && <p className="text-sm text-muted-foreground">{t("Kamida {n} ta harf yozing.", { n: QIDIRUV_MIN })}</p>}
      </>
    )
  }

  const [{ natijalar, jami }, kitoblar] = await Promise.all([matndanQidir(q), getAllBooks()])
  const byId = new Map(kitoblar.map((b) => [b.id, b]))

  return (
    <>
      {forma}
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {jami > 0
          ? t("“{q}” {kitob} ta kitobda {n} marta uchradi.", { q, kitob: natijalar.length, n: jami })
          : t("“{q}” hech bir kitob matnida topilmadi.", { q })}
      </p>

      {natijalar.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-muted text-zar">
            <SearchX className="size-7" />
          </span>
          <p className="max-w-sm text-sm text-muted-foreground">
            {t("Boshqa so'z bilan qidirib ko'ring yoki so'zning qisqaroq qismini yozing.")}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-5">
          {natijalar.map((n) => {
            const kitob = byId.get(n.id)
            if (!kitob) return null
            const m = (s: string) => kitobMatniTil(til, kitob.matnTili, s)
            return (
              <li key={n.id} className="flex gap-4 rounded-2xl border bg-card/60 p-4">
                <Link href={`/kitob/${kitob.id}`} className="hidden w-20 shrink-0 sm:block" tabIndex={-1} aria-hidden="true">
                  <BookCover book={kitob} sizes="80px" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <div>
                      <Link href={`/kitob/${kitob.id}`} className="font-heading text-lg font-semibold hover:text-zar">
                        {kitob.nomi}
                      </Link>
                      <p className="text-sm text-muted-foreground">{kitob.muallif}</p>
                    </div>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                      {t("{n} marta", { n: n.soni })}
                    </span>
                  </div>
                  <ul className="flex flex-col gap-2">
                    {n.parchalar.map((p, i) => (
                      <li key={i}>
                        <Link
                          href={`/oqish/${kitob.id}?bob=${p.bob}`}
                          className="block rounded-lg border-l-2 border-primary/60 bg-background/60 px-3 py-2 text-sm leading-relaxed transition-colors hover:bg-muted"
                        >
                          <span className="mb-0.5 block text-xs font-medium text-zar">
                            {t("{n}-bob", { n: p.bob })}
                            {p.bobNomi && p.bobNomi !== `${p.bob}-bob` && ` · ${m(p.bobNomi)}`}
                          </span>
                          <span className="text-foreground/80">{m(p.oldin)}</span>
                          <mark className="rounded bg-primary/40 px-0.5 text-foreground">{m(p.topilgan)}</mark>
                          <span className="text-foreground/80">{m(p.keyin)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

/** Qidiruv natijalari yuklanayotganda ko'rinadigan skelet */
function NatijaSkelet() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-4 w-60" />
      <Skeleton className="h-36 w-full" />
      <Skeleton className="h-36 w-full" />
    </div>
  )
}
