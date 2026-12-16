"use client"

import { useRouter } from "next/navigation"
import { createPortal } from "react-dom"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { Check, Headphones, Pause, Play, SkipBack, SkipForward, UserRound, X } from "lucide-react"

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

export type MatnTili = "uz" | "ru" | "en"

const AYOL =
  /female|woman|zira|hazel|susan|heera|irina|svetlana|dariya|ekaterina|madina|aria\b|jenny|michelle|sonia|libby|maisie|natasha|samantha|karen|moira|tessa|fiona|victoria|allison|\bava\b|serena|milena|katya|alena|elena|anna|emma|\bana\b|clara|sara|nora|\bamy\b|joanna|kendra|kimberly|salli|ivy|tatyana|olga|yelda|emel|seda|filiz|aigul|nilufar|zarina|kamila|jane|ashley|cora|elizabeth|nancy|amber|\bmia\b|abbi|bella|hollie|olivia|lucy|zoe|sofia|ayla|google us english|google русский|google türkçe/i
const ERKAK =
  /\bmale|david|mark\b|george|pavel|dmitry|sardor|\bguy\b|ryan|thomas|daniel|\balex\b|fred|yuri|maxim|james|brian|matthew|justin|joey|ahmet|emre|eric|christopher|roger|steffan|andrew|brandon|davis|jason|tony|william|liam|ethan|noah|oliver|elliot|alfie|nikolai|artem|rishi|aaron|arthur|oleg/i

export type Jins = "ayol" | "erkak" | null
/** Ovoz nomidan jinsini aniqlaydi (ayol yoki erkak) — ro'yxatda ayol ovozlari birinchi turadi */
export function jins(v: SpeechSynthesisVoice): Jins {
  if (AYOL.test(v.name)) return "ayol"
  if (ERKAK.test(v.name)) return "erkak"
  return null
}

/** Ovoz nomini qisqartiradi: "Microsoft Madina Online (Natural) - Uzbek (Uzbekistan)" -> "Madina" */
export function ovozNomi(v: SpeechSynthesisVoice): string {
  return (
    v.name
      .replace(/^(Microsoft|Google|Apple)\s+/i, "")
      .replace(/\s*Online\s*\(Natural\)/i, "")
      .replace(/\s+-\s+.*$/, "")
      .replace(/\s*\(.*?\)\s*/g, " ")
      .trim() || v.name
  )
}

const ustuvorlik = (v: SpeechSynthesisVoice) =>
  (jins(v) === "ayol" ? 0 : jins(v) === null ? 1 : 2) - (/natural|online|neural|premium|enhanced/i.test(v.name) ? 0.5 : 0)

/** Kitob tiliga mos ovozlar: ayol ovozlari birinchi. O'zbekcha ovoz bo'lmasa — yaqin tillar (turk, qozoq, rus). */
export function mosOvozlar(matnTili: MatnTili, kirill: boolean): { ovozlar: SpeechSynthesisVoice[]; aslTilda: boolean } {
  const hammasi = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis.getVoices() : []
  const tilda = (re: RegExp) => hammasi.filter((v) => re.test(v.lang.replace("_", "-"))).sort((a, b) => ustuvorlik(a) - ustuvorlik(b))
  const asl = tilda(matnTili === "uz" ? /^uz/i : matnTili === "ru" ? /^ru/i : /^en/i)
  if (asl.length || matnTili !== "uz") return { ovozlar: asl, aslTilda: asl.length > 0 }
  const yaqin = kirill
    ? [...tilda(/^ru/i), ...tilda(/^kk/i), ...tilda(/^tr/i)]
    : [...tilda(/^tr/i), ...tilda(/^kk/i), ...tilda(/^az/i), ...tilda(/^ru/i)]
  return { ovozlar: yaqin, aslTilda: false }
}

const tanlovKaliti = (matnTili: MatnTili) => `zarlib-ovoz-${matnTili}`

/** Tanlangan (yoki birinchi — odatda ayol) ovoz */
function ovozTanla(matnTili: MatnTili, kirill: boolean): { ovoz: SpeechSynthesisVoice | null; lang: string; aslTilda: boolean } {
  const { ovozlar, aslTilda } = mosOvozlar(matnTili, kirill)
  const saqlangan = localStorage.getItem(tanlovKaliti(matnTili))
  const ovoz = ovozlar.find((v) => v.voiceURI === saqlangan) ?? ovozlar[0] ?? null
  const standart = matnTili === "ru" ? "ru-RU" : matnTili === "en" ? "en-GB" : kirill ? "ru-RU" : "uz-UZ"
  return { ovoz, lang: ovoz?.lang ?? standart, aslTilda }
}

/** O'qish oynasidagi "Tinglash": joriy bob matnini brauzerning ovozi bilan o'qib beradi */
export function OvozliOqish({ bookId, matnTili = "uz" }: { bookId: string; matnTili?: MatnTili }) {
  const t = useT()
  const router = useRouter()
  const { bob, jami } = useReader()
  const [ochiq, setOchiq] = useState(false)
  const [holat, setHolat] = useState<Holat>("toxtagan")
  const [tezlik, setTezlik] = useState(1)
  const [aslTilda, setAslTilda] = useState(true)
  const [ovozMenyu, setOvozMenyu] = useState(false)
  const [ovozlar, setOvozlar] = useState<SpeechSynthesisVoice[]>([])
  const [tanlangan, setTanlangan] = useState<string | null>(null)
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
      const tanlov = ovozTanla(matnTili, /[Ѐ-ӿ]/.test(matn))
      setAslTilda(tanlov.aslTilda)
      setTanlangan(tanlov.ovoz?.voiceURI ?? null)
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
    [bob, jami, bookId, router, matnTili]
  )

  useEffect(() => {
    ijro.current = ijroEt
  }, [ijroEt])

  useEffect(() => {
    if (!("speechSynthesis" in window)) return
    const navbatRef = navbat
    // Ovozlar ro'yxati ba'zi brauzerlarda kechikib yuklanadi
    const kirill =
      document.documentElement.lang === "uz-Cyrl" ||
      /[Ѐ-ӿ]/.test(document.querySelector("article.oqish-matn")?.textContent?.slice(0, 400) ?? "")
    const h = () => {
      const { ovozlar: r, aslTilda: a } = mosOvozlar(matnTili, kirill)
      setOvozlar(r)
      setAslTilda(a || r.length === 0 ? a : false)
      const saqlangan = localStorage.getItem(tanlovKaliti(matnTili))
      setTanlangan((r.find((v) => v.voiceURI === saqlangan) ?? r[0])?.voiceURI ?? null)
    }
    const tm = setTimeout(h, 0)
    window.speechSynthesis.addEventListener?.("voiceschanged", h)
    return () => {
      clearTimeout(tm)
      window.speechSynthesis.removeEventListener?.("voiceschanged", h)
      navbatRef.current++
      window.speechSynthesis.cancel()
    }
  }, [matnTili])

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

  /** Ovozli o'qishni ko'rinib turgan xatboshidan boshlaydi */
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

  /** Tanlangan ovozni eslab qoladi va namunani eshittiradi (o'qiyotgan bo'lsa — yangi ovozda davom etadi) */
  function ovozniTanla(v: SpeechSynthesisVoice) {
    localStorage.setItem(tanlovKaliti(matnTili), v.voiceURI)
    setTanlangan(v.voiceURI)
    setOvozMenyu(false)
    if (holat !== "toxtagan") ijroEt(joriyIdx.current)
    else {
      // Ovozni eshittirib ko'rsatamiz
      const synth = window.speechSynthesis
      synth.cancel()
      const u = new SpeechSynthesisUtterance(
        matnTili === "ru"
          ? "Здравствуйте! Я буду читать эту книгу."
          : matnTili === "en"
            ? "Hello! I will read this book for you."
            : "Assalomu alaykum! Kitobni men o'qib beraman."
      )
      u.voice = v
      u.lang = v.lang
      u.rate = tezlikRef.current
      synth.speak(u)
    }
  }

  /** O'qish tezligini navbatdagi qiymatga almashtiradi (0.75× … 2×) */
  function tezlikniAlmashtir() {
    const keyingi = TEZLIKLAR[(TEZLIKLAR.indexOf(tezlik) + 1) % TEZLIKLAR.length]
    setTezlik(keyingi)
    tezlikRef.current = keyingi
    if (holat === "oqiyapti") ijroEt(joriyIdx.current)
  }

  const btn =
    "flex size-10 shrink-0 items-center justify-center rounded-lg sm:size-11 text-[var(--r-muted)] transition-colors hover:bg-[var(--r-accent-soft)] hover:text-[var(--r-text)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-40"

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
                  <button
                    type="button"
                    onClick={() => setOvozMenyu((v) => !v)}
                    aria-label={t("Ovozni tanlash")}
                    title={t("Ovozni tanlash")}
                    aria-expanded={ovozMenyu}
                    disabled={ovozlar.length === 0}
                    className={cn(btn, ovozMenyu && "bg-[var(--r-accent-soft)] text-[var(--r-text)]")}
                  >
                    <UserRound className="size-5" />
                  </button>
                  <button
                    type="button"
                    className={btn}
                    aria-label={t("Yopish")}
                    onClick={() => (toxtat(), setOchiq(false), setOvozMenyu(false))}
                  >
                    <X className="size-5" />
                  </button>
                </div>
                {ovozMenyu && ovozlar.length > 0 && (
                  <ul
                    role="listbox"
                    aria-label={t("Ovozni tanlash")}
                    className="mb-1 flex max-h-64 w-72 max-w-full flex-col gap-0.5 overflow-y-auto border-t border-[var(--r-border)] pt-1.5"
                  >
                    {ovozlar.map((v) => {
                      const j = jins(v)
                      const faol = v.voiceURI === tanlangan
                      return (
                        <li key={v.voiceURI}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={faol}
                            onClick={() => ovozniTanla(v)}
                            className={cn(
                              "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-[var(--r-accent-soft)]",
                              faol && "bg-[var(--r-accent-soft)]"
                            )}
                          >
                            <span
                              className={cn(
                                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                                j === "ayol"
                                  ? "bg-pink-500/15 text-pink-600 dark:text-pink-300"
                                  : j === "erkak"
                                    ? "bg-sky-500/15 text-sky-600 dark:text-sky-300"
                                    : "bg-[var(--r-accent-soft)] text-[var(--r-muted)]"
                              )}
                              aria-hidden="true"
                            >
                              {j === "ayol" ? "♀" : j === "erkak" ? "♂" : "•"}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-medium text-[var(--r-text)]">{ovozNomi(v)}</span>
                              <span className="block truncate text-[11px] text-[var(--r-muted)]">
                                {j === "ayol" ? t("Ayol ovozi") : j === "erkak" ? t("Erkak ovozi") : t("Ovoz")} · {v.lang}
                              </span>
                            </span>
                            {faol && <Check className="size-4 shrink-0 text-[var(--r-accent)]" />}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
                {!aslTilda && (
                  <p className="max-w-72 px-2 pb-1 text-center text-[11px] leading-snug text-[var(--r-muted)]">
                    {matnTili === "uz"
                      ? t("Qurilmangizda o'zbekcha ovoz yo'q — yaqin tildagi ovoz ishlatilmoqda.")
                      : t("Qurilmangizda bu tildagi ovoz topilmadi.")}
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
