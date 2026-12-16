"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { Check, LogIn, Quote, Sparkles } from "lucide-react"

import { useT, useTil } from "@/components/til-provider"
import { AiMatn } from "@/components/ai/ai-matn"
import { buttonVariants } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { aiHolati, aiOqim } from "@/lib/ai-client"
import { AI_MATN_MAX } from "@/lib/ai-shared"
import { BELGI_MATN_MAX } from "@/lib/belgilar-shared"

import { belgiSaqla } from "./belgilar-store"

type Holat = { ai: boolean; user: boolean }
type Tanlov = { text: string; kontekst: string; blok: number; x: number; y: number; pastda: boolean }

const MATN_SELECTOR = "article.oqish-matn"

/** Belgilash atrofidagi 2–3 xatboshi (oldingi, belgilangan(lar), keyingi) */
function kontekstOl(range: Range, article: Element): string {
  const blok = (n: Node | null) => {
    const el = n instanceof Element ? n : n?.parentElement
    const p = el?.closest("p, li, h1")
    return p && article.contains(p) ? p : null
  }
  const bosh = blok(range.startContainer)
  const oxir = blok(range.endContainer) ?? bosh
  if (!bosh || !oxir) return ""
  const qismlar: string[] = []
  const oldingi = bosh.previousElementSibling
  if (oldingi?.matches("p")) qismlar.push(oldingi.textContent ?? "")
  for (let el: Element | null = bosh; el; el = el.nextElementSibling) {
    qismlar.push(el.textContent ?? "")
    if (el === oxir) break
  }
  const keyingi = oxir.nextElementSibling
  if (keyingi?.matches("p")) qismlar.push(keyingi.textContent ?? "")
  return qismlar
    .map((s) => s.trim())
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 4000)
}

/**
 * O'qish oynasida matn belgilanganda: "Tushuntir" (AI izohi, AI yoqilgan bo'lsa) va "Iqtibos" (parchani saqlash) tugmalari.
 * Telefonda belgilash tugagach (selectionchange) ishlaydi.
 */
export function Tushuntir({ bookId, bob }: { bookId: string; bob: number }) {
  const t = useT()
  const til = useTil()
  const [holat, setHolat] = useState<Holat | null>(null)
  const [tanlov, setTanlov] = useState<Tanlov | null>(null)
  const [ochiq, setOchiq] = useState(false)
  const [parcha, setParcha] = useState("")
  const [javob, setJavob] = useState("")
  const [xato, setXato] = useState("")
  const [band, setBand] = useState(false)
  const abort = useRef<AbortController | null>(null)
  const kontekstRef = useRef("")
  const [xabar, setXabar] = useState<{ matn: string; ok: boolean; kirish?: boolean } | null>(null)
  const xabarTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    let tirik = true
    void aiHolati().then((h) => tirik && setHolat(h))
    return () => {
      tirik = false
      abort.current?.abort()
    }
  }, [])

  const tekshir = useCallback(() => {
    const sel = window.getSelection()
    const article = document.querySelector(MATN_SELECTOR)
    if (!sel || sel.isCollapsed || sel.rangeCount === 0 || !article) return setTanlov(null)
    const range = sel.getRangeAt(0)
    if (!article.contains(range.commonAncestorContainer)) return setTanlov(null)
    const text = sel.toString().replace(/\s+/g, " ").trim()
    if (text.length < 2) return setTanlov(null)
    const blokEl = (
      range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement
    )?.closest<HTMLElement>("p[data-blok]")
    const r = range.getBoundingClientRect()
    // Tugma belgilash ostida (telefonda tepada tizim menyusi chiqadi); joy bo'lmasa — tepasida
    const pastda = r.bottom + 56 < window.innerHeight - 70
    setTanlov({
      text,
      kontekst: kontekstOl(range, article),
      blok: blokEl ? Number(blokEl.dataset.blok) : 0,
      x: Math.min(window.innerWidth - 70, Math.max(70, r.left + r.width / 2)),
      y: pastda ? r.bottom + 10 : Math.max(64, r.top - 50),
      pastda,
    })
  }, [])

  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined
    // selectionchange telefonda belgilash tutqichlarini surganda ko'p marta keladi — biroz kutamiz
    const onChange = () => {
      clearTimeout(t)
      t = setTimeout(tekshir, 300)
    }
    const onScroll = () => setTanlov(null)
    document.addEventListener("selectionchange", onChange)
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      clearTimeout(t)
      document.removeEventListener("selectionchange", onChange)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [tekshir])

  useEffect(() => () => clearTimeout(xabarTimer.current), [])

  /** Ekran pastida qisqa xabar ko'rsatadi (masalan, "Iqtibos saqlandi") */
  function korsat(x: { matn: string; ok: boolean; kirish?: boolean }) {
    clearTimeout(xabarTimer.current)
    setXabar(x)
    xabarTimer.current = setTimeout(() => setXabar(null), x.kirish ? 5000 : 2500)
  }

  /** Belgilangan parchani iqtibos sifatida saqlaydi */
  async function iqtibosSaqla() {
    if (!tanlov) return
    const { text, blok } = tanlov
    setTanlov(null)
    window.getSelection()?.removeAllRanges()
    if (text.length > BELGI_MATN_MAX)
      return korsat({ matn: t("Iqtibos {n} belgidan oshmasin — qisqaroq parcha tanlang.", { n: BELGI_MATN_MAX }), ok: false })
    const r = await belgiSaqla(bookId, { tur: "iqtibos", bob, blok, matn: text })
    if (r.ok) korsat({ matn: t("Iqtibos saqlandi"), ok: true })
    else korsat({ matn: r.kirish ? t("Iqtibos saqlash uchun kiring.") : t(r.error), ok: false, kirish: r.kirish })
  }

  /** Belgilangan parchani AI ga yuborib, izohini panelda ko'rsatadi */
  async function tushuntir() {
    if (!tanlov) return
    const text = tanlov.text
    kontekstRef.current = tanlov.kontekst
    setParcha(text)
    setJavob("")
    setXato("")
    setOchiq(true)
    setTanlov(null)
    window.getSelection()?.removeAllRanges()
    if (!holat?.user) return
    if (text.length > AI_MATN_MAX)
      return setXato(t("Belgilangan matn {n} belgidan oshmasin — qisqaroq parcha tanlang.", { n: AI_MATN_MAX }))

    abort.current?.abort()
    const ctrl = new AbortController()
    abort.current = ctrl
    setBand(true)
    const res = await aiOqim(
      "/api/ai/tushuntir",
      { bookId, bob, tanlangan: text, kontekst: kontekstRef.current, til },
      setJavob,
      ctrl.signal
    )
    if (abort.current === ctrl) abort.current = null
    setBand(false)
    if (!res.ok && res.reason !== "toxtatildi") setXato(t(res.error))
  }

  return (
    <>
      {tanlov && (
        <div
          // Bosilganda belgilash o'chib ketmasin (kompyuterda)
          onPointerDown={(e) => e.preventDefault()}
          style={{ left: tanlov.x, top: tanlov.y }}
          className="fixed z-40 flex h-10 -translate-x-1/2 items-center overflow-hidden rounded-full bg-[var(--r-text)] font-sans text-sm font-semibold text-[var(--r-bg)] shadow-lg shadow-black/30 ring-1 ring-[var(--r-accent)]/50 animate-in fade-in zoom-in-95"
        >
          {holat?.ai && (
            <button type="button" onClick={() => void tushuntir()} className="flex h-full items-center gap-1.5 pr-3 pl-4 hover:bg-white/10">
              <Sparkles className="size-4 text-[var(--r-accent)]" /> {t("Tushuntir")}
            </button>
          )}
          {holat?.ai && <span aria-hidden="true" className="h-5 w-px bg-[var(--r-bg)]/25" />}
          <button
            type="button"
            onClick={() => void iqtibosSaqla()}
            className={`flex h-full items-center gap-1.5 pr-4 hover:bg-white/10 ${holat?.ai ? "pl-3" : "pl-4"}`}
          >
            <Quote className="size-4 text-[var(--r-accent)]" /> {t("Iqtibos")}
          </button>
        </div>
      )}

      {xabar && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full bg-[var(--r-text)] px-4 py-2.5 font-sans text-sm text-[var(--r-bg)] shadow-lg animate-in fade-in slide-in-from-bottom-2"
        >
          {xabar.ok && <Check className="size-4 text-[var(--r-accent)]" />}
          {xabar.matn}
          {xabar.kirish && (
            <Link
              href={`/kirish?keyin=${encodeURIComponent(`/oqish/${bookId}?bob=${bob}`)}`}
              className="font-semibold text-[var(--r-accent)] underline"
            >
              {t("Kirish")}
            </Link>
          )}
        </div>
      )}

      {holat?.ai && (
        <Sheet
          open={ochiq}
          onOpenChange={(o) => {
            setOchiq(o)
            if (!o) abort.current?.abort()
          }}
        >
          <SheetContent
            side="bottom"
            className="max-h-[80dvh] gap-0 overflow-y-auto p-0 font-sans sm:mx-auto sm:max-w-2xl sm:rounded-t-2xl sm:border-x"
          >
            <SheetHeader className="border-b px-4 py-3 pr-12 sm:px-6">
              <SheetTitle className="flex items-center gap-2 font-heading text-lg">
                <Sparkles className="size-5 text-zar" /> {t("Tushuntirish")}
              </SheetTitle>
              <SheetDescription className="line-clamp-3 border-l-2 border-zar/60 pl-3 text-sm italic">«{parcha}»</SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-3 px-4 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6" aria-live="polite">
              {!holat.user ? (
                <div className="flex flex-col items-start gap-3 text-sm">
                  <p>{t("Yordamchidan foydalanish uchun kiring.")}</p>
                  <Link
                    href={`/kirish?keyin=${encodeURIComponent(`/oqish/${bookId}?bob=${bob}`)}`}
                    className={buttonVariants({ size: "sm", className: "h-9 px-3" })}
                  >
                    <LogIn /> {t("Kirish")}
                  </Link>
                </div>
              ) : javob ? (
                <AiMatn text={javob} />
              ) : (
                band && (
                  <span className="inline-flex gap-1 py-2" aria-label={t("Javob yozilmoqda")}>
                    <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
                  </span>
                )
              )}
              {xato && (
                <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {xato}
                </p>
              )}
              {holat.user && !band && javob && (
                <p className="text-xs text-muted-foreground">
                  {t("Izohni sun'iy intellekt yozdi — muhim joylarda lug'at bilan solishtiring.")}
                </p>
              )}
            </div>
          </SheetContent>
        </Sheet>
      )}
    </>
  )
}
