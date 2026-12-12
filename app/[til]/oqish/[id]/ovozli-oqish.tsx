"use client"

import { useRouter } from "next/navigation"
import { createPortal } from "react-dom"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { Headphones, Pause, Play, SkipBack, SkipForward, X } from "lucide-react"

import { useT } from "@/components/til-provider"
import { READER_ROOT_ID } from "@/lib/reader-settings"
import { cn } from "@/lib/utils"

import { useReader } from "./reader-context"

const MATN = "article.oqish-matn > h1, article.oqish-matn > p[class^='blok-']"
const JORIY = "ovoz-joriy"
const DAVOM_KALIT = "zarlib-ovoz-davom"
const TEZLIKLAR = [0.75, 1, 1.25, 1.5, 2]
const BOLAK = 220

const obuna = () => () => {}

type Holat = "toxtagan" | "oqiyapti" | "pauza"

/** Uzun xatboshini gaplar bo'yicha ~220 belgilik bo'laklarga bo'ladi (brauzerlar uzun matnni o'rtada uzib qo'yadi) */
function bolakla(matn: string): string[] {
  const gaplar = matn
    .replace(/\s+/g, " ")
    .trim()
    .match(/[^.!?…]+[.!?…]*["»”]?\s*/g) ?? [matn]
  const natija: string[] = []
  let joriy = ""
  for (const g of gaplar) {
    if (joriy && joriy.length + g.length > BOLAK) {
      natija.push(joriy.trim())
      joriy = ""
    }
    joriy += g
  }
  if (joriy.trim()) natija.push(joriy.trim())
  return natija
}

/** Matn yozuviga mos ovoz: o'zbekcha bo'lsa — o'zi, bo'lmasa yaqin til (lotin — turkcha, kirill — ruscha) */
function ovozTanla(kirill: boolean): { ovoz: SpeechSynthesisVoice | null; lang: string; ozbekcha: boolean } {
  const ovozlar = window.speechSynthesis.getVoices()
  const top = (re: RegExp) => ovozlar.find((v) => re.test(v.lang.replace("_", "-")))
  const uz = top(/^uz/i)
  if (uz) return { ovoz: uz, lang: uz.lang, ozbekcha: true }
  const yaqin = kirill ? top(/^ru/i) : top(/^tr/i)
  return { ovoz: yaqin ?? null, lang: yaqin?.lang ?? (kirill ? "ru-RU" : "uz-UZ"), ozbekcha: false }
}

/** O'qish oynasidagi "Tinglash": joriy bob matnini brauzerning ovozi bilan o'qib beradi */
export function OvozliOqish({ bookId }: { bookId: string }) {
  const t = useT()
  const router = useRouter()
  const { bob, jami } = useReader()
  const [ochiq, setOchiq] = useState(false)
  const [holat, setHolat] = useState<Holat>("toxtagan")
  const [tezlik, setTezlik] = useState(1)
  const [ozbekcha, setOzbekcha] = useState(true)
  const qollanadi = useSyncExternalStore(
    obuna,
    () => "speechSynthesis" in window,
    () => true
  )

  const navbat = useRef(0) // eski (bekor qilingan) ovozlarning onend hodisalarini e'tiborsiz qoldirish uchun
  const joriyIdx = useRef(0)
  const tezlikRef = useRef(1)
  const ijro = useRef<(i: number) => void>(() => {})

  const belgila = (el: Element | null) => {
    document.querySelectorAll(`.${JORIY}`).forEach((e) => e.classList.remove(JORIY))
    if (!el) return
    el.classList.add(JORIY)
    el.scrollIntoView({ behavior: "smooth", block: "center" })
  }

  const toxtat = useCallback(() => {
    navbat.current++
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel()
    belgila(null)
    setHolat("toxtagan")
  }, [])

  // i-xatboshidan boshlab o'qiydi; bob oxirida keyingi bobga o'tib davom etadi
  const ijroEt = useCallback(
    (i: number) => {
      const synth = window.speechSynthesis
      const bloklar = Array.from(document.querySelectorAll(MATN))
      const el = bloklar[i]
      const id = ++navbat.current
      synth.cancel()
      if (!el) {
        belgila(null)
        if (bob > 0 && bob < jami) {
          sessionStorage.setItem(DAVOM_KALIT, "1")
          router.push(`/oqish/${bookId}?bob=${bob + 1}`)
        } else setHolat("toxtagan")
        return
      }
      joriyIdx.current = i
      belgila(el)
      setHolat("oqiyapti")
      const matn = el.textContent ?? ""
      const bolaklar = bolakla(matn)
      if (bolaklar.length === 0) return ijro.current(i + 1)
      const tanlov = ovozTanla(/[Ѐ-ӿ]/.test(matn))
      setOzbekcha(tanlov.ozbekcha)
      bolaklar.forEach((b, k) => {
        const u = new SpeechSynthesisUtterance(b)
        u.lang = tanlov.lang
        if (tanlov.ovoz) u.voice = tanlov.ovoz
        u.rate = tezlikRef.current
        if (k === bolaklar.length - 1) u.onend = () => navbat.current === id && ijro.current(i + 1)
        u.onerror = (e) => {
          if (navbat.current === id && e.error !== "interrupted" && e.error !== "canceled") setHolat("toxtagan")
        }
        synth.speak(u)
      })
    },
    [bob, jami, bookId, router]
  )

  useEffect(() => {
    ijro.current = ijroEt
  }, [ijroEt])

  useEffect(() => {
    if (!("speechSynthesis" in window)) return
    const navbatRef = navbat
    // Ovozlar ro'yxati ba'zi brauzerlarda kechikib yuklanadi
    window.speechSynthesis.getVoices()
    const h = () => window.speechSynthesis.getVoices()
    window.speechSynthesis.addEventListener?.("voiceschanged", h)
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", h)
      navbatRef.current++
      window.speechSynthesis.cancel()
    }
  }, [])

  // Bob almashganda: avvalgi bob ovozdan to'xtaydi; "keyingi bobga o'tib davom et" belgisi bo'lsa — boshidan o'qiydi
  useEffect(() => {
    if (bob < 1 || !("speechSynthesis" in window)) return
    if (sessionStorage.getItem(DAVOM_KALIT) === "1") {
      sessionStorage.removeItem(DAVOM_KALIT)
      const tm = setTimeout(() => {
        setOchiq(true)
        ijro.current(0)
      }, 400)
      return () => clearTimeout(tm)
    }
    navbat.current++
    window.speechSynthesis.cancel()
    document.querySelectorAll(`.${JORIY}`).forEach((e) => e.classList.remove(JORIY))
    const tm = setTimeout(() => setHolat("toxtagan"), 0)
    return () => clearTimeout(tm)
  }, [bob])

  function boshlash() {
    const synth = window.speechSynthesis
    if (holat === "pauza") {
      synth.resume()
      setHolat("oqiyapti")
      return
    }
    if (holat === "oqiyapti") {
      synth.pause()
      setHolat("pauza")
      return
    }
    // Ekranda ko'rinib turgan birinchi xatboshidan boshlaymiz
    const bloklar = Array.from(document.querySelectorAll(MATN))
    const boshi = bloklar.findIndex((el) => el.getBoundingClientRect().bottom > 80)
    ijroEt(Math.max(0, boshi))
  }

  function tezlikniAlmashtir() {
    const keyingi = TEZLIKLAR[(TEZLIKLAR.indexOf(tezlik) + 1) % TEZLIKLAR.length]
    setTezlik(keyingi)
    tezlikRef.current = keyingi
    if (holat === "oqiyapti") ijroEt(joriyIdx.current)
  }

  const btn =
    "flex size-11 shrink-0 items-center justify-center rounded-lg text-[var(--r-muted)] transition-colors hover:bg-[var(--r-accent-soft)] hover:text-[var(--r-text)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-40"

  return (
    <>
      <button
        type="button"
        onClick={() => (ochiq ? (toxtat(), setOchiq(false)) : setOchiq(true))}
        aria-label={t("Tinglash")}
        title={t("Tinglash")}
        aria-pressed={ochiq}
        className={cn(btn, ochiq && "bg-[var(--r-accent-soft)] text-[var(--r-text)]")}
      >
        <Headphones className="size-5" />
      </button>

      {ochiq &&
        createPortal(
          <div
            role="region"
            aria-label={t("Ovozli o'qish")}
            className="fixed inset-x-0 bottom-24 z-40 mx-auto flex w-fit max-w-[calc(100vw-1.5rem)] flex-col items-center gap-1 rounded-2xl border border-[var(--r-border)] bg-[var(--r-panel)] px-2 py-1.5 font-sans shadow-lg backdrop-blur-md"
          >
            {qollanadi ? (
              <>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    className={btn}
                    aria-label={t("Oldingi xatboshi")}
                    disabled={holat === "toxtagan"}
                    onClick={() => ijroEt(Math.max(0, joriyIdx.current - 1))}
                  >
                    <SkipBack className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={boshlash}
                    aria-label={holat === "oqiyapti" ? t("Pauza") : t("O'qishni boshlash")}
                    className="flex size-12 items-center justify-center rounded-full bg-[var(--r-accent)] text-white shadow focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {holat === "oqiyapti" ? <Pause className="size-5" /> : <Play className="size-5 translate-x-px" />}
                  </button>
                  <button
                    type="button"
                    className={btn}
                    aria-label={t("Keyingi xatboshi")}
                    disabled={holat === "toxtagan"}
                    onClick={() => ijroEt(joriyIdx.current + 1)}
                  >
                    <SkipForward className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={tezlikniAlmashtir}
                    aria-label={t("Tezlik")}
                    title={t("Tezlik")}
                    className={cn(btn, "w-14 text-sm font-semibold tabular-nums")}
                  >
                    {tezlik}×
                  </button>
                  <button type="button" className={btn} aria-label={t("Yopish")} onClick={() => (toxtat(), setOchiq(false))}>
                    <X className="size-5" />
                  </button>
                </div>
                {!ozbekcha && (
                  <p className="max-w-72 px-2 pb-1 text-center text-[11px] leading-snug text-[var(--r-muted)]">
                    {t("Qurilmangizda o'zbekcha ovoz yo'q — yaqin tildagi ovoz ishlatilmoqda.")}
                  </p>
                )}
              </>
            ) : (
              <p className="px-3 py-2 text-sm text-[var(--r-muted)]">{t("Bu brauzer ovozli o'qishni qo'llamaydi.")}</p>
            )}
          </div>,
          // Sarlavha paneli backdrop-filter bilan — fixed element uning ichida to'g'ri joylashmaydi, shuning uchun tashqariga chiqaramiz
          document.getElementById(READER_ROOT_ID) ?? document.body
        )}
    </>
  )
}
