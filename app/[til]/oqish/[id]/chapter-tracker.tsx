"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef } from "react"

import { useT } from "@/components/til-provider"
import { isProgress, newest, readLocalBookProgress, writeLocalProgress, type Progress } from "@/lib/progress-shared"

import { xatboshigaOt } from "./belgilar-store"
import { useReader } from "./reader-context"

const SERVER_SAVE_MS = 5000 // bazaga ko'pi bilan 5 soniyada bir marta
const LOCAL_SAVE_MS = 800

/** Kitob ochilganda bir marta: bazadagi qolgan joy + avtomatik "O'qilmoqda" */
type OpenState = { loggedIn: boolean; server: Progress | null }
const opened = new Map<string, Promise<OpenState>>()
/** Qaysi kitoblar uchun qolgan joyga qaytish allaqachon bajarilgan (sahifa ochilgandan beri) */
const resumed = new Set<string>()
/** Boshqa bobga o'tib, shu foizga aylantirish kerak bo'lsa */
const pendingScroll = new Map<string, { bob: number; foiz: number }>()

/** Kitob ochilganda serverdan qolgan joyni so'raydi (har kitob uchun bir marta) */
function openBook(id: string): Promise<OpenState> {
  let p = opened.get(id)
  if (!p) {
    p = fetch(`/api/oqish/${id}`, { method: "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => ({ loggedIn: Boolean(d?.loggedIn), server: isProgress(d?.progress) ? d.progress : null }))
      .catch(() => ({ loggedIn: false, server: null }))
    opened.set(id, p)
  }
  return p
}

/** Bob qancha aylantirilgani (0..100 foiz) */
function scrollFoiz(): number {
  const max = document.documentElement.scrollHeight - window.innerHeight
  return max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 100
}

/** Bobni berilgan foizga aylantiradi (qolgan joyga qaytish uchun) */
function scrollToFoiz(foiz: number) {
  const max = document.documentElement.scrollHeight - window.innerHeight
  window.scrollTo({ top: (max * foiz) / 100, behavior: "instant" })
}

/**
 * Bob ichidagi o'qish jarayonini kuzatadi: umumiy foizni hisoblaydi, qolgan joyni
 * localStorage ga (har doim) va bazaga (kirgan bo'lsa, 5 soniyada bir marta va chiqishda) saqlaydi.
 * Birinchi ochilishda qolgan joyga qaytaradi.
 */
export function ChapterTracker({
  bookId,
  bob,
  jami,
  ulushlar,
  explicit,
  blok,
}: {
  bookId: string
  bob: number
  jami: number
  /** Har bir bob boshlanishigacha bo'lgan ulush (0..1), uzunligi jami+1 */
  ulushlar: number[]
  /** URL da ?bob= aniq berilganmi */
  explicit: boolean
  /** URL dagi ?blok= — shu xatboshiga aylantiriladi (xatcho'p/iqtibosdan kelinganda) */
  blok?: number
}) {
  const router = useRouter()
  const { setChapter, setUmumiy } = useReader()
  const ready = useRef(false)

  useEffect(() => {
    setChapter(bob, jami)
  }, [bob, jami, setChapter])

  useEffect(() => {
    let cancelled = false
    let loggedIn = false
    let latest: Progress | null = null
    let lastServerSave = 0
    let serverTimer: ReturnType<typeof setTimeout> | undefined
    let localTimer: ReturnType<typeof setTimeout> | undefined
    let raf = 0
    ready.current = false

    const umumiyOf = (foiz: number) => {
      const a = ulushlar[bob - 1] ?? 0
      const b = ulushlar[bob] ?? 1
      return Math.min(100, (a + (b - a) * (foiz / 100)) * 100)
    }

    const sendServer = (beacon = false) => {
      clearTimeout(serverTimer)
      if (!loggedIn || !latest) return
      lastServerSave = Date.now()
      const body = JSON.stringify({ bob: latest.bob, foiz: latest.foiz, umumiy: latest.umumiy })
      const url = `/api/oqish/${bookId}/joy`
      if (beacon && navigator.sendBeacon) navigator.sendBeacon(url, body)
      else void fetch(url, { method: "POST", body, keepalive: true }).catch(() => {})
    }

    const scheduleServer = () => {
      if (!loggedIn) return
      const wait = SERVER_SAVE_MS - (Date.now() - lastServerSave)
      clearTimeout(serverTimer)
      serverTimer = setTimeout(() => sendServer(), Math.max(0, wait))
    }

    const record = () => {
      raf = 0
      const foiz = scrollFoiz()
      const umumiy = umumiyOf(foiz)
      setUmumiy(umumiy)
      if (!ready.current) return
      latest = { bob, foiz: Math.round(foiz * 10) / 10, umumiy: Math.round(umumiy * 10) / 10, t: Date.now() }
      clearTimeout(localTimer)
      localTimer = setTimeout(() => latest && writeLocalProgress(bookId, latest), LOCAL_SAVE_MS)
      scheduleServer()
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(record)
    }
    const flush = () => {
      if (!ready.current || !latest) return
      writeLocalProgress(bookId, latest)
      sendServer(true)
    }
    const onVisibility = () => document.visibilityState === "hidden" && flush()

    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll, { passive: true })
    window.addEventListener("pagehide", flush)
    document.addEventListener("visibilitychange", onVisibility)

    // Qolgan joyga qaytish (faqat ochilgandagi birinchi bobda) yoki boshqa bobdan o'tib kelgan foizga
    void openBook(bookId).then(({ loggedIn: li, server }) => {
      if (cancelled) return
      loggedIn = li
      const pending = pendingScroll.get(bookId)
      pendingScroll.delete(bookId)
      if (blok !== undefined) {
        resumed.add(bookId)
        requestAnimationFrame(() => xatboshigaOt(blok))
      } else if (pending && pending.bob === bob) {
        requestAnimationFrame(() => scrollToFoiz(pending.foiz))
      } else if (!resumed.has(bookId)) {
        resumed.add(bookId)
        const best = newest(readLocalBookProgress(bookId), server)
        if (best && best.bob <= jami) {
          if (best.bob === bob) {
            requestAnimationFrame(() => scrollToFoiz(best.foiz))
          } else if (!explicit) {
            pendingScroll.set(bookId, { bob: best.bob, foiz: best.foiz })
            router.replace(`/oqish/${bookId}?bob=${best.bob}`, { scroll: false })
            return
          }
        }
      }
      // Aylantirish tugagach kuzatishni boshlaymiz (eski joy bob=1 bilan bosilib ketmasin)
      requestAnimationFrame(() => {
        if (cancelled) return
        ready.current = true
        record()
      })
    })

    return () => {
      cancelled = true
      flush() // bob almashganda yoki sahifadan chiqqanda
      clearTimeout(serverTimer)
      clearTimeout(localTimer)
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      window.removeEventListener("pagehide", flush)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [bookId, bob, jami, ulushlar, explicit, blok, router, setUmumiy])

  return null
}

/** Pastki panel: umumiy progress chizig'i */
export function OverallProgress() {
  const { umumiy } = useReader()
  const t = useT()
  const n = Math.round(umumiy)
  return (
    <div className="flex items-center gap-3">
      <div
        role="progressbar"
        aria-label={t("Kitob bo'yicha o'qilgan qism")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={n}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--r-accent-soft)]"
      >
        <div className="h-full rounded-full bg-[var(--r-accent)] transition-[width] duration-300" style={{ width: `${umumiy}%` }} />
      </div>
      <span className="w-10 text-right text-xs text-[var(--r-muted)] tabular-nums">{n}%</span>
    </div>
  )
}
