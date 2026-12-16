"use client"

import Link from "next/link"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { ArrowUp, LogIn, RotateCcw, Sparkles, Square } from "lucide-react"

import { AiMatn } from "@/components/ai/ai-matn"
import { useSession } from "@/components/session-provider"
import { useT, useTil } from "@/components/til-provider"
import { Button, buttonVariants } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { aiOqim } from "@/lib/ai-client"
import { AI_MATN_MAX, AI_TARIX_MAX, type AiXabar } from "@/lib/ai-shared"
import type { BookSummary } from "@/lib/kitob-utils"
import { cn } from "@/lib/utils"

const TAKLIFLAR = [
  "Menga qisqa hikoya tavsiya qil",
  "Cho'lpon haqida gapirib ber",
  "Kecha nima o'qisam bo'ladi?",
  "She'r o'qimoqchiman",
]

const STORAGE_KEY = "zarlib-yordamchi"

type Xabar = AiXabar & { xato?: boolean }

/* ---------- Suhbat tarixi: faqat sessionStorage (brauzer yopilsa o'chadi) ---------- */

const tinglovchilar = new Set<() => void>()
let kesh: { raw: string | null; qiymat: Xabar[] } = { raw: null, qiymat: [] }
const BOSH: Xabar[] = []

/** Suhbat tarixini brauzer xotirasidan (sessionStorage) o'qiydi */
function oqi(): Xabar[] {
  let raw: string | null = null
  try {
    raw = sessionStorage.getItem(STORAGE_KEY)
  } catch {
    /* maxfiy rejim */
  }
  if (raw === kesh.raw) return kesh.qiymat
  let qiymat: Xabar[] = []
  try {
    const v = raw ? JSON.parse(raw) : []
    if (Array.isArray(v)) qiymat = v.filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string")
  } catch {
    /* buzilgan yozuv */
  }
  kesh = { raw, qiymat }
  return qiymat
}

/** Suhbat tarixini brauzer xotirasiga yozadi */
function yoz(xabarlar: Xabar[]) {
  try {
    if (xabarlar.length) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(xabarlar))
    else sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    /* joy yo'q yoki maxfiy rejim — tarix faqat xotirada qoladi */
    kesh = { raw: null, qiymat: xabarlar }
  }
  tinglovchilar.forEach((f) => f())
}

/** Suhbat tarixi o'zgarishiga obuna bo'lish (bir nechta oynada bir xil ko'rinsin) */
function obuna(f: () => void) {
  tinglovchilar.add(f)
  return () => tinglovchilar.delete(f)
}

/* ---------- Katalog (kartochkalar uchun) — bir marta yuklanadi ---------- */

let katalogVaadasi: Promise<Map<string, BookSummary>> | null = null
/** Javobdagi kitob kartochkalari uchun qisqa katalogni bir marta yuklaydi */
function katalog() {
  katalogVaadasi ??= fetch("/api/ai/kitoblar")
    .then((r) => (r.ok ? (r.json() as Promise<BookSummary[]>) : []))
    .then((list) => new Map(list.map((b) => [b.id, b])))
    .catch(() => {
      katalogVaadasi = null
      return new Map<string, BookSummary>()
    })
  return katalogVaadasi
}

/**
 * "ZARLIB yordamchisi" suhbati. useSession() ishlatadi — <Suspense> ichida chiziladi.
 * `ixcham` — Sheet ichida (balandlik ota elementdan olinadi).
 */
export function YordamchiSuhbat({ ixcham = false, keyin }: { ixcham?: boolean; keyin?: string }) {
  const { user, ai } = useSession()
  const t = useT()

  if (!ai) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
        <Sparkles className="size-8 text-zar" />
        <p>{t("Yordamchi hozircha ishlamayapti.")}</p>
      </div>
    )
  }
  if (!user) return <KirishKerak keyin={keyin} />
  return <Suhbat ixcham={ixcham} ism={user.name} />
}

/** "Yordamchidan foydalanish uchun kiring" xabari va kirish tugmasi */
export function KirishKerak({ keyin, className }: { keyin?: string; className?: string }) {
  const t = useT()
  const href = keyin ? `/kirish?keyin=${encodeURIComponent(keyin)}` : "/kirish"
  return (
    <div className={cn("flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center", className)}>
      <span className="flex size-12 items-center justify-center rounded-full bg-zar/15 text-zar">
        <Sparkles className="size-6" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-heading text-lg font-semibold">{t("Yordamchidan foydalanish uchun kiring")}</p>
        <p className="text-sm text-muted-foreground">{t("Sun'iy intellekt yordamchisi faqat ro'yxatdan o'tgan kitobxonlar uchun.")}</p>
      </div>
      <Link href={href} className={buttonVariants({ className: "h-10 px-4" })}>
        <LogIn /> {t("Kirish")}
      </Link>
    </div>
  )
}

/** AI yordamchi bilan suhbat oynasi: xabarlar, tayyor savollar va yozish maydoni */
function Suhbat({ ixcham, ism }: { ixcham: boolean; ism: string }) {
  const xabarlar = useSyncExternalStore(obuna, oqi, () => BOSH)
  const t = useT()
  const til = useTil()
  const [matn, setMatn] = useState("")
  const [oqimda, setOqimda] = useState<string | null>(null) // hozir kelayotgan javob
  const [xato, setXato] = useState("")
  const [kitoblar, setKitoblar] = useState<Map<string, BookSummary> | undefined>()
  const abort = useRef<AbortController | null>(null)
  const pastki = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    let tirik = true
    void katalog().then((m) => tirik && setKitoblar(m))
    return () => {
      tirik = false
      abort.current?.abort()
    }
  }, [])

  // Yangi matn kelganda pastga aylantiramiz
  useEffect(() => {
    pastki.current?.scrollIntoView({ block: "end" })
  }, [xabarlar.length, oqimda])

  /** Savolni AI ga yuboradi, javobni so'z-so'z qo'shib boradi */
  async function yubor(savol: string) {
    const q = savol.trim()
    if (!q || oqimda !== null) return
    if (q.length > AI_MATN_MAX) return setXato(t("Xabar {n} belgidan oshmasin.", { n: AI_MATN_MAX }))
    setXato("")
    setMatn("")
    const yangi: Xabar[] = [...xabarlar.filter((m) => !m.xato), { role: "user", content: q }]
    yoz(yangi)
    setOqimda("")

    const ctrl = new AbortController()
    abort.current = ctrl
    const res = await aiOqim(
      "/api/ai/yordamchi",
      { messages: yangi.slice(-AI_TARIX_MAX).map(({ role, content }) => ({ role, content })), til },
      (m) => setOqimda(m),
      ctrl.signal
    )
    abort.current = null
    setOqimda(null)

    if (res.ok) {
      yoz([...yangi, { role: "assistant", content: res.text.trim() || "…" }])
    } else {
      // Qisman kelgan javobni saqlaymiz, xabarni pastda ko'rsatamiz
      if (res.text.trim()) yoz([...yangi, { role: "assistant", content: res.text.trim() }])
      if (res.reason !== "toxtatildi") setXato(t(res.error))
      if (!res.text.trim() && res.reason !== "toxtatildi") {
        // Javob umuman kelmadi — savolni maydonga qaytaramiz, qayta yuborish oson bo'lsin
        yoz(yangi.slice(0, -1))
        setMatn(q)
      }
    }
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  /** Suhbatni tozalab, yangisini boshlaydi */
  function yangiSuhbat() {
    abort.current?.abort()
    yoz([])
    setXato("")
    setMatn("")
    inputRef.current?.focus()
  }

  const bosh = xabarlar.length === 0 && oqimda === null

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", !ixcham && "rounded-2xl border bg-card/60")}>
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <p className="text-xs text-muted-foreground">{t("Faqat ZARLIB katalogidagi kitoblar tavsiya qilinadi")}</p>
        <Button variant="ghost" size="sm" onClick={yangiSuhbat} disabled={bosh} className="shrink-0">
          <RotateCcw /> {t("Yangi suhbat")}
        </Button>
      </div>

      <div className={cn("min-h-0 flex-1 overflow-y-auto px-4 py-4", !ixcham && "min-h-[50vh]")} aria-live="polite">
        {bosh ? (
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1">
              <p className="font-heading text-xl font-semibold">{t("Assalomu alaykum, {ism}!", { ism: ism.split(" ")[0] })}</p>
              <p className="text-sm text-muted-foreground">
                {t("Men ZARLIB kutubxonachisiman. Kayfiyatingiz yoki qiziqishingizni yozing — katalogimizdan kitob topib beraman.")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {TAKLIFLAR.map((x) => t(x)).map((x) => (
                <button
                  key={x}
                  type="button"
                  onClick={() => void yubor(x)}
                  className="rounded-full border bg-background/60 px-3 py-1.5 text-left text-sm transition-colors hover:border-zar/60 hover:text-zar"
                >
                  {x}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {xabarlar.map((m, i) => (
              <XabarKopik key={i} xabar={m} kitoblar={kitoblar} />
            ))}
            {oqimda !== null && (
              <XabarKopik xabar={{ role: "assistant", content: oqimda }} kitoblar={kitoblar} yozilmoqda />
            )}
          </div>
        )}
        {xato && (
          <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {xato}
          </p>
        )}
        <div ref={pastki} />
      </div>

      <form
        className="border-t p-3"
        onSubmit={(e) => {
          e.preventDefault()
          void yubor(matn)
        }}
      >
        <div className="flex items-end gap-2">
          <Textarea
            ref={inputRef}
            value={matn}
            onChange={(e) => setMatn(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void yubor(matn)
              }
            }}
            rows={1}
            maxLength={AI_MATN_MAX}
            placeholder={t("Savolingizni yozing…")}
            aria-label={t("Yordamchiga savol")}
            className="max-h-40 min-h-11 resize-none rounded-xl text-[15px]"
          />
          {oqimda !== null ? (
            <Button type="button" size="icon-lg" variant="secondary" className="size-11 rounded-xl" onClick={() => abort.current?.abort()} aria-label={t("To'xtatish")}>
              <Square className="fill-current" />
            </Button>
          ) : (
            <Button type="submit" size="icon-lg" className="size-11 rounded-xl" disabled={!matn.trim()} aria-label={t("Yuborish")}>
              <ArrowUp />
            </Button>
          )}
        </div>
        {matn.length > AI_MATN_MAX - 200 && (
          <p className="mt-1 text-right text-xs text-muted-foreground tabular-nums">
            {matn.length}/{AI_MATN_MAX}
          </p>
        )}
      </form>
    </div>
  )
}

/** Bitta xabar pufakchasi (foydalanuvchi yoki AI) */
function XabarKopik({
  xabar,
  kitoblar,
  yozilmoqda = false,
}: {
  xabar: Xabar
  kitoblar?: Map<string, BookSummary>
  yozilmoqda?: boolean
}) {
  const t = useT()
  if (xabar.role === "user") {
    return (
      <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-[15px] whitespace-pre-wrap text-primary-foreground">
        {xabar.content}
      </div>
    )
  }
  return (
    <div className="flex max-w-full gap-2.5">
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-zar/15 text-zar">
        <Sparkles className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        {xabar.content ? (
          <AiMatn text={xabar.content} kitoblar={kitoblar} />
        ) : (
          <span className="inline-flex gap-1 py-2" aria-label={t("Javob yozilmoqda")}>
            <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
            <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
            <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
          </span>
        )}
        {yozilmoqda && xabar.content && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-zar/70 align-middle" />}
      </div>
    </div>
  )
}
