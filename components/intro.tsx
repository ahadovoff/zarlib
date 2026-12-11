"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Kirish videosi (bosh sahifa va /kirish da).
 * Chiqish-chiqmasligini app/layout.tsx <head> dagi skript sahifa chizilishidan OLDIN hal qiladi
 * (html ga "intro-on" klassi) — shuning uchun miltillash yo'q. Bu qatlam server HTML ida bor,
 * lekin faqat html.intro-on da ko'rinadi (globals.css). Sayt ichida Link bilan "/" ga
 * qaytilganda klass yo'q — komponent hech narsa qilmaydi.
 */
export function Intro() {
  const boxRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const skipRef = useRef<HTMLButtonElement>(null)
  const [yoq, setYoq] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    const box = boxRef.current
    const video = videoRef.current
    const skip = skipRef.current
    if (!box || !video || !skip || !root.classList.contains("intro-on")) {
      setYoq(true)
      return
    }
    ;(window as unknown as { __zarlibIntro?: boolean }).__zarlibIntro = true

    let aktiv = true // shu effekt hali amaldami (React dev rejimidagi ikki marta ishga tushish uchun)
    let done = false
    let maxTimer = 0
    let tozalandi = false

    const tozala = () => {
      if (tozalandi) return
      tozalandi = true
      try {
        video.pause()
        video.removeAttribute("src")
        video.load()
      } catch {
        /* */
      }
      setYoq(true)
    }

    /** instant — so'nishsiz, darhol (yuklanmasa / xato bo'lsa) */
    const finish = (instant: boolean) => {
      if (done || !aktiv) return
      done = true
      clearTimeout(startTimer)
      clearTimeout(maxTimer)
      removeEventListener("keydown", onKey)
      if (instant) {
        box.classList.add("instant")
        root.classList.remove("intro-on")
        tozala()
      } else {
        root.classList.remove("intro-on") // sayt ochiladi, qatlam so'nadi
        box.classList.add("leaving")
        box.addEventListener("transitionend", tozala, { once: true })
        setTimeout(tozala, 1600) // transitionend kelmasa ham
      }
    }

    // Faqat Esc — tasodifiy Enter / Bo'sh joy introni o'tkazib yubormasin
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        finish(false)
      }
    }
    const onSkip = () => finish(false)
    const onError = () => finish(true)
    const onEnded = () => finish(false)
    const onPlaying = () => {
      clearTimeout(startTimer)
      box.classList.add("playing")
      const d = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5
      box.style.setProperty("--intro-dur", `${d}s`)
      // Video tiqilib qolsa ham sayt ochilsin
      clearTimeout(maxTimer)
      maxTimer = window.setTimeout(() => finish(false), (d + 3) * 1000)
    }

    addEventListener("keydown", onKey)
    skip.addEventListener("click", onSkip)
    video.addEventListener("error", onError)
    video.addEventListener("ended", onEnded)
    video.addEventListener("playing", onPlaying, { once: true })

    // 4 soniyada boshlanmasa (sekin internet, autoplay taqiqlangan) — saytni darhol ko'rsatamiz
    const startTimer = window.setTimeout(() => finish(true), 4000)

    video.muted = true
    video.defaultMuted = true
    video.playsInline = true
    video.setAttribute("muted", "")
    video.setAttribute("playsinline", "")
    video.setAttribute("webkit-playsinline", "")
    const tik = window.matchMedia("(orientation: portrait)").matches
    video.src = tik ? "/media/intro_mobil.mp4" : "/media/intro.mp4"
    video.play()?.catch(() => finish(true))
    skip.focus({ preventScroll: true })

    return () => {
      aktiv = false
      clearTimeout(startTimer)
      clearTimeout(maxTimer)
      removeEventListener("keydown", onKey)
      skip.removeEventListener("click", onSkip)
      video.removeEventListener("error", onError)
      video.removeEventListener("ended", onEnded)
      video.removeEventListener("playing", onPlaying)
      // Haqiqatan sahifadan chiqib ketilgan bo'lsa (qatlam DOM dan olingan) — aylantirishni qaytaramiz
      setTimeout(() => {
        if (!box.isConnected) root.classList.remove("intro-on")
      }, 0)
    }
  }, [])

  if (yoq) return null

  return (
    <div ref={boxRef} className="zarlib-intro" role="dialog" aria-modal="true" aria-label="ZARLIB kirish videosi">
      <video ref={videoRef} aria-hidden="true" tabIndex={-1} muted playsInline preload="auto" />
      <button ref={skipRef} type="button" className="intro-skip">
        O&apos;tkazib yuborish <span aria-hidden="true">→</span>
      </button>
      <div className="intro-bar" aria-hidden="true">
        <i />
      </div>
    </div>
  )
}
