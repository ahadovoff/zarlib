"use client"

import { useEffect, useRef } from "react"

/**
 * Qor yog'ishi (canvas). Butun ekranni qoplaydi, lekin bosishlarga xalaqit bermaydi.
 * - Uch qatlamli chuqurlik: uzoqdagi mayda va sekin, yaqindagi katta va tez parchalar.
 * - Katta parchalarning bir qismi — olti qirrali aylanadigan qor yulduzchalari.
 * - Shamol o'zi to'lqinlanadi, sichqoncha harakati esa shamolni o'sha tomonga suradi,
 *   kursor yaqinidagi parchalar undan qochadi.
 * - Sahifa aylantirilganda yaqin parchalar tezroq siljiydi (parallaks).
 * - html.qor-yoq bo'lsa (foydalanuvchi o'chirgan) yoki prefers-reduced-motion — chizilmaydi.
 * - Varaq ko'rinmayotganda to'xtaydi.
 */

type Parcha = {
  x: number
  y: number
  z: number // 0 — uzoq, 1 — yaqin
  r: number
  tezlik: number
  faza: number
  tebranish: number
  yulduz: boolean
  burchak: number
  aylanish: number
}

const QOR_YOQ = "qor-yoq"

export function QorYogishi() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const root = document.documentElement
    const kamHarakat = matchMedia("(prefers-reduced-motion: reduce)")
    // Telefon va planshetlarda yengilroq: kamroq parcha, past aniqlik, 30 kadr/soniya — batareya va tezlik uchun
    const yengil = matchMedia("(pointer: coarse), (max-width: 768px)").matches

    let w = 0
    let h = 0
    let dpr = 1
    const parchalar: Parcha[] = []
    let raf = 0
    let oxirgi = 0
    let shamol = 0
    let shamolTurtki = 0
    let sichqon = { x: -9999, y: -9999, vx: 0 }
    let oxirgiScroll = window.scrollY

    const yangiParcha = (yuqoridan: boolean): Parcha => {
      const z = Math.random() ** 1.6 // ko'pchiligi uzoqda
      const yulduz = z > 0.72 && Math.random() < 0.45
      return {
        x: Math.random() * w,
        y: yuqoridan ? -10 - Math.random() * 40 : Math.random() * h,
        z,
        r: yulduz ? 3.2 + z * 3.4 : 0.7 + z * 2.6,
        tezlik: 18 + z * 62, // px/soniya
        faza: Math.random() * Math.PI * 2,
        tebranish: 6 + Math.random() * 22,
        yulduz,
        burchak: Math.random() * Math.PI,
        aylanish: (Math.random() - 0.5) * 1.2,
      }
    }

    const olcham = () => {
      dpr = Math.min(window.devicePixelRatio || 1, yengil ? 1.25 : 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const soni = Math.round(Math.min(yengil ? 90 : 220, Math.max(50, (w * h) / (yengil ? 9000 : 8000))))
      if (parchalar.length > soni) parchalar.length = soni
      while (parchalar.length < soni) parchalar.push(yangiParcha(false))
    }

    const yulduzChiz = (p: Parcha, rang: string) => {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.burchak)
      ctx.strokeStyle = rang
      ctx.lineWidth = Math.max(0.8, p.r * 0.18)
      ctx.lineCap = "round"
      ctx.beginPath()
      for (let i = 0; i < 6; i++) {
        ctx.moveTo(0, 0)
        ctx.lineTo(0, -p.r)
        // har bir nurdagi kichik shoxchalar
        ctx.moveTo(0, -p.r * 0.55)
        ctx.lineTo(p.r * 0.28, -p.r * 0.78)
        ctx.moveTo(0, -p.r * 0.55)
        ctx.lineTo(-p.r * 0.28, -p.r * 0.78)
        ctx.rotate(Math.PI / 3)
      }
      ctx.stroke()
      ctx.restore()
    }

    const kadr = (vaqt: number) => {
      raf = requestAnimationFrame(kadr)
      if (yengil && oxirgi && vaqt - oxirgi < 30) return
      const dt = Math.min(0.05, (vaqt - (oxirgi || vaqt)) / 1000)
      oxirgi = vaqt

      // Shamol: sekin to'lqin + sichqoncha turtkisi (asta so'nadi)
      shamolTurtki *= 0.97
      const maqsad = Math.sin(vaqt / 5200) * 14 + Math.sin(vaqt / 1900) * 5 + shamolTurtki
      shamol += (maqsad - shamol) * 0.03

      const qorongi = root.classList.contains("dark")
      ctx.clearRect(0, 0, w, h)

      for (const p of parchalar) {
        p.faza += dt * (0.6 + p.z)
        p.y += p.tezlik * dt
        p.x += (shamol * (0.4 + p.z) + Math.sin(p.faza) * p.tebranish * 0.6) * dt
        p.burchak += p.aylanish * dt

        // Kursordan qochish
        const dx = p.x - sichqon.x
        const dy = p.y - sichqon.y
        const d2 = dx * dx + dy * dy
        if (d2 < 8100) {
          const d = Math.sqrt(d2) || 1
          const kuch = (1 - d / 90) * 140 * dt * (0.5 + p.z)
          p.x += (dx / d) * kuch
          p.y += (dy / d) * kuch * 0.6
        }

        if (p.y > h + 12) Object.assign(p, yangiParcha(true))
        if (p.x > w + 12) p.x = -12
        else if (p.x < -12) p.x = w + 12

        const alfa = 0.35 + p.z * 0.6
        const rang = qorongi ? `rgb(255 255 255 / ${alfa})` : `rgb(120 156 210 / ${alfa * 0.9})`
        if (p.yulduz) {
          yulduzChiz(p, rang)
        } else {
          ctx.fillStyle = rang
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    const ishlasinmi = () => !root.classList.contains(QOR_YOQ) && !kamHarakat.matches && !document.hidden

    const yangila = () => {
      if (ishlasinmi()) {
        if (!raf) {
          oxirgi = 0
          canvas.style.opacity = "1"
          raf = requestAnimationFrame(kadr)
        }
      } else {
        cancelAnimationFrame(raf)
        raf = 0
        canvas.style.opacity = "0"
      }
    }

    const onMove = (e: PointerEvent) => {
      const vx = e.clientX - (sichqon.x < -9000 ? e.clientX : sichqon.x)
      sichqon = { x: e.clientX, y: e.clientY, vx }
      shamolTurtki = Math.max(-60, Math.min(60, shamolTurtki + vx * 0.25))
    }
    const onLeave = () => {
      sichqon = { x: -9999, y: -9999, vx: 0 }
    }
    const onScroll = () => {
      const farq = window.scrollY - oxirgiScroll
      oxirgiScroll = window.scrollY
      if (!raf || Math.abs(farq) > 400) return
      for (const p of parchalar) {
        p.y -= farq * p.z * 0.35
        if (p.y < -12) p.y += h + 24
        else if (p.y > h + 12) p.y -= h + 24
      }
    }

    olcham()
    yangila()

    const kuzatuvchi = new MutationObserver(yangila)
    kuzatuvchi.observe(root, { attributes: true, attributeFilter: ["class"] })
    window.addEventListener("resize", olcham)
    window.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    window.addEventListener("scroll", onScroll, { passive: true })
    document.addEventListener("visibilitychange", yangila)
    kamHarakat.addEventListener("change", yangila)

    return () => {
      cancelAnimationFrame(raf)
      kuzatuvchi.disconnect()
      window.removeEventListener("resize", olcham)
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("scroll", onScroll)
      document.removeEventListener("visibilitychange", yangila)
      kamHarakat.removeEventListener("change", yangila)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[45] size-full opacity-0 transition-opacity duration-700"
    />
  )
}
