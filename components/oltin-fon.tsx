"use client"

import { useEffect, useRef } from "react"

/**
 * Saytning jonli foni (eski ZARLIB bosh sahifasidagi sahnadan): havoda aylanib uchayotgan oltin varaqlar,
 * yorug' chang zarralari va yuqoridan tushayotgan nur. Tungi rejimda — to'q ko'k osmon, kunduzgisida — fil suyagi rang.
 *
 * Tezlik uchun: telefonda zarralar ikki baravar kam va 30 kadr/soniya, varaq yashirin bo'lsa to'xtaydi,
 * "harakatni kamaytirish" yoqilgan bo'lsa — bitta qotgan kadr. Bosishlarga xalaqit bermaydi.
 */

type Varaq = {
  x: number
  y: number
  z: number
  size: number
  rot: number
  vr: number
  flip: number
  vf: number
  vx: number
  vy: number
  bend: number
  hue: number
}
type Chang = { x: number; y: number; z: number; s: number; vx: number; vy: number; tw: number; tws: number }
type Nur = { a: number; wid: number; ph: number }

/** Bir xil boshlang'ich son bilan har safar bir xil "tasodifiy" sonlar beradi */
function urug(seed: number) {
  let a = seed * 9301 + 49297
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Chang uchun bir marta chizilgan yorug' nuqta (har kadrda gradient yaratmaslik uchun) */
function nuqtaRasmi(markaz: string, orta: string, chet: string) {
  const c = document.createElement("canvas")
  c.width = c.height = 64
  const g = c.getContext("2d")!
  const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  rg.addColorStop(0, markaz)
  rg.addColorStop(0.25, orta)
  rg.addColorStop(1, chet)
  g.fillStyle = rg
  g.fillRect(0, 0, 64, 64)
  return c
}

const GLOW: [number, number] = [0.25, 0.45]

/** Fon rasmi: bulutlar ustidagi kutubxona (public/fon). null bo'lsa — rasmsiz, chizilgan osmon */
const RASM: string | null = "/fon/fon-1.webp"

/** Saytning jonli foni: rasm ustida uchayotgan oltin varaqlar, chang va nur (canvas) */
export function OltinFon() {
  const ref = useRef<HTMLCanvasElement>(null)
  const rasm = RASM

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const root = document.documentElement
    const kamHarakat = matchMedia("(prefers-reduced-motion: reduce)")
    const yengil = matchMedia("(pointer: coarse), (max-width: 768px)").matches
    const r = urug(1)
    const tunNuqta = nuqtaRasmi("rgba(255,236,190,1)", "rgba(232,196,120,0.55)", "rgba(201,164,92,0)")
    const kunNuqta = nuqtaRasmi("rgba(200,150,60,0.9)", "rgba(212,162,76,0.35)", "rgba(212,162,76,0)")

    let w = 1
    let h = 1
    let tun = root.classList.contains("dark")
    let fon: { g: CanvasGradient; rg: CanvasGradient } | null = null
    let t = 0
    let p = 0 // aylantirish ulushi (paralaks uchun)
    let mx = 0
    let my = 0

    const m = yengil ? 0.5 : 1
    const yangiVaraq = (boshida: boolean): Varaq => {
      const z = 0.25 + r() * 0.75
      return {
        x: r(),
        y: boshida ? r() * 1.2 - 0.1 : 1.15 + r() * 0.2,
        z,
        size: (40 + r() * 70) * (0.5 + z * 0.8),
        rot: r() * 6.28,
        vr: (r() - 0.5) * 0.5,
        flip: r() * 6.28,
        vf: 0.4 + r() * 1.1,
        vx: (r() - 0.5) * 0.02,
        vy: -(0.012 + r() * 0.03) * (0.5 + z),
        bend: 0.12 + r() * 0.2,
        hue: r(),
      }
    }
    const varaqlar = Array.from({ length: Math.round(13 * m) }, () => yangiVaraq(true))
    const changlar: Chang[] = Array.from({ length: Math.round(150 * m) }, () => ({
      x: r(),
      y: r(),
      z: 0.2 + r() * 0.8,
      s: 0.6 + r() * 2.2,
      vx: (r() - 0.5) * 0.008,
      vy: -0.004 - r() * 0.012,
      tw: r() * 6.28,
      tws: 0.6 + r() * 1.8,
    }))
    const nurlar: Nur[] = Array.from({ length: 3 }, (_, i) => ({ a: -0.5 + i * 0.28 + r() * 0.2, wid: 0.05 + r() * 0.08, ph: r() * 6.28 }))

    const olcham = () => {
      // Fon yumshoq — past aniqlikda chizib, CSS bilan cho'zamiz (ekranga chiqarish ancha arzon)
      const dpr = yengil ? 0.6 : 0.75
      w = Math.max(1, window.innerWidth)
      h = Math.max(1, window.innerHeight)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      fon = null
    }

    const fonChiz = () => {
      if (!fon) {
        const [gx, gy] = GLOW
        const g = ctx.createLinearGradient(0, 0, 0, h)
        const rg = ctx.createRadialGradient(w * gx, h * gy, 0, w * gx, h * gy, Math.max(w, h) * 0.75)
        if (tun) {
          g.addColorStop(0, "#0b1424")
          g.addColorStop(0.55, "#0f1a2e")
          g.addColorStop(1, "#0a1220")
          rg.addColorStop(0, "rgba(201,164,92,0.28)")
          rg.addColorStop(0.4, "rgba(150,110,50,0.08)")
          rg.addColorStop(1, "rgba(15,26,46,0)")
        } else {
          g.addColorStop(0, "#fbf8f1")
          g.addColorStop(0.55, "#f7f1e4")
          g.addColorStop(1, "#f3ead8")
          rg.addColorStop(0, "rgba(212,162,76,0.2)")
          rg.addColorStop(0.4, "rgba(212,162,76,0.06)")
          rg.addColorStop(1, "rgba(247,241,228,0)")
        }
        fon = { g, rg }
      }
      ctx.globalCompositeOperation = "source-over"
      ctx.globalAlpha = 1
      ctx.fillStyle = fon.g
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = fon.rg
      ctx.fillRect(0, 0, w, h)
    }

    const nurChiz = () => {
      const [gx] = GLOW
      ctx.globalCompositeOperation = tun ? "lighter" : "source-over"
      for (const nur of nurlar) {
        const a = nur.a + Math.sin(t * 0.15 + nur.ph) * 0.05 + p * 0.15
        const alfa = (0.05 + 0.035 * Math.sin(t * 0.4 + nur.ph)) * (tun ? 1 : 1.4)
        ctx.save()
        ctx.translate(w * gx, -h * 0.1)
        ctx.rotate(a)
        const len = h * 1.6
        const wid = w * nur.wid
        const g = ctx.createLinearGradient(0, 0, 0, len)
        const rang = tun ? "235,205,140" : "222,178,96"
        g.addColorStop(0, `rgba(${rang},${alfa})`)
        g.addColorStop(1, `rgba(${rang},0)`)
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(-wid * 0.2, 0)
        ctx.lineTo(wid * 0.2, 0)
        ctx.lineTo(wid, len)
        ctx.lineTo(-wid, len)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      }
    }

    const varaqChiz = (pg: Varaq) => {
      const par = (p - 0.5) * h * 0.5 * pg.z
      const x = pg.x * w + mx * 30 * pg.z
      const y = pg.y * h - par + my * 20 * pg.z
      const s = pg.size
      const hw = s * 0.36
      const hh = s * 0.5
      const fl = Math.cos(pg.flip)
      const light = 0.45 + 0.55 * Math.abs(fl)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(pg.rot)
      ctx.scale(Math.max(0.06, Math.abs(fl)), 1)
      ctx.globalAlpha = tun ? 0.25 + pg.z * 0.6 : 0.12 + pg.z * 0.33
      const bend = s * pg.bend * Math.sin(pg.flip * 0.5 + pg.hue * 3)
      const g = ctx.createLinearGradient(-hw, -hh, hw, hh)
      const L = (v: number) => Math.round(v * light)
      g.addColorStop(0, `rgb(${L(250)},${L(228)},${L(178)})`)
      g.addColorStop(0.5, `rgb(${L(222)},${L(186)},${L(112)})`)
      g.addColorStop(1, `rgb(${L(168)},${L(128)},${L(60)})`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(-hw, -hh)
      ctx.quadraticCurveTo(0, -hh + bend, hw, -hh)
      ctx.lineTo(hw, hh)
      ctx.quadraticCurveTo(0, hh + bend, -hw, hh)
      ctx.closePath()
      ctx.fill()
      if (pg.z > 0.45 && s > 40) {
        // Matn qatorlari
        ctx.strokeStyle = `rgba(90,62,20,${0.18 * light})`
        ctx.lineWidth = 1
        ctx.beginPath()
        for (let i = 0; i < 7; i++) {
          const ly = -hh * 0.7 + i * hh * 0.21
          const lw = hw * (i === 6 ? 0.9 : 1.5)
          ctx.moveTo(-hw * 0.75, ly + bend * 0.3)
          ctx.lineTo(-hw * 0.75 + lw, ly + bend * 0.3)
        }
        ctx.stroke()
      }
      ctx.strokeStyle = tun ? `rgba(255,240,205,${0.35 * light})` : `rgba(168,128,60,${0.35 * light})`
      ctx.lineWidth = 0.8
      ctx.stroke()
      ctx.restore()
    }

    const qadam = (dt: number) => {
      t += dt
      for (let i = 0; i < varaqlar.length; i++) {
        const pg = varaqlar[i]
        pg.x += pg.vx * dt
        pg.y += pg.vy * dt
        pg.rot += pg.vr * dt * 0.3
        pg.flip += pg.vf * dt
        if (pg.y < -0.25 || pg.x < -0.2 || pg.x > 1.2) varaqlar[i] = yangiVaraq(false)
      }
      for (const d of changlar) {
        d.x += d.vx * dt
        d.y += d.vy * dt * d.z
        d.tw += d.tws * dt
        if (d.y < -0.05) {
          d.y = 1.05
          d.x = r()
        }
        if (d.x < -0.05) d.x = 1.05
        else if (d.x > 1.05) d.x = -0.05
      }
    }

    const chiz = () => {
      if (rasm) ctx.clearRect(0, 0, w, h)
      else fonChiz()
      nurChiz()
      ctx.globalCompositeOperation = "source-over"
      const tartibli = varaqlar.slice().sort((a, b) => a.z - b.z)
      // Orqadagi varaqlar → chang → oldingi varaqlar (chuqurlik hissi)
      for (const pg of tartibli) if (pg.z < 0.6) varaqChiz(pg)
      ctx.globalCompositeOperation = tun ? "lighter" : "source-over"
      const nuqta = tun ? tunNuqta : kunNuqta
      const par = (p - 0.5) * h * 0.3
      for (const d of changlar) {
        ctx.globalAlpha = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(d.tw))) * d.z * (tun ? 1 : 0.7)
        const s = d.s * 6 * d.z
        ctx.drawImage(nuqta, d.x * w + mx * 14 * d.z - s / 2, d.y * h - par * d.z - s / 2, s, s)
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = "source-over"
      for (const pg of tartibli) if (pg.z >= 0.6) varaqChiz(pg)
      ctx.globalAlpha = 1
    }

    let raf = 0
    let oxirgi = 0
    const kadr = (now: number) => {
      raf = requestAnimationFrame(kadr)
      if (oxirgi && now - oxirgi < (yengil ? 40 : 30)) return // ~30 kadr/soniya (telefonda ~24) — sekin fon uchun yetarli
      const dt = Math.min(0.05, (now - (oxirgi || now)) / 1000)
      oxirgi = now
      qadam(dt)
      chiz()
    }
    const yangila = () => {
      const ishlasin = !kamHarakat.matches && !document.hidden
      if (ishlasin && !raf) {
        oxirgi = 0
        raf = requestAnimationFrame(kadr)
      } else if (!ishlasin && raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
      if (!ishlasin) chiz() // qotgan kadr
    }

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      p = max > 0 ? Math.min(1, window.scrollY / max) : 0
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      mx = e.clientX / w - 0.5
      my = e.clientY / h - 0.5
    }
    const onResize = () => {
      olcham()
      if (!raf) chiz()
    }
    // Kunduzgi/tungi rejim almashsa — ranglar ham almashadi
    const kuzatuvchi = new MutationObserver(() => {
      const yangi = root.classList.contains("dark")
      if (yangi !== tun) {
        tun = yangi
        fon = null
        if (!raf) chiz()
      }
    })
    kuzatuvchi.observe(root, { attributes: true, attributeFilter: ["class"] })

    olcham()
    onScroll()
    chiz()
    canvas.style.opacity = "1"
    yangila()
    window.addEventListener("resize", onResize)
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("visibilitychange", yangila)
    kamHarakat.addEventListener("change", yangila)
    return () => {
      cancelAnimationFrame(raf)
      kuzatuvchi.disconnect()
      window.removeEventListener("resize", onResize)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("visibilitychange", yangila)
      kamHarakat.removeEventListener("change", yangila)
    }
  }, [rasm])

  return (
    <>
      {rasm && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={rasm} alt="" className="size-full object-cover" />
          {/* Matn o'qilishi uchun ustidan parda: kunduzgi rejimda och, tungida to'q */}
          <div className="absolute inset-0 bg-[#f7f1e4]/65 dark:bg-[#0b1220]/50" />
        </div>
      )}
      <canvas
        ref={ref}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-dvh w-screen opacity-0 transition-opacity duration-700"
      />
    </>
  )
}
