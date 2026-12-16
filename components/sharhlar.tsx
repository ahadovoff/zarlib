"use client"

import Link from "next/link"
import { useCallback, useEffect, useState, useTransition } from "react"
import { Loader2, MessageSquare, Star, Trash2 } from "lucide-react"

import { sharhlarniOl, sharhniOchir, sharhSaqla, type SharhlarJavobi } from "@/app/actions/sharh"
import { useT, useTil } from "@/components/til-provider"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { INTL_LOCALE } from "@/lib/til"
import { cn } from "@/lib/utils"

const MAX = 1500

/** 1–5 yulduzcha bilan baho ko'rinishi */
function Yulduzlar({ baho, olcham = "size-4" }: { baho: number; olcham?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn(olcham, n <= Math.round(baho) ? "fill-primary text-primary" : "text-muted-foreground/40")} />
      ))}
    </span>
  )
}

/** Kitob sahifasidagi "Baho va sharhlar" bo'limi. Ma'lumot sahifa ochilgach olinadi (sahifa statik qoladi). */
export function Sharhlar({ bookId }: { bookId: string }) {
  const t = useT()
  const til = useTil()
  const [data, setData] = useState<SharhlarJavobi | null>(null)
  const [yuklandi, setYuklandi] = useState(false)

  const yangila = useCallback(async () => {
    setData(await sharhlarniOl(bookId))
    setYuklandi(true)
  }, [bookId])

  useEffect(() => {
    let bekor = false
    sharhlarniOl(bookId).then((d) => {
      if (bekor) return
      setData(d)
      setYuklandi(true)
    })
    return () => {
      bekor = true
    }
  }, [bookId])

  const sanaFormat = new Intl.DateTimeFormat(INTL_LOCALE[til], { day: "2-digit", month: "2-digit", year: "numeric" })

  return (
    <section aria-labelledby="sharhlar-sarlavha" className="flex flex-col gap-5">
      <h2 id="sharhlar-sarlavha" className="flex items-center gap-2 font-heading text-xl font-semibold">
        <MessageSquare className="size-5 text-zar" /> {t("Baho va sharhlar")}
      </h2>

      {!yuklandi || !data ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-20 w-full max-w-md" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <>
          <Umumiy data={data} />
          {data.kirgan ? (
            <SharhForma bookId={bookId} mening={data.mening} onSaved={yangila} />
          ) : (
            <p className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
              {t("Baho qo'yish va sharh yozish uchun tizimga kiring.")}
              <Link
                href={`/kirish?keyin=${encodeURIComponent(`/kitob/${bookId}`)}`}
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                {t("Kirish")}
              </Link>
            </p>
          )}

          {data.sharhlar.some((s) => s.matn) && (
            <ul className="flex flex-col gap-3">
              {data.sharhlar
                .filter((s) => s.matn)
                .map((s, i) => (
                  <li key={i} className="flex flex-col gap-2 rounded-xl border bg-card/60 p-4">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="font-semibold">{s.ism}</span>
                      {s.meniki && <span className="rounded-full bg-muted px-2 text-xs text-muted-foreground">{t("Siz")}</span>}
                      <Yulduzlar baho={s.baho} olcham="size-3.5" />
                      <span className="sr-only">{t("{n} yulduz", { n: s.baho })}</span>
                      <time className="text-xs text-muted-foreground" dateTime={new Date(s.sana).toISOString()}>
                        {sanaFormat.format(s.sana)}
                      </time>
                      {data.admin && !s.meniki && <AdminOchir bookId={bookId} userId={s.userId} onDone={yangila} />}
                    </div>
                    <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/90">{s.matn}</p>
                  </li>
                ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}

/** O'rtacha baho va baholar taqsimoti (5 dan 1 gacha chiziqlar) */
function Umumiy({ data }: { data: SharhlarJavobi }) {
  const t = useT()
  const { ortacha, soni, taqsimot } = data.stat
  if (soni === 0) return <p className="text-sm text-muted-foreground">{t("Hali hech kim baho qo'ymagan. Birinchi bo'ling!")}</p>
  const eng = Math.max(...taqsimot)
  return (
    <div className="flex flex-wrap items-center gap-6 rounded-xl border bg-card/60 p-4 sm:max-w-md">
      <div className="flex flex-col items-center gap-1">
        <span className="font-heading text-4xl font-bold">{ortacha.toFixed(1)}</span>
        <Yulduzlar baho={ortacha} />
        <span className="text-xs text-muted-foreground">{t("{n} ta baho", { n: soni })}</span>
      </div>
      <ol className="flex min-w-40 flex-1 flex-col-reverse gap-1">
        {taqsimot.map((n, i) => (
          <li key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-3 text-right tabular-nums">{i + 1}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-primary" style={{ width: `${eng ? (n / eng) * 100 : 0}%` }} />
            </span>
            <span className="w-5 tabular-nums">{n}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Baho va sharh yozish formasi */
function SharhForma({
  bookId,
  mening,
  onSaved,
}: {
  bookId: string
  mening: { baho: number; matn: string | null } | null
  onSaved: () => Promise<void>
}) {
  const t = useT()
  const [baho, setBaho] = useState(mening?.baho ?? 0)
  const [hover, setHover] = useState(0)
  const [matn, setMatn] = useState(mening?.matn ?? "")
  const [xabar, setXabar] = useState<{ tur: "ok" | "xato"; matn: string } | null>(null)
  const [pending, startTransition] = useTransition()

  /** Baho va sharhni serverga saqlaydi */
  function saqla() {
    if (!baho) return setXabar({ tur: "xato", matn: t("Avval yulduzcha bilan baho qo'ying.") })
    setXabar(null)
    startTransition(async () => {
      const res = await sharhSaqla(bookId, baho, matn)
      if (res.ok) {
        await onSaved()
        setXabar({ tur: "ok", matn: t("Rahmat! Bahoingiz saqlandi.") })
      } else
        setXabar({
          tur: "xato",
          matn:
            res.error === "limit"
              ? t("Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring.")
              : t("Saqlab bo'lmadi. Qayta urinib ko'ring."),
        })
    })
  }

  /** O'z sharhini o'chiradi */
  function ochir() {
    setXabar(null)
    startTransition(async () => {
      const res = await sharhniOchir(bookId, "meniki")
      if (res.ok) {
        setBaho(0)
        setMatn("")
        await onSaved()
      } else setXabar({ tur: "xato", matn: t("O'chirib bo'lmadi. Qayta urinib ko'ring.") })
    })
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-xl border p-4"
      onSubmit={(e) => {
        e.preventDefault()
        saqla()
      }}
    >
      <fieldset className="flex flex-wrap items-center gap-3">
        <legend className="mb-2 text-sm font-medium">{mening ? t("Sizning bahoingiz") : t("Kitobga baho bering")}</legend>
        <div className="flex" role="radiogroup" aria-label={t("Baho")} onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={baho === n}
              aria-label={t("{n} yulduz", { n })}
              onClick={() => setBaho(n)}
              onMouseEnter={() => setHover(n)}
              className="rounded-md p-1 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <Star
                className={cn("size-7 transition-colors", n <= (hover || baho) ? "fill-primary text-primary" : "text-muted-foreground/40")}
              />
            </button>
          ))}
        </div>
      </fieldset>
      <label htmlFor="sharh-matn" className="sr-only">
        {t("Sharh")}
      </label>
      <Textarea
        id="sharh-matn"
        value={matn}
        maxLength={MAX}
        rows={3}
        onChange={(e) => setMatn(e.target.value)}
        placeholder={t("Kitob haqida fikringizni yozing (ixtiyoriy)")}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />} {mening ? t("Yangilash") : t("Yuborish")}
        </Button>
        {mening && (
          <Button type="button" size="lg" variant="ghost" disabled={pending} onClick={ochir}>
            <Trash2 /> {t("O'chirish")}
          </Button>
        )}
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          {matn.length} / {MAX}
        </span>
      </div>
      {xabar && (
        <p
          role={xabar.tur === "xato" ? "alert" : "status"}
          className={cn("text-sm", xabar.tur === "xato" ? "text-destructive" : "text-success")}
        >
          {xabar.matn}
        </p>
      )}
    </form>
  )
}

/** Admin uchun boshqaning sharhini o'chirish tugmasi */
function AdminOchir({ bookId, userId, onDone }: { bookId: string; userId: number; onDone: () => Promise<void> }) {
  const t = useT()
  const [pending, startTransition] = useTransition()
  return (
    <Button
      variant="ghost"
      size="xs"
      className="ml-auto text-destructive"
      disabled={pending}
      onClick={() => {
        if (!confirm(t("Bu sharhni o'chirasizmi?"))) return
        startTransition(async () => {
          await sharhniOchir(bookId, userId)
          await onDone()
        })
      }}
    >
      <Trash2 /> {t("O'chirish (admin)")}
    </Button>
  )
}
