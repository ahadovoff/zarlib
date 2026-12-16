"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { ArrowUp, BookOpenText, LogIn, Sparkles, Square } from "lucide-react"

import { AiMatn } from "@/components/ai/ai-matn"
import { useSession } from "@/components/session-provider"
import { useT, useTil } from "@/components/til-provider"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { aiOqim } from "@/lib/ai-client"
import { AI_MATN_MAX, BOBLAR_BELGI_RE } from "@/lib/ai-shared"

const TAYYOR = [
  { turi: "mazmun", label: "Qisqacha mazmuni" },
  { turi: "qahramonlar", label: "Asosiy qahramonlar" },
  { turi: "nima-haqida", label: "Asar nima haqida?" },
  { turi: "muallif", label: "Muallif haqida" },
] as const

type Javob = {
  savol: string
  text: string
  /** Model aytgan boblar (null — belgi yo'q) */
  boblar: number[] | null
  /** Modelga berilgan boblar (zaxira) */
  berilgan: number[]
  keshdan: boolean
  tugadi: boolean
}

/** Javob oxiridagi [[boblar: 1, 3]] belgisini ajratadi (oqim paytida yarim belgini ham yashiradi) */
function ajrat(text: string): { matn: string; boblar: number[] | null } {
  const m = text.match(BOBLAR_BELGI_RE)
  if (m) {
    const boblar = Array.from(new Set((m[1].match(/\d+/g) ?? []).map(Number))).filter((n) => n > 0)
    return { matn: text.slice(0, m.index).trimEnd(), boblar }
  }
  return { matn: text.replace(/\[\[\s*b[a-z]*\s*:?[^\]]*\]?\]?\s*$/i, "").trimEnd(), boblar: null }
}

/**
 * Kitob sahifasidagi "Kitob haqida so'rang" bo'limi (faqat matni bor kitoblar uchun).
 * useSession() ishlatadi — <Suspense> ichida chiziladi. AI o'chiq bo'lsa — hech narsa ko'rsatilmaydi.
 */
export function KitobSavol({ bookId, boblar }: { bookId: string; boblar: string[] }) {
  const { user, ai } = useSession()
  const t = useT()
  const til = useTil()
  const [savol, setSavol] = useState("")
  const [javob, setJavob] = useState<Javob | null>(null)
  const [xato, setXato] = useState("")
  const [band, setBand] = useState(false)
  const abort = useRef<AbortController | null>(null)

  useEffect(() => () => abort.current?.abort(), [])

  if (!ai) return null

  /** Kitob haqidagi savolni AI ga yuboradi va javobni oqim bilan ko'rsatadi */
  async function so_ra(turi: string, matn: string, label: string) {
    if (band) return
    const q = matn.trim()
    if (turi === "erkin") {
      if (!q) return
      if (q.length > AI_MATN_MAX) return setXato(t("Savol {n} belgidan oshmasin.", { n: AI_MATN_MAX }))
    }
    setXato("")
    setBand(true)
    setJavob({ savol: turi === "erkin" ? q : label, text: "", boblar: null, berilgan: [], keshdan: false, tugadi: false })
    const ctrl = new AbortController()
    abort.current = ctrl
    const res = await aiOqim(
      `/api/ai/kitob/${encodeURIComponent(bookId)}`,
      { turi, savol: turi === "erkin" ? q : undefined, til },
      (m) => setJavob((j) => (j ? { ...j, text: m } : j)),
      ctrl.signal
    )
    abort.current = null
    setBand(false)
    if (res.ok) {
      let berilgan: number[] = []
      try {
        berilgan = JSON.parse(res.headers.get("X-Kitob-Boblar") ?? "[]")
      } catch {
        /* sarlavha yo'q */
      }
      const { boblar: aytilgan } = ajrat(res.text)
      setJavob((j) =>
        j ? { ...j, text: res.text, boblar: aytilgan, berilgan, keshdan: res.headers.get("X-Keshdan") === "1", tugadi: true } : j
      )
      if (turi === "erkin") setSavol("")
    } else {
      if (res.reason !== "toxtatildi") setXato(t(res.error))
      setJavob((j) => (j && res.text.trim() ? { ...j, text: res.text, tugadi: true } : null))
    }
  }

  const { matn } = javob ? ajrat(javob.text) : { matn: "" }
  const topilmadi = /topilmadi|топилмади|не найден/i.test(matn) && matn.length < 200
  // Model bob ko'rsatmagan bo'lsa (va "topilmadi" demagan bo'lsa) — modelga berilgan boblar
  const manba = javob?.tugadi && !topilmadi ? (javob.boblar ?? javob.berilgan) : []

  return (
    <section aria-labelledby="kitob-savol" className="flex flex-col gap-4 rounded-2xl border bg-card/60 p-4 sm:p-5">
      <div className="flex flex-col gap-1">
        <h2 id="kitob-savol" className="flex items-center gap-2 font-heading text-xl font-semibold">
          <Sparkles className="size-5 text-zar" /> {t("Kitob haqida so'rang")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("Javoblar kitob matniga tayanadi. Matnda yo'q narsani yordamchi o'ylab topmaydi.")}</p>
      </div>

      {!user ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed p-3 text-sm">
          <span className="flex-1">{t("Yordamchidan foydalanish uchun kiring.")}</span>
          <Link href={`/kirish?keyin=${encodeURIComponent(`/kitob/${bookId}`)}`} className={buttonVariants({ size: "sm", className: "h-9 px-3" })}>
            <LogIn /> {t("Kirish")}
          </Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {TAYYOR.map((x) => (
              <button
                key={x.turi}
                type="button"
                disabled={band}
                onClick={() => void so_ra(x.turi, "", t(x.label))}
                className="rounded-full border bg-background/60 px-3 py-1.5 text-sm transition-colors hover:border-zar/60 hover:text-zar disabled:pointer-events-none disabled:opacity-50"
              >
                {t(x.label)}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void so_ra("erkin", savol, "")
            }}
          >
            <Input
              value={savol}
              onChange={(e) => setSavol(e.target.value)}
              maxLength={AI_MATN_MAX}
              placeholder={t("Masalan: Kumush kimning qizi?")}
              aria-label={t("Kitob haqida savol")}
              disabled={band}
              className="h-11 rounded-xl text-[15px]"
            />
            {band ? (
              <Button type="button" variant="secondary" className="size-11 rounded-xl" onClick={() => abort.current?.abort()} aria-label={t("To'xtatish")}>
                <Square className="fill-current" />
              </Button>
            ) : (
              <Button type="submit" className="size-11 rounded-xl" disabled={!savol.trim()} aria-label={t("So'rash")}>
                <ArrowUp />
              </Button>
            )}
          </form>
        </>
      )}

      {javob && (
        <div className="flex flex-col gap-3 rounded-xl border bg-background/50 p-4" aria-live="polite">
          <p className="text-sm font-medium text-muted-foreground">{javob.savol}</p>
          {matn ? (
            <AiMatn text={matn} />
          ) : (
            <span className="inline-flex gap-1 py-1" aria-label={t("Javob yozilmoqda")}>
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
            </span>
          )}
          {manba.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t pt-3 text-sm">
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <BookOpenText className="size-4" /> {t("Tayangan boblar:")}
              </span>
              {manba
                .filter((n) => n <= boblar.length)
                .map((n) => (
                  <Link
                    key={n}
                    href={`/oqish/${bookId}?bob=${n}`}
                    title={boblar[n - 1]}
                    className="max-w-56 truncate rounded-md border px-2 py-0.5 text-zar hover:border-zar/60 hover:bg-accent"
                  >
                    {t("{n}-bob", { n })}{boblar[n - 1] ? `: ${boblar[n - 1]}` : ""}
                  </Link>
                ))}
            </div>
          )}
          {javob.tugadi && javob.keshdan && <p className="text-xs text-muted-foreground">{t("Saqlangan javob — limitingizdan sarflanmadi.")}</p>}
        </div>
      )}
      {xato && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {xato}
        </p>
      )}
    </section>
  )
}
