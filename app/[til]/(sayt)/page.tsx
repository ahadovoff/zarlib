import Form from "next/form"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowRight, Search, Sparkles } from "lucide-react"

import { BookCover } from "@/components/book-cover"
import { BookRow } from "@/components/book-row"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Intro } from "@/components/intro"
import { SizUchun } from "@/components/siz-uchun"
import { getAllBooks, getJanrlar, getJanrSonlari, getStatistika, tavsiyaEtamiz, toSummary, yangiQoshilganlar } from "@/lib/kitoblar-til"
import { tOl } from "@/lib/til/server"

/** Bosh sahifa: qidiruv, kun kitobi, janrlar, shaxsiy tavsiyalar, yangi va jahon adabiyoti javonlari */
export default async function HomePage() {
  const [all, yangiR, tavsiyaR, janrlar, janrSonlari, statistika] = await Promise.all([
    getAllBooks(),
    yangiQoshilganlar(60),
    tavsiyaEtamiz(60),
    getJanrlar(),
    getJanrSonlari(),
    getStatistika(),
  ])
  const t = await tOl()
  // O'zbek adabiyoti va jahon adabiyoti alohida javonlarda
  const ozbek = (b: { matnTili?: string }) => !b.matnTili
  const yangi = yangiR.filter(ozbek).slice(0, 12).map(toSummary)
  const tavsiya = tavsiyaR.filter(ozbek).slice(0, 12).map(toSummary)
  const jahon = all
    .filter((b) => b.matnTili)
    .slice(0, 16)
    .map(toSummary)
  // Ajratib ko'rsatiladigan asar: tavsiyalar ro'yxatining birinchisi
  const kunning = tavsiyaR.find(ozbek) ?? all[0]
  // Eng ko'p kitobli janrlar — bento kartochkasida
  const topJanrlar = [...janrlar].sort((x, y) => (janrSonlari[y] ?? 0) - (janrSonlari[x] ?? 0)).slice(0, 8)

  return (
    <>
      <Intro />
      {/* ===== Bento: bosh kartochka, kunning asari, janrlar ===== */}
      <section className="mx-auto grid w-full max-w-6xl gap-4 px-4 pt-6 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="flex min-h-80 flex-col justify-between gap-8 rounded-3xl bg-foreground p-7 text-background sm:col-span-2 sm:p-9">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-background/65">
            <Sparkles className="size-4 text-primary" aria-hidden="true" />
            {t("Bepul, hamma uchun")} · {statistika.kitoblar} {t("kitob")} · {statistika.mualliflar} {t("muallif")} · {statistika.janrlar}{" "}
            {t("janr")}
          </p>
          <div className="flex flex-col gap-5">
            <h1 className="font-heading text-4xl leading-[1.05] font-bold text-balance sm:text-5xl">
              {t("O'zbek adabiyoti")} <span className="text-primary">{t("onlayn kutubxonasi")}</span>
            </h1>
            <Form action="/katalog" role="search" className="flex w-full gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-background/55" />
                <Input
                  name="q"
                  type="search"
                  placeholder={t("Kitob yoki muallif nomi…")}
                  aria-label={t("Kitob yoki muallif nomi")}
                  className="h-12 rounded-full border-background/20 bg-background/10 pl-10 text-base text-background placeholder:text-background/55 dark:bg-background/10"
                />
              </div>
              <Button type="submit" className="h-12 rounded-full px-6">
                {t("Qidirish")}
              </Button>
            </Form>
          </div>
        </div>

        <Link
          href={`/kitob/${kunning.id}`}
          className="group flex min-h-80 flex-col justify-between gap-6 rounded-3xl bg-primary p-7 text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="text-sm font-semibold">{t("Tavsiya etamiz")}</span>
          <div className="w-24 transition-transform group-hover:-rotate-3">
            <BookCover book={kunning} priority sizes="96px" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-heading text-2xl leading-tight font-bold">{kunning.nomi}</span>
            <span className="text-sm opacity-80">{kunning.muallif}</span>
            <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold">
              {t("Batafsil")} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </div>
        </Link>

        <div className="flex flex-col gap-4 rounded-3xl bg-muted p-7">
          <h2 className="text-sm font-semibold text-muted-foreground">{t("Janrlar")}</h2>
          <ul className="flex flex-wrap gap-2">
            {topJanrlar.map((janr) => (
              <li key={janr}>
                <Link
                  href={`/katalog?janr=${encodeURIComponent(janr)}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-2 text-sm font-medium transition-colors outline-none hover:bg-foreground hover:text-background focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {janr}
                  <span className="text-xs opacity-60">{janrSonlari[janr]}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/katalog" className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-zar hover:underline">
            {t("Barcha janrlar")} <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-14 sm:px-6">
        {/* Kirgan foydalanuvchiga o'qish tarixiga qarab tavsiyalar */}
        <Suspense fallback={null}>
          <SizUchun />
        </Suspense>
        <BookRow title={t("Yangi qo'shilganlar")} description={t("Kutubxonaga yaqinda qo'shilgan asarlar")} books={yangi} href="/katalog" />
        <BookRow
          title={t("Tavsiya etamiz")}
          description={t("O'zbek adabiyotining o'qilishi shart bo'lgan durdonalari")}
          books={tavsiya}
          href="/katalog?holat=matn"
        />
        <BookRow
          title={t("Jahon adabiyoti")}
          description={t("Dunyo klassikasi asl tilida — ingliz va rus tillarida, to'liq matni bilan")}
          books={jahon}
          href="/katalog?tili=jahon"
        />
      </div>
    </>
  )
}
