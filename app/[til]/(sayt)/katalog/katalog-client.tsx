"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { SearchX, Search, TextSearch, X } from "lucide-react"

import { BookCard } from "@/components/book-card"
import { useT, useTil } from "@/components/til-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { type BookSummary, compareUz, normalize, yilKaliti } from "@/lib/kitob-utils"
import { kiril } from "@/lib/til/kiril"

const HAMMASI = "hammasi"

const HOLAT_ITEMS = [
  { value: HAMMASI, label: "Barcha holatlar" },
  { value: "matn", label: "To'liq matn bor" },
  { value: "mavjud", label: "Faqat tavsif" },
]

const TIL_ITEMS = [
  { value: HAMMASI, label: "Barcha tillar" },
  { value: "uz", label: "O'zbekcha" },
  { value: "jahon", label: "Jahon adabiyoti" },
  { value: "ru", label: "Ruscha (jahon adabiyoti)" },
  { value: "en", label: "Inglizcha (jahon adabiyoti)" },
]

const SARALASH_ITEMS = [
  { value: "nomi", label: "Nomi bo'yicha" },
  { value: "muallif", label: "Muallif bo'yicha" },
  { value: "yil", label: "Yil bo'yicha" },
]

type Saralash = "nomi" | "muallif" | "yil"

/** URL parametrini yangilaydi — sahifa qayta yuklanmaydi, tarixga yangi yozuv qo'shilmaydi */
function setParams(updates: Record<string, string | null>) {
  const params = new URLSearchParams(window.location.search)
  for (const [key, value] of Object.entries(updates)) {
    if (value) params.set(key, value)
    else params.delete(key)
  }
  const qs = params.toString()
  window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname)
}

/** Katalog: qidiruv maydoni, filtrlar (janr, muallif, holat, til), saralash va kitoblar to'ri; filtrlar manzilda (URL) saqlanadi */
export function KatalogClient({ books, janrlar, mualliflar }: { books: BookSummary[]; janrlar: string[]; mualliflar: string[] }) {
  const searchParams = useSearchParams()
  const t = useT()
  const til = useTil()
  const janr = searchParams.get("janr") ?? ""
  const muallif = searchParams.get("muallif") ?? ""
  const holatParam = searchParams.get("holat")
  const holat = holatParam === "matn" || holatParam === "mavjud" ? holatParam : ""
  const tilParam = searchParams.get("tili")
  const kitobTili = tilParam === "uz" || tilParam === "ru" || tilParam === "en" || tilParam === "jahon" ? tilParam : ""
  const saralashParam = searchParams.get("saralash")
  const saralash: Saralash = saralashParam === "muallif" || saralashParam === "yil" ? saralashParam : "nomi"

  // Qidiruv maydoni mahalliy holatda (har harfda tez javob), URL ga ham yoziladi
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "")

  // Tashqaridan kelgan o'zgarish (masalan, bosh sahifadan yangi qidiruv) bo'lsa — sinxronlash.
  // window.location bilan solishtiramiz: u har doim eng so'nggi qiymatni ko'rsatadi.
  useEffect(() => {
    const urlQ = new URLSearchParams(window.location.search).get("q") ?? ""
    // eslint-disable-next-line react-hooks/set-state-in-effect -- URL bilan sinxronlash
    setQuery((cur) => (cur === urlQ ? cur : urlQ))
  }, [searchParams])

  const janrItems = useMemo(
    () => [{ value: HAMMASI, label: t("Barcha janrlar") }, ...janrlar.map((j) => ({ value: j, label: j }))],
    [janrlar, t]
  )
  const muallifItems = useMemo(
    () => [{ value: HAMMASI, label: t("Barcha mualliflar") }, ...mualliflar.map((m) => ({ value: m, label: m }))],
    [mualliflar, t]
  )

  const holatItems = useMemo(() => HOLAT_ITEMS.map((i) => ({ ...i, label: t(i.label) })), [t])
  const tilItems = useMemo(() => TIL_ITEMS.map((i) => ({ ...i, label: t(i.label) })), [t])
  const saralashItems = useMemo(() => SARALASH_ITEMS.map((i) => ({ ...i, label: t(i.label) })), [t])

  const natija = useMemo(() => {
    // Kirillda lotincha yozilgan so'rov ham topilsin ("otkan" → "ўткан")
    const sozlar = normalize(til === "kr" ? kiril(query) : query)
      .split(" ")
      .filter(Boolean)
    const filtered = books.filter((b) => {
      if (janr && b.janr !== janr) return false
      if (muallif && b.muallif !== muallif) return false
      if (holat && b.holat !== holat) return false
      if (kitobTili === "jahon" ? !b.matnTili : kitobTili && (b.matnTili ?? "uz") !== kitobTili) return false
      if (sozlar.length > 0) {
        const matn = normalize(`${b.nomi} ${b.muallif}`)
        if (!sozlar.every((s) => matn.includes(s))) return false
      }
      return true
    })
    return filtered.sort((a, b) => {
      if (saralash === "muallif") return compareUz(a.muallif, b.muallif) || compareUz(a.nomi, b.nomi)
      if (saralash === "yil") return yilKaliti(a.yil) - yilKaliti(b.yil) || compareUz(a.nomi, b.nomi)
      return compareUz(a.nomi, b.nomi)
    })
  }, [books, query, janr, muallif, holat, kitobTili, saralash, til])

  const filtrBor = Boolean(query || janr || muallif || holat || kitobTili)

  /** Barcha filtrlarni va qidiruvni tozalaydi */
  function tozalash() {
    setQuery("")
    setParams({ q: null, janr: null, muallif: null, holat: null, tili: null })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setParams({ q: e.target.value.trim() ? e.target.value : null })
            }}
            placeholder={t("Kitob yoki muallif nomi…")}
            aria-label={t("Kitob yoki muallif nomi bo'yicha qidirish")}
            className="h-11 pl-9 text-base"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
          <FilterSelect
            label={t("Janr")}
            items={janrItems}
            value={janr || HAMMASI}
            onChange={(v) => setParams({ janr: v === HAMMASI ? null : v })}
          />
          <FilterSelect
            label={t("Muallif")}
            items={muallifItems}
            value={muallif || HAMMASI}
            onChange={(v) => setParams({ muallif: v === HAMMASI ? null : v })}
          />
          <FilterSelect
            label={t("Holat")}
            items={holatItems}
            value={holat || HAMMASI}
            onChange={(v) => setParams({ holat: v === HAMMASI ? null : v })}
          />
          <FilterSelect
            label={t("Kitob tili")}
            items={tilItems}
            value={kitobTili || HAMMASI}
            onChange={(v) => setParams({ tili: v === HAMMASI ? null : v })}
          />
          <FilterSelect
            label={t("Saralash")}
            items={saralashItems}
            value={saralash}
            onChange={(v) => setParams({ saralash: v === "nomi" ? null : v })}
          />
        </div>

        <div className="flex min-h-8 items-center justify-between gap-2 text-sm text-muted-foreground">
          <p aria-live="polite" className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {t("{n} ta kitob topildi", { n: natija.length })}
            {query.trim().length >= 3 && (
              <Link
                href={`/qidiruv?q=${encodeURIComponent(query.trim())}`}
                className="inline-flex items-center gap-1 text-zar hover:underline"
              >
                <TextSearch className="size-3.5" /> {t("“{q}” ni kitoblar matnidan qidirish", { q: query.trim() })}
              </Link>
            )}
          </p>
          {filtrBor && (
            <Button variant="ghost" size="sm" onClick={tozalash}>
              <X /> {t("Filtrlarni tozalash")}
            </Button>
          )}
        </div>
      </div>

      {natija.length > 0 ? (
        <ul className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {natija.map((book) => (
            <li key={book.id}>
              <BookCard book={book} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-muted text-zar">
            <SearchX className="size-7" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="font-heading text-xl font-semibold">{t("Topilmadi")}</h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              {t("So'rovingizga mos kitob topilmadi. Boshqa so'z bilan qidirib ko'ring yoki filtrlarni tozalang.")}
            </p>
          </div>
          <Button variant="outline" onClick={tozalash}>
            {t("Filtrlarni tozalash")}
          </Button>
        </div>
      )}
    </div>
  )
}

/** Bitta filtr ochiladigan ro'yxati (sarlavha bilan) */
function FilterSelect({
  label,
  items,
  value,
  onChange,
}: {
  label: string
  items: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <Select items={items} value={value} onValueChange={(v) => onChange(typeof v === "string" ? v : HAMMASI)}>
      <SelectTrigger aria-label={label} className="h-9 w-full min-w-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="max-h-72">
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
