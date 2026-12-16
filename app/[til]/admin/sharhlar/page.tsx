import Form from "next/form"
import Link from "next/link"
import { Search, Star } from "lucide-react"

import { BloklashTugmasi, SharhOchirTugmasi } from "@/components/admin/admin-tugmalar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { requireAdminPage } from "@/lib/admin"
import { isAdminEmail } from "@/lib/admin-emails"
import { normalize } from "@/lib/kitob-utils"
import { getAllBooks } from "@/lib/kitoblar"
import { barchaSharhlar } from "@/lib/sharhlar"
import { cn } from "@/lib/utils"

export const metadata = { title: "Sharhlar" }

const sanaVaqt = new Intl.DateTimeFormat("uz-UZ", {
  timeZone: "Asia/Tashkent",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

const BAHOLAR = ["", "5", "4", "3", "2", "1"]

/** Admin: barcha baho va sharhlar ro'yxati (o'chirish imkoniyati bilan) */
export default async function AdminSharhlarPage({ searchParams }: PageProps<"/[til]/admin/sharhlar">) {
  const admin = await requireAdminPage()
  const sp = await searchParams
  const bir = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? ""
  const q = bir(sp.q)
  const baho = BAHOLAR.includes(bir(sp.baho)) ? bir(sp.baho) : ""
  const faqatMatnli = bir(sp.matnli) === "1"

  const [hammasi, kitoblar] = await Promise.all([barchaSharhlar(), getAllBooks()])
  const kitobNomi = new Map(kitoblar.map((k) => [k.id, k.nomi]))
  const nq = normalize(q)
  const royxat = hammasi.filter(
    (s) =>
      (!baho || s.baho === Number(baho)) &&
      (!faqatMatnli || s.matn) &&
      (!nq || normalize(`${s.ism} ${s.email} ${kitobNomi.get(s.bookId) ?? s.bookId} ${s.matn ?? ""}`).includes(nq))
  )
  const ortacha = hammasi.length ? hammasi.reduce((n, s) => n + s.baho, 0) / hammasi.length : 0

  return (
    <>
      <div>
        <h1 className="font-heading text-3xl font-bold">Baho va sharhlar</h1>
        <p className="text-sm text-muted-foreground">
          Jami {hammasi.length} ta baho, shundan {hammasi.filter((s) => s.matn).length} tasida sharh bor. O&apos;rtacha baho:{" "}
          {ortacha.toFixed(1)}.
        </p>
      </div>

      <Form action="/admin/sharhlar" role="search" className="flex flex-wrap gap-2">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Ism, pochta, kitob yoki sharh matni…"
            aria-label="Sharhlarni qidirish"
            className="h-10 w-full rounded-lg border bg-background pr-3 pl-9 text-sm"
          />
        </div>
        <select name="baho" defaultValue={baho} aria-label="Baho" className="h-10 rounded-lg border bg-background px-3 text-sm">
          <option value="">Barcha baholar</option>
          {BAHOLAR.slice(1).map((b) => (
            <option key={b} value={b}>
              {b} yulduz
            </option>
          ))}
        </select>
        <label className="flex h-10 items-center gap-2 rounded-lg border px-3 text-sm">
          <input type="checkbox" name="matnli" value="1" defaultChecked={faqatMatnli} /> Faqat sharhlilar
        </label>
        <Button type="submit" className="h-10 px-4">
          Ko&apos;rsatish
        </Button>
      </Form>

      {(q || baho || faqatMatnli) && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {royxat.length} ta natija ·{" "}
          <Link href="/admin/sharhlar" className="text-zar hover:underline">
            Filtrni tozalash
          </Link>
        </p>
      )}

      {royxat.length === 0 ? (
        <p className="rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
          {hammasi.length ? "Hech narsa topilmadi" : "Hozircha hech kim baho qo'ymagan"}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {royxat.map((s) => (
            <li
              key={`${s.userId}-${s.bookId}`}
              className={cn("flex flex-col gap-2 rounded-xl border bg-card p-4", s.bloklangan && "opacity-60")}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {s.ism}
                    {s.bloklangan && <Badge variant="destructive">Bloklangan</Badge>}
                  </p>
                  <p className="text-sm break-all text-muted-foreground">{s.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <SharhOchirTugmasi userId={s.userId} bookId={s.bookId} />
                  {s.userId !== admin.id && !isAdminEmail(s.email) && (
                    <BloklashTugmasi userId={s.userId} ism={s.ism} bloklangan={s.bloklangan} />
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <Link href={`/kitob/${s.bookId}`} className="font-medium text-zar hover:underline">
                  {kitobNomi.get(s.bookId) ?? s.bookId}
                </Link>
                <span className="inline-flex gap-0.5" aria-label={`${s.baho} yulduz`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={cn("size-3.5", n <= s.baho ? "fill-primary text-primary" : "text-muted-foreground/40")} />
                  ))}
                </span>
                <span className="text-xs text-muted-foreground">{sanaVaqt.format(s.sana)}</span>
              </div>
              {s.matn ? (
                <p className="text-sm leading-relaxed whitespace-pre-line">{s.matn}</p>
              ) : (
                <p className="text-xs text-muted-foreground italic">Faqat baho qo&apos;yilgan, sharh yozilmagan</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
