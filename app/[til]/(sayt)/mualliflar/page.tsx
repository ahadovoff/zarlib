import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Users } from "lucide-react"

import { BookCover } from "@/components/book-cover"
import { compareUz, getAllBooks, yilKaliti, type Book } from "@/lib/kitoblar-til"
import { tOl } from "@/lib/til/server"

/** Sahifa sarlavhasi va tavsifi (brauzer oynasi va qidiruv tizimlari uchun) */
export async function generateMetadata(): Promise<Metadata> {
  const t = await tOl()
  return {
    title: t("Mualliflar"),
    description: t("Kutubxonadagi barcha mualliflar va ularning asarlari."),
  }
}

type Muallif = { ism: string; kitoblar: Book[]; janrlar: string[] }

/** Ismning bosh harfi (o‘zbek alifbosidagi qo‘sh harflar bilan): "Sh", "Ch", "O‘", "G‘" */
function boshHarf(ism: string): string {
  const s = ism.trim()
  const ikki = s.slice(0, 2)
  if (/^(Sh|Ch|Ш|Ч)/.test(ikki)) return ikki.slice(0, 2)
  if (/^[OG][ʻ'‘’`]/.test(s)) return `${s[0]}‘`
  return s.charAt(0).toUpperCase()
}

/** Mualliflar sahifasi: alifbo bo‘yicha guruhlangan mualliflar, har birining kitoblari va katalogga havola */
export default async function MualliflarPage() {
  const [books, t] = await Promise.all([getAllBooks(), tOl()])

  // Kitoblarni muallif bo‘yicha yig‘amiz (har muallifning kitoblari yil tartibida)
  const xarita = new Map<string, Book[]>()
  for (const b of books) xarita.set(b.muallif, [...(xarita.get(b.muallif) ?? []), b])
  const mualliflar: Muallif[] = [...xarita]
    .map(([ism, kitoblar]) => ({
      ism,
      kitoblar: kitoblar.sort((a, b) => yilKaliti(a.yil) - yilKaliti(b.yil) || compareUz(a.nomi, b.nomi)),
      janrlar: [...new Set(kitoblar.map((k) => k.janr))],
    }))
    .sort((a, b) => compareUz(a.ism, b.ism))

  // Alifbo bo‘yicha guruhlar
  const guruhlar = new Map<string, Muallif[]>()
  for (const m of mualliflar) {
    const h = boshHarf(m.ism)
    guruhlar.set(h, [...(guruhlar.get(h) ?? []), m])
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-3 rounded-2xl border bg-card/90 p-6 backdrop-blur-sm">
        <p className="flex items-center gap-2 text-sm font-semibold tracking-widest text-zar uppercase">
          <Users className="size-4" /> {t("Mualliflar")}
        </p>
        <h1 className="font-heading text-3xl font-bold sm:text-4xl">{t("Kutubxonamiz mualliflari")}</h1>
        <p className="text-muted-foreground">
          {t("{m} muallif, {k} ta kitob — alifbo tartibida.", { m: mualliflar.length, k: books.length })}
        </p>
        {/* Harflar bo‘yicha tez o‘tish */}
        <nav aria-label={t("Alifbo")} className="flex flex-wrap gap-1.5 pt-1">
          {[...guruhlar.keys()].map((h) => (
            <a
              key={h}
              href={`#harf-${encodeURIComponent(h)}`}
              className="flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-semibold transition-colors hover:border-primary hover:bg-primary/15"
            >
              {h}
            </a>
          ))}
        </nav>
      </header>

      {[...guruhlar].map(([h, ro]) => (
        <section key={h} id={`harf-${encodeURIComponent(h)}`} aria-label={h} className="flex scroll-mt-24 flex-col gap-4">
          <h2 className="w-fit rounded-xl bg-card/90 px-4 py-1 font-heading text-3xl font-bold text-zar backdrop-blur-sm">{h}</h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {ro.map((m) => (
              <li key={m.ism} className="flex flex-col gap-4 rounded-2xl border bg-card/90 p-5 backdrop-blur-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-xl font-semibold">{m.ism}</h3>
                    <p className="text-sm text-muted-foreground">
                      {t("{n} ta kitob", { n: m.kitoblar.length })} · {m.janrlar.join(", ")}
                    </p>
                  </div>
                  <Link
                    href={`/katalog?muallif=${encodeURIComponent(m.ism)}`}
                    className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-zar hover:underline"
                  >
                    {t("Barchasi")} <ArrowRight className="size-4" />
                  </Link>
                </div>
                <ul className="flex gap-3 overflow-x-auto pb-1">
                  {m.kitoblar.slice(0, 6).map((k) => (
                    <li key={k.id} className="w-20 shrink-0">
                      <Link href={`/kitob/${k.id}`} title={k.nomi} className="group flex flex-col gap-1.5">
                        <BookCover book={k} sizes="80px" />
                        <span className="line-clamp-2 text-xs leading-snug group-hover:text-zar">{k.nomi}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
