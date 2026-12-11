import Form from "next/form"
import Link from "next/link"
import { BookOpen, Feather, Library, Search, Sparkles } from "lucide-react"

import { BookCover } from "@/components/book-cover"
import { BookRow } from "@/components/book-row"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Intro } from "@/components/intro"
import {
  getAllBooks,
  getJanrlar,
  getJanrSonlari,
  getStatistika,
  tavsiyaEtamiz,
  toSummary,
  yangiQoshilganlar,
} from "@/lib/kitoblar-til"
import { tOl } from "@/lib/til/server"

export default async function HomePage() {
  const [all, yangiR, tavsiyaR, janrlar, janrSonlari, statistika] = await Promise.all([
    getAllBooks(),
    yangiQoshilganlar(12),
    tavsiyaEtamiz(12),
    getJanrlar(),
    getJanrSonlari(),
    getStatistika(),
  ])
  const t = await tOl()
  const yangi = yangiR.map(toSummary)
  const tavsiya = tavsiyaR.map(toSummary)
  const vitrina = ["otkan-kunlar", "kecha-va-kunduz", "navoiy-gazallar"]
    .map((id) => all.find((b) => b.id === id))
    .filter((b) => b !== undefined)

  return (
    <>
      <Intro />
      {/* ===== Hero ===== */}
      <section className="relative overflow-hidden border-b">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgb(212_162_76/0.18),transparent_60%)]"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col gap-6">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium text-zar">
              <Sparkles className="size-3.5" /> {t("Bepul, hamma uchun")}
            </span>
            <h1 className="font-heading text-4xl leading-[1.1] font-bold text-balance sm:text-5xl lg:text-6xl">
              {t("O'zbek adabiyoti")} <span className="text-zar">{t("onlayn kutubxonasi")}</span>
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              {t("Zar kabi qimmatli kitoblar, bir joyda.")}
            </p>

            <Form action="/katalog" role="search" className="flex w-full max-w-xl gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  name="q"
                  type="search"
                  placeholder={t("Kitob yoki muallif nomi…")}
                  aria-label={t("Kitob yoki muallif nomi")}
                  className="h-11 pl-9 text-base"
                />
              </div>
              <Button type="submit" className="h-11 px-5">
                {t("Qidirish")}
              </Button>
            </Form>

            <dl className="grid max-w-md grid-cols-3 gap-4 pt-2">
              <Stat icon={<BookOpen />} value={statistika.kitoblar} label={t("kitob")} />
              <Stat icon={<Feather />} value={statistika.mualliflar} label={t("muallif")} />
              <Stat icon={<Library />} value={statistika.janrlar} label={t("janr")} />
            </dl>
          </div>

          {/* Muqovalar vitrinasi */}
          <div aria-hidden="true" className="relative mx-auto hidden h-80 w-full max-w-sm sm:block">
            {vitrina.map((b, i) => (
              <div
                key={b.id}
                className="absolute top-1/2 left-1/2 w-40"
                style={{
                  transform: `translate(-50%, -50%) translateX(${(i - 1) * 105}px) rotate(${(i - 1) * 8}deg) scale(${i === 1 ? 1.1 : 0.95})`,
                  zIndex: i === 1 ? 2 : 1,
                }}
              >
                <BookCover book={b} priority sizes="160px" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-12 sm:px-6">
        <BookRow
          title={t("Yangi qo'shilganlar")}
          description={t("Kutubxonaga yaqinda qo'shilgan asarlar")}
          books={yangi}
          href="/katalog"
        />
        <BookRow
          title={t("Tavsiya etamiz")}
          description={t("O'zbek adabiyotining o'qilishi shart bo'lgan durdonalari")}
          books={tavsiya}
          href="/katalog?holat=matn"
        />

        {/* ===== Janrlar ===== */}
        <section className="flex flex-col gap-4">
          <h2 className="font-heading text-2xl font-bold sm:text-3xl">{t("Janrlar")}</h2>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {janrlar.map((janr) => (
              <li key={janr}>
                <Link
                  href={`/katalog?janr=${encodeURIComponent(janr)}`}
                  className="flex items-center justify-between gap-2 rounded-xl border bg-card px-4 py-3 text-sm font-medium transition-colors hover:border-primary/60 hover:text-zar"
                >
                  <span className="truncate">{janr}</span>
                  <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    {janrSonlari[janr]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-card/60 p-3">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5 [&_svg]:text-zar">
        {icon} {label}
      </dt>
      <dd className="font-heading text-2xl font-bold">{value}</dd>
    </div>
  )
}
