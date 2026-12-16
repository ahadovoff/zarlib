"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { BookA, FileText, LogIn, MessagesSquare, Milestone, SendHorizontal, Square, Trash2, Users } from "lucide-react"

import { AiMatn } from "@/components/ai/ai-matn"
import { useT, useTil } from "@/components/til-provider"
import { buttonVariants } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { aiHolati, aiOqim } from "@/lib/ai-client"
import { AI_MATN_MAX, type AiXabar } from "@/lib/ai-shared"
import { cn } from "@/lib/utils"

import { useReader } from "./reader-context"

type Turi = "mazmun" | "qahramonlar" | "voqealar" | "sozlar"

const TAYYOR: { turi: Turi; label: string; savol: string; Icon: typeof FileText }[] = [
  { turi: "mazmun", label: "Bob mazmuni", savol: "Shu bobning qisqacha mazmunini aytib ber.", Icon: FileText },
  { turi: "qahramonlar", label: "Qahramonlar tahlili", savol: "Shu bobdagi qahramonlarni tahlil qilib ber.", Icon: Users },
  { turi: "voqealar", label: "Voqealar tahlili", savol: "Shu bobdagi voqealarni tahlil qilib ber.", Icon: Milestone },
  { turi: "sozlar", label: "Murakkab so'zlar", savol: "Shu bobdagi murakkab so'zlarni tushuntirib ber.", Icon: BookA },
]

const BOSH: AiXabar[] = []
const kalit = (bookId: string, bob: number) => `zarlib-bob-suhbat:${bookId}:${bob}`

/** Shu bob bo'yicha saqlangan suhbatni brauzer xotirasidan (sessionStorage) o'qiydi */
function oqi(bookId: string, bob: number): AiXabar[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(kalit(bookId, bob)) ?? "[]")
    return Array.isArray(v) ? v.filter((x) => x && (x.role === "user" || x.role === "assistant") && typeof x.content === "string") : []
  } catch {
    return []
  }
}

/**
 * O'qish oynasida aynan joriy bob bo'yicha AI bilan suhbat: tayyor tahlillar (mazmun, qahramonlar, voqealar,
 * murakkab so'zlar) va erkin savollar. Har bob suhbati alohida, brauzer yopilguncha (sessionStorage) saqlanadi.
 * AI o'chiq bo'lsa tugma ko'rinmaydi.
 */
export function BobSuhbat({ bookId, mundarija }: { bookId: string; mundarija: string[] }) {
  const t = useT()
  const til = useTil()
  const { bob } = useReader()
  const [holat, setHolat] = useState<{ ai: boolean; user: boolean; qolgan: number | null } | null>(null)
  const [ochiq, setOchiq] = useState(false)
  const [xato, setXato] = useState("")
  // Har bob suhbati alohida: bob almashsa — o'sha bobning saqlangan suhbati (render paytida, effektsiz)
  const [suhbat, setSuhbat] = useState<{ k: string; x: AiXabar[] }>({ k: "", x: [] })
  const joriyKalit = bob >= 1 ? kalit(bookId, bob) : ""
  if (joriyKalit && suhbat.k !== joriyKalit) {
    setSuhbat({ k: joriyKalit, x: oqi(bookId, bob) })
    setXato("")
  }
  const xabarlar = suhbat.k === joriyKalit ? suhbat.x : BOSH
  const setXabarlar = (x: AiXabar[]) => setSuhbat((s) => ({ ...s, x }))
  const [savol, setSavol] = useState("")
  const [band, setBand] = useState(false)
  const abort = useRef<AbortController | null>(null)
  const pastRef = useRef<HTMLDivElement>(null)
  const yuklanganBob = useRef(0)

  useEffect(() => {
    let tirik = true
    void aiHolati().then((h) => tirik && setHolat(h))
    return () => {
      tirik = false
      abort.current?.abort()
    }
  }, [])

  // Bob almashsa — oldingi bobga yozilayotgan javob to'xtatiladi
  useEffect(() => {
    yuklanganBob.current = bob
    return () => abort.current?.abort()
  }, [bookId, bob])

  useEffect(() => {
    if (bob < 1 || yuklanganBob.current !== bob || band) return
    try {
      if (xabarlar.length) sessionStorage.setItem(kalit(bookId, bob), JSON.stringify(xabarlar.slice(-20)))
      else sessionStorage.removeItem(kalit(bookId, bob))
    } catch {
      /* xotira to'la — saqlanmasa ham ishlayveradi */
    }
  }, [xabarlar, band, bookId, bob])

  useEffect(() => {
    if (ochiq) requestAnimationFrame(() => pastRef.current?.scrollIntoView({ block: "end" }))
  }, [ochiq, xabarlar])

  /** Savolni AI ga yuboradi va javobni so'z-so'z ko'rsatib boradi */
  async function yubor(matn: string, turi: Turi | "erkin") {
    const text = matn.trim()
    if (!text || band || bob < 1) return
    if (text.length > AI_MATN_MAX) return setXato(t("Savol {n} belgidan oshmasin.", { n: AI_MATN_MAX }))
    const tarix: AiXabar[] = [...xabarlar, { role: "user", content: text }]
    setXabarlar([...tarix, { role: "assistant", content: "" }])
    setSavol("")
    setXato("")
    setBand(true)
    const ctrl = new AbortController()
    abort.current = ctrl
    const joriyBob = bob
    const res = await aiOqim(
      "/api/ai/bob",
      { bookId, bob: joriyBob, turi, xabarlar: tarix, til },
      (javob) => {
        if (yuklanganBob.current === joriyBob) setXabarlar([...tarix, { role: "assistant", content: javob }])
      },
      ctrl.signal
    )
    if (abort.current === ctrl) abort.current = null
    setBand(false)
    if (yuklanganBob.current !== joriyBob) return
    if (res.ok || res.text) {
      setXabarlar([...tarix, { role: "assistant", content: res.text }])
      setHolat((h) => (h && h.qolgan != null ? { ...h, qolgan: Math.max(0, h.qolgan - 1) } : h))
    } else {
      setXabarlar(tarix.slice(0, -1)) // javobsiz savolni olib tashlab, matnini qaytaramiz
      setSavol(turi === "erkin" ? text : "")
    }
    if (!res.ok && res.reason !== "toxtatildi" && res.error) setXato(t(res.error))
  }

  if (!holat?.ai) return null
  const sarlavha = mundarija[bob - 1] ?? ""

  return (
    <>
      <button
        type="button"
        onClick={() => setOchiq(true)}
        aria-label={t("Bob bo'yicha AI suhbat")}
        title={t("Bob bo'yicha AI suhbat")}
        className="flex size-10 shrink-0 items-center justify-center rounded-lg sm:size-11 text-[var(--r-muted)] transition-colors hover:bg-[var(--r-accent-soft)] hover:text-[var(--r-text)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <MessagesSquare className="size-5" />
      </button>

      <Sheet
        open={ochiq}
        onOpenChange={(o) => {
          setOchiq(o)
          if (!o) abort.current?.abort()
        }}
      >
        <SheetContent side="right" className="gap-0 font-sans data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          <SheetHeader className="border-b pt-5 pr-12">
            <SheetTitle className="flex items-center gap-2 font-heading text-lg">
              <MessagesSquare className="size-5 text-zar" /> {t("Bob bo'yicha suhbat")}
            </SheetTitle>
            <SheetDescription className="line-clamp-2">
              {t("{n}-bob", { n: bob })}
              {sarlavha && `: ${sarlavha}`}
            </SheetDescription>
          </SheetHeader>

          {!holat.user ? (
            <div className="flex flex-col items-start gap-3 p-4 text-sm">
              <p>{t("Yordamchidan foydalanish uchun kiring.")}</p>
              <Link
                href={`/kirish?keyin=${encodeURIComponent(`/oqish/${bookId}?bob=${bob || 1}`)}`}
                className={buttonVariants({ size: "sm", className: "h-9 px-3" })}
              >
                <LogIn /> {t("Kirish")}
              </Link>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto px-4 py-4" aria-live="polite">
                {xabarlar.length === 0 ? (
                  <div className="flex flex-col gap-4">
                    <p className="text-sm text-muted-foreground">
                      {t("Shu bob haqida istalgan savolni bering yoki tayyor tahlillardan birini tanlang.")}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {TAYYOR.map(({ turi, label, savol: s, Icon }) => (
                        <button
                          key={turi}
                          type="button"
                          onClick={() => void yubor(t(s), turi)}
                          className="flex min-h-20 flex-col items-start justify-between gap-2 rounded-xl border bg-card p-3 text-left text-sm font-medium transition-colors hover:border-primary hover:bg-primary/10"
                        >
                          <Icon className="size-5 text-zar" />
                          {t(label)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <ol className="flex flex-col gap-4">
                    {xabarlar.map((x, i) => (
                      <li key={i} className={cn("flex", x.role === "user" ? "justify-end" : "justify-start")}>
                        {x.role === "user" ? (
                          <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm whitespace-pre-wrap text-primary-foreground">
                            {x.content}
                          </p>
                        ) : x.content ? (
                          <div className="max-w-full min-w-0 text-sm">
                            <AiMatn text={x.content} />
                          </div>
                        ) : (
                          <span className="inline-flex gap-1 py-2" aria-label={t("Javob yozilmoqda")}>
                            <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                            <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                            <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
                {xato && (
                  <p
                    role="alert"
                    className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    {xato}
                  </p>
                )}
                <div ref={pastRef} />
              </div>

              <div className="flex flex-col gap-2 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                {xabarlar.length > 0 && (
                  <div className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3">
                    {TAYYOR.map(({ turi, label, savol: s, Icon }) => (
                      <button
                        key={turi}
                        type="button"
                        disabled={band}
                        onClick={() => void yubor(t(s), turi)}
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium hover:bg-muted disabled:opacity-50"
                      >
                        <Icon className="size-3.5 text-zar" /> {t(label)}
                      </button>
                    ))}
                  </div>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void yubor(savol, "erkin")
                  }}
                  className="flex items-end gap-2"
                >
                  <Textarea
                    value={savol}
                    onChange={(e) => setSavol(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault()
                        void yubor(savol, "erkin")
                      }
                    }}
                    rows={1}
                    maxLength={AI_MATN_MAX}
                    placeholder={t("Shu bob haqida savol bering…")}
                    aria-label={t("Shu bob haqida savol bering…")}
                    className="max-h-32 min-h-11 resize-none text-sm"
                  />
                  {band ? (
                    <button
                      type="button"
                      onClick={() => abort.current?.abort()}
                      aria-label={t("To'xtatish")}
                      className={buttonVariants({ variant: "outline", size: "icon", className: "size-11 shrink-0" })}
                    >
                      <Square className="size-4" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!savol.trim()}
                      aria-label={t("Yuborish")}
                      className={buttonVariants({ size: "icon", className: "size-11 shrink-0" })}
                    >
                      <SendHorizontal className="size-4" />
                    </button>
                  )}
                </form>
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span>
                    {t("Javoblarni sun'iy intellekt yozadi — xato bo'lishi mumkin.")}
                    {holat.qolgan != null && ` ${t("Bugun yana {n} ta so'rov.", { n: holat.qolgan })}`}
                  </span>
                  {xabarlar.length > 0 && !band && (
                    <button
                      type="button"
                      onClick={() => setXabarlar([])}
                      className="inline-flex shrink-0 items-center gap-1 hover:text-foreground"
                    >
                      <Trash2 className="size-3" /> {t("Tozalash")}
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
