"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Bookmark, BookmarkCheck, BookmarkPlus, LogIn, Quote, Trash2 } from "lucide-react"

import { useT } from "@/components/til-provider"
import { buttonVariants } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { belgiHavolasi, type Belgi } from "@/lib/belgilar-shared"
import { cn } from "@/lib/utils"

import { belgiOchir, belgiSaqla, korinibTurganXatboshi, useBelgilar, xatboshigaOt } from "./belgilar-store"
import { useReader } from "./reader-context"

/** Yuqori paneldagi xatcho'p tugmasi va "Xatcho'plar va iqtiboslar" paneli */
export function BelgilarPanel({ bookId }: { bookId: string }) {
  const t = useT()
  const router = useRouter()
  const { bob } = useReader()
  const holat = useBelgilar(bookId)
  const [ochiq, setOchiq] = useState(false)
  const [xabar, setXabar] = useState("")
  const [band, setBand] = useState(false)

  const xatchoplar = holat.belgilar.filter((b) => b.tur === "xatchop")
  const iqtiboslar = holat.belgilar.filter((b) => b.tur === "iqtibos")
  const shuBobda = xatchoplar.some((b) => b.bob === bob)

  /** Ekranda ko'rinib turgan xatboshiga xatcho'p qo'yadi */
  async function joyniBelgila() {
    const x = korinibTurganXatboshi()
    if (!x || bob < 1) return setXabar(t("Bu joyni belgilab bo'lmadi."))
    setBand(true)
    const r = await belgiSaqla(bookId, { tur: "xatchop", bob, blok: x.blok, matn: x.matn.slice(0, 220) })
    setBand(false)
    setXabar(r.ok ? t("Xatcho'p qo'yildi") : t(r.error))
  }

  /** Belgiga o'tadi: shu bobda bo'lsa — aylantiradi, boshqa bobda bo'lsa — o'sha bobni ochadi */
  function ot(b: Belgi) {
    setOchiq(false)
    if (b.bob === bob) xatboshigaOt(b.blok)
    else router.push(belgiHavolasi(b), { scroll: false })
  }

  const Belgisi = shuBobda ? BookmarkCheck : Bookmark

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setXabar("")
          setOchiq(true)
        }}
        aria-label={t("Xatcho'plar va iqtiboslar")}
        title={t("Xatcho'plar va iqtiboslar")}
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg sm:size-11 text-[var(--r-muted)] transition-colors hover:bg-[var(--r-accent-soft)] hover:text-[var(--r-text)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          shuBobda && "text-[var(--r-accent)]"
        )}
      >
        <Belgisi className="size-5" />
      </button>

      <Sheet open={ochiq} onOpenChange={setOchiq}>
        <SheetContent side="right" className="w-[90vw] max-w-sm gap-0 font-sans">
          <SheetHeader className="border-b pt-5">
            <SheetTitle className="font-heading text-lg">{t("Xatcho'plar va iqtiboslar")}</SheetTitle>
            <SheetDescription>{t("Belgilangan joylar va saqlangan parchalar hisobingizda saqlanadi.")}</SheetDescription>
          </SheetHeader>

          {!holat.yuklandi ? (
            <div className="flex flex-col gap-2 p-4">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : !holat.user ? (
            <div className="flex flex-col items-start gap-3 p-4 text-sm">
              <p>{t("Xatcho'p qo'yish va iqtibos saqlash uchun kiring.")}</p>
              <Link
                href={`/kirish?keyin=${encodeURIComponent(`/oqish/${bookId}?bob=${bob || 1}`)}`}
                className={buttonVariants({ size: "sm", className: "h-9 px-3" })}
              >
                <LogIn /> {t("Kirish")}
              </Link>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex flex-col gap-2 border-b p-4">
                <button
                  type="button"
                  disabled={band}
                  onClick={() => void joyniBelgila()}
                  className={buttonVariants({ className: "h-11 w-full gap-2" })}
                >
                  <BookmarkPlus className="size-4" /> {t("Shu joyga xatcho'p qo'yish")}
                </button>
                {xabar && (
                  <p role="status" className="text-center text-xs text-muted-foreground">
                    {xabar}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {t("Iqtibos saqlash uchun matndan parcha belgilang va «Iqtibos» tugmasini bosing.")}
                </p>
              </div>

              <div className="flex-1 overflow-y-auto p-2">
                {holat.belgilar.length === 0 ? (
                  <p className="px-3 py-8 text-center text-sm text-muted-foreground">{t("Bu kitobda hali xatcho'p yoki iqtibos yo'q.")}</p>
                ) : (
                  <>
                    <Bolim sarlavha={t("Xatcho'plar")} belgilar={xatchoplar} joriyBob={bob} ot={ot} bookId={bookId} />
                    <Bolim sarlavha={t("Iqtiboslar")} belgilar={iqtiboslar} joriyBob={bob} ot={ot} bookId={bookId} />
                  </>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}

/** Paneldagi bitta bo'lim (xatcho'plar yoki iqtiboslar ro'yxati, o'chirish tugmasi bilan) */
function Bolim({
  sarlavha,
  belgilar,
  joriyBob,
  ot,
  bookId,
}: {
  sarlavha: string
  belgilar: Belgi[]
  joriyBob: number
  ot: (b: Belgi) => void
  bookId: string
}) {
  const t = useT()
  if (belgilar.length === 0) return null
  return (
    <section className="mb-3">
      <h3 className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {sarlavha} · {belgilar.length}
      </h3>
      <ul className="flex flex-col">
        {belgilar.map((b) => (
          <li key={b.id} className="group flex items-start gap-1 rounded-lg hover:bg-muted">
            <button type="button" onClick={() => ot(b)} className="flex min-w-0 flex-1 gap-2.5 px-3 py-2.5 text-left">
              {b.tur === "iqtibos" ? (
                <Quote className="mt-0.5 size-4 shrink-0 text-zar" />
              ) : (
                <Bookmark className="mt-0.5 size-4 shrink-0 text-zar" />
              )}
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className={cn("text-xs text-muted-foreground", b.bob === joriyBob && "font-semibold text-zar")}>
                  {t("{n}-bob", { n: b.bob })}
                </span>
                <span className={cn("line-clamp-3 text-sm leading-snug", b.tur === "iqtibos" && "italic")}>
                  {b.tur === "iqtibos" ? `«${b.matn}»` : b.matn}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => void belgiOchir(bookId, b.id)}
              aria-label={t("O'chirish")}
              title={t("O'chirish")}
              className="m-1 flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-70 hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
