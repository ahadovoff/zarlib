"use client"

import { useEffect, useRef, useState } from "react"

import { LogoMark } from "@/components/logo"
import { useT } from "@/components/til-provider"

/**
 * Kirish ekrani (bosh sahifa va /kirish da): 1) video, 2) yakuniy ekran — logo, yozuvlar va "Davom etish".
 * Sayt FAQAT "Davom etish" bosilganda ochiladi: video tugasa, "O'tkazib yuborish" yoki Esc bosilsa,
 * video yuklanmasa yoki tiqilib qolsa — yakuniy ekranga o'tiladi, u o'zi yopilmaydi.
 * Orqada butun intro davomida tilla zarrachalar suzib yuradi (canvas).
 *
 * Chiqish-chiqmasligini app/layout.tsx <head> dagi skript sahifa chizilishidan OLDIN hal qiladi
 * (html ga "intro-on" klassi) — shuning uchun miltillash yo'q. Bu qatlam server HTML ida bor,
 * lekin faqat html.intro-on da ko'rinadi (globals.css). Sayt ichida Link bilan "/" ga
 * qaytilganda klass yo'q — komponent hech narsa qilmaydi.
 */
export function Intro() {
  const boxRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const skipRef = useRef<HTMLButtonElement>(null)
  const davomRef = useRef<HTMLButtonElement>(null)
  const [yoq, setYoq] = useState(false)
  const t = useT()

  useEffect(() => {
    const root = document.documentElement
    const box = boxRef.current
    const video = videoRef.current
    const canvas = canvasRef.current
    const skip = skipRef.current
    const davom = davomRef.current
    if (!box || !video || !canvas || !skip || !davom || !root.classList.contains("intro-on")) {
      setYoq(true)
      return
    }
    ;(window as unknown as { __zarlibIntro?: boolean }).__zarlibIntro = true

    const kamHarakat = matchMedia("(prefers-reduced-motion: reduce)").matches
    let aktiv = true // shu effekt hali amaldami (React dev rejimidagi ikki marta ishga tushish uchun)
    let bosqich: "video" | "yakun" | "yopildi" = "video"
    let maxTimer = 0
    let startTimer = 0
    let tozalandi = false

    /* ---------- Tilla zarrachalar (fon) ---------- */
    const fon = zarrachalar(canvas, kamHarakat)

    const videoniToxtat = () => {
      try {
        video.pause()
        video.removeAttribute("src")
        video.load()
      } catch {
        /* */
      }
    }

    const tozala = () => {
      if (tozalandi) return
      tozalandi = true
      fon.toxtat()
      videoniToxtat()
      setYoq(true)
    }

    /** 2-bosqich: video so'nadi, logo va "Davom etish" paydo bo'ladi. Qatlam yopilmaydi. */
    const yakunga = () => {
      if (bosqich !== "video" || !aktiv) return
      bosqich = "yakun"
      clearTimeout(startTimer)
      clearTimeout(maxTimer)
      box.classList.remove("playing")
      box.classList.add("yakun")
      // Faqat to'xtatamiz: video.load() bilan resursni bo'shatish asosiy oqimni bir lahza band qiladi
      // (telefonda yozuvlar chiqayotganda qotish bo'lardi) — to'liq tozalash qatlam yopilganda
      try {
        video.pause()
      } catch {
        /* */
      }
      setTimeout(() => {
        if (bosqich === "yakun") davom.focus({ preventScroll: true })
      }, kamHarakat ? 0 : 750)
    }

    /** Sayt ochiladi — faqat "Davom etish" tugmasidan */
    const yop = () => {
      if (bosqich !== "yakun" || !aktiv) return
      bosqich = "yopildi"
      removeEventListener("keydown", onKey)
      root.classList.remove("intro-on")
      box.classList.add("leaving")
      box.addEventListener("transitionend", tozala, { once: true })
      setTimeout(tozala, 1600) // transitionend kelmasa ham
    }

    const onKey = (e: KeyboardEvent) => {
      // Esc — faqat videoni o'tkazib yuboradi (saytni ochmaydi)
      if (e.key === "Escape") {
        e.preventDefault()
        yakunga()
        return
      }
      // Fokus qatlam ichida qoladi: Tab faqat ko'rinib turgan tugmalar orasida aylanadi
      if (e.key === "Tab") {
        e.preventDefault()
        const tugmalar = bosqich === "video" ? [skip] : [davom]
        tugmalar[0].focus({ preventScroll: true })
      }
    }
    const onSkip = () => yakunga()
    const onDavom = () => yop()
    const onPlaying = () => {
      clearTimeout(startTimer)
      box.classList.add("playing")
      const d = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5
      box.style.setProperty("--intro-dur", `${d}s`)
      // Video tiqilib qolsa ham yakuniy ekranga o'tamiz
      clearTimeout(maxTimer)
      maxTimer = window.setTimeout(yakunga, (d + 3) * 1000)
    }

    addEventListener("keydown", onKey)
    skip.addEventListener("click", onSkip)
    davom.addEventListener("click", onDavom)
    video.addEventListener("error", yakunga)
    video.addEventListener("ended", yakunga)
    video.addEventListener("playing", onPlaying, { once: true })

    if (kamHarakat) {
      // Harakatni kamaytirish yoqilgan: videosiz, darhol statik yakuniy ekran
      box.classList.add("statik")
      yakunga()
    } else {
      // 4 soniyada boshlanmasa (sekin internet, autoplay taqiqlangan) — yakuniy ekranni ko'rsatamiz
      startTimer = window.setTimeout(yakunga, 4000)
      video.muted = true
      video.defaultMuted = true
      video.playsInline = true
      video.setAttribute("muted", "")
      video.setAttribute("playsinline", "")
      video.setAttribute("webkit-playsinline", "")
      const tik = window.matchMedia("(orientation: portrait)").matches
      video.src = tik ? "/media/intro_mobil.mp4" : "/media/intro.mp4"
      video.play()?.catch(yakunga)
      skip.focus({ preventScroll: true })
    }

    return () => {
      aktiv = false
      clearTimeout(startTimer)
      clearTimeout(maxTimer)
      fon.toxtat()
      removeEventListener("keydown", onKey)
      skip.removeEventListener("click", onSkip)
      davom.removeEventListener("click", onDavom)
      video.removeEventListener("error", yakunga)
      video.removeEventListener("ended", yakunga)
      video.removeEventListener("playing", onPlaying)
      // Haqiqatan sahifadan chiqib ketilgan bo'lsa (qatlam DOM dan olingan) — aylantirishni qaytaramiz
      setTimeout(() => {
        if (!box.isConnected) root.classList.remove("intro-on")
      }, 0)
    }
  }, [])

  if (yoq) return null

  return (
    <div ref={boxRef} className="zarlib-intro" role="dialog" aria-modal="true" aria-label={t("ZARLIB kirish ekrani")}>
      <canvas ref={canvasRef} className="intro-fon" aria-hidden="true" />
      <video ref={videoRef} aria-hidden="true" tabIndex={-1} muted playsInline preload="auto" />

      <button ref={skipRef} type="button" className="intro-skip">
        {t("O'tkazib yuborish")} <span aria-hidden="true">→</span>
      </button>

      <div className="intro-yakun">
        <div className="intro-logo">
          <LogoMark className="size-24 text-[#f5efe3] sm:size-28" />
        </div>
        <p className="intro-kicker">{t("O'zbek adabiyoti onlayn kutubxonasi")}</p>
        <h2 className="intro-sarlavha">
          {t("Zar kabi qimmatli")} <span>{t("kitoblar")}</span>
        </h2>
        <p className="intro-matn">{t("Bepul o'qing, saqlang va kashf eting.")}</p>
        <button ref={davomRef} type="button" className="intro-davom">
          {t("Davom etish")} <span aria-hidden="true">→</span>
        </button>
        <p className="intro-versiya" aria-hidden="true">
          zarlib
        </p>
      </div>

      <div className="intro-bar" aria-hidden="true">
        <i />
      </div>
    </div>
  )
}

/**
 * Fondagi tilla zarrachalar: mayda kvadratchalar sekin suzadi va miltillaydi, markazdan bir nechta
 * kattaroqlari "logodan uchib chiqqandek" yuqoriga ko'tariladi. Varaq ko'rinmasa to'xtaydi.
 * kamHarakat bo'lsa — bir marta, harakatsiz chiziladi.
 */
function zarrachalar(canvas: HTMLCanvasElement, kamHarakat: boolean) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return { toxtat: () => {} }

  type Z = { x: number; y: number; s: number; a: number; burchak: number; aylanish: number; vx: number; vy: number; faza: number; uchuvchi: boolean }
  let w = 0
  let h = 0
  let raf = 0
  let oxirgi = 0
  let zlar: Z[] = []
  let dpr = 1

  const yangi = (uchuvchi: boolean, boshidan: boolean): Z => ({
    x: uchuvchi ? w / 2 + (Math.random() - 0.5) * Math.min(w, 260) : Math.random() * w,
    y: uchuvchi ? h * (0.42 + Math.random() * 0.12) : boshidan ? Math.random() * h : h + 12,
    s: uchuvchi ? 8 + Math.random() * 6 : 3 + Math.random() * 7,
    a: uchuvchi ? 0.35 + Math.random() * 0.25 : 0.15 + Math.random() * 0.45,
    burchak: Math.random() * Math.PI,
    aylanish: (Math.random() - 0.5) * 0.5,
    vx: (Math.random() - 0.5) * 8,
    vy: uchuvchi ? -(14 + Math.random() * 18) : -(4 + Math.random() * 10),
    faza: Math.random() * Math.PI * 2,
    uchuvchi,
  })

  const olcham = () => {
    // Zarrachalar baribir mayda — telefonda oddiy aniqlik yetadi (iPhone'da 3x canvas juda og'ir)
    dpr = window.innerWidth < 640 ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    w = canvas.clientWidth
    h = canvas.clientHeight
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const soni = w < 640 ? 22 : 36
    zlar = Array.from({ length: soni }, (_, i) => yangi(i < 5, true))
  }

  const chiz = (dt: number, vaqt: number) => {
    ctx.clearRect(0, 0, w, h)
    for (const z of zlar) {
      if (dt) {
        z.x += z.vx * dt
        z.y += z.vy * dt
        z.burchak += z.aylanish * dt
        if (z.y < -20 || z.x < -20 || z.x > w + 20) Object.assign(z, yangi(z.uchuvchi, false))
      }
      // Yuqoriga ko'tarilgan sari xiralashadi; ba'zilari sekin miltillaydi
      const balandlik = z.uchuvchi ? Math.max(0, Math.min(1, z.y / (h * 0.5))) : 1
      const miltillash = 0.65 + 0.35 * Math.sin(vaqt / 900 + z.faza)
      const cos = Math.cos(z.burchak) * dpr
      const sin = Math.sin(z.burchak) * dpr
      ctx.setTransform(cos, sin, -sin, cos, z.x * dpr, z.y * dpr)
      ctx.globalAlpha = z.a * miltillash * balandlik
      ctx.fillStyle = z.uchuvchi ? "#e3c98d" : "#d4a24c"
      ctx.fillRect(-z.s / 2, -z.s / 2, z.s, z.s)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalAlpha = 1
  }

  // Sekin suzish uchun ~30 kadr/s yetadi — telefonda protsessor ikki baravar kam band bo'ladi
  const kadrOraligi = 1000 / 30
  const kadr = (vaqt: number) => {
    raf = requestAnimationFrame(kadr)
    if (oxirgi && vaqt - oxirgi < kadrOraligi - 2) return
    const dt = Math.min(0.08, (vaqt - (oxirgi || vaqt)) / 1000)
    oxirgi = vaqt
    chiz(dt, vaqt)
  }

  const korinish = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf)
      raf = 0
    } else if (!raf) {
      oxirgi = 0
      raf = requestAnimationFrame(kadr)
    }
  }

  olcham()
  if (kamHarakat) {
    chiz(0, 0)
    return { toxtat: () => {} }
  }
  raf = requestAnimationFrame(kadr)
  window.addEventListener("resize", olcham)
  document.addEventListener("visibilitychange", korinish)

  return {
    toxtat: () => {
      cancelAnimationFrame(raf)
      raf = 0
      window.removeEventListener("resize", olcham)
      document.removeEventListener("visibilitychange", korinish)
    },
  }
}
