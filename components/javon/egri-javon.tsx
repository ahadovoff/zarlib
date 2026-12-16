"use client"

import Link from "next/link"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"

import { BookCover } from "@/components/book-cover"
import { useT } from "@/components/til-provider"
import { cn } from "@/lib/utils"

/** Javondagi bitta kitob (server tayyorlaydi, yil bo'yicha tartiblangan) */
export type JavonKitob = {
  id: string
  nomi: string
  muallif: string
  janr: string
  yil: string
  holat: "matn" | "mavjud"
  muqova?: string
  rang?: [string, string]
  qisqa: string
  sahifalar?: number
}

/*
 * Egri 3D javon. Kitob umurtqalari chuqurlikka ketuvchi yoy bo'ylab turadi: chetlarga qarab kichrayadi,
 * xiralashadi va zichlashadi. O'rtadagi kitob 3D da 90° burilib, muqovasi bilan qaraydi.
 * Hamma harakat bitta requestAnimationFrame siklida (React holati har kadrda o'zgarmaydi) va
 * Web Animations API orqali. Ochilganda muqovadan qog'oz varag'i o'sib, to'liq ekranli sahifaga aylanadi.
 */

const P = 1400 // CSS perspektivasi
const EASE = "cubic-bezier(.2,.8,.2,1)"
const PALITRA: [string, string][] = [
  ["#2f6b57", "#173a2e"],
  ["#3346a8", "#1a2560"],
  ["#b0482a", "#5e2414"],
  ["#7a3e8c", "#3f1d4a"],
  ["#a8741f", "#5a3c0c"],
  ["#2b2b27", "#111111"],
  ["#1d5a7a", "#0c2f42"],
  ["#8c2f3f", "#4a1520"],
]

const smooth = (x: number) => x * x * (3 - 2 * x)
const xira = (k: number, dt: number) => 1 - Math.exp(-k * dt)

/** Kitob muqovasi bo'lmasa — umurtqa uchun ranglar juftligi */
function rangi(k: JavonKitob, i: number): [string, string] {
  if (k.rang) return k.rang
  let h = 0
  for (const c of k.id) h = (h * 31 + c.charCodeAt(0)) | 0
  return PALITRA[Math.abs(h + i) % PALITRA.length]
}

/** 3D egri javon: kitoblar umurtqasi bilan turadi, aylantirish va bosish mumkin */
export function EgriJavon({ kitoblar, boshi = 0 }: { kitoblar: JavonKitob[]; boshi?: number }) {
  const t = useT()
  const N = kitoblar.length
  // Yoy to'lishi uchun kamida 24 ta "virtual" kitob (oz bo'lsa nusxalanadi)
  const nusxa = Math.max(1, Math.ceil(24 / Math.max(1, N)))
  const V = N * nusxa
  const virtual = Array.from({ length: V }, (_, v) => v)

  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const tasmaRef = useRef<(HTMLDivElement | null)[]>([])
  const umurtqaSoyaRef = useRef<(HTMLSpanElement | null)[]>([])
  const muqovaRef = useRef<(HTMLDivElement | null)[]>([])
  const muqovaSoyaRef = useRef<(HTMLSpanElement | null)[]>([])
  const soyaRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLButtonElement>(null)
  const nuqtaRef = useRef<HTMLSpanElement>(null)
  const kursorRef = useRef<HTMLDivElement>(null)
  const sarlavhaRef = useRef<HTMLDivElement>(null)
  const muallifRef = useRef<HTMLDivElement>(null)
  const metaRef = useRef<HTMLDivElement>(null)
  const varaqRef = useRef<HTMLDivElement>(null)
  const posterRef = useRef<SVGGElement>(null)

  // Har kadrda o'zgaradigan holat — ref ichida (React qayta chizmaydi)
  const h = useRef({
    s: boshi + N * Math.floor(nusxa / 2),
    T: boshi + N * Math.floor(nusxa / 2),
    W: 0,
    Hs: 0,
    H: 0,
    ws: 0,
    d: 0,
    gap: 0,
    U: 0,
    cy: 0,
    XS: [] as number[],
    faol: -1,
    mx: -1,
    my: -1,
    ichida: false,
    tiltX: 0,
    tiltY: 0,
    lift: [] as number[],
    hover: -1,
    drag: null as null | {
      x0: number
      T0: number
      surildi: boolean
      id: number
    },
    surildi: false,
    gildirak: 0 as ReturnType<typeof setTimeout> | 0,
    nuqta: 0,
    ochiq: false,
    kam: false,
  })

  const [detal, setDetal] = useState<number | null>(null)
  const [ochiq, setOchiq] = useState(false)

  const rel = useCallback(
    (v: number, s: number) => {
      let r = (((v - s) % V) + V) % V
      if (r >= V / 2) r -= V
      return r
    },
    [V],
  )

  /** Faol kitob indeksi (0..N-1) */
  const faolIndeks = useCallback(() => ((Math.round(h.current.T) % N) + N) % N, [N])

  // ---------- Sarlavha almashinuvi: niqob ichida pastdan/yuqoridan suriladi ----------
  const almashtir = useCallback((el: HTMLElement | null, matn: string, dir: number) => {
    if (!el) return
    const kam = h.current.kam
    const yangi = document.createElement("span")
    yangi.className = "block"
    yangi.textContent = matn
    const eskilar = Array.from(el.children) as HTMLElement[]
    for (const e of eskilar) e.style.position = "absolute"
    el.appendChild(yangi)
    if (kam || !dir) {
      eskilar.forEach((e) => e.remove())
      return
    }
    yangi.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: "translateY(0)" }], {
      duration: 650,
      easing: EASE,
      fill: "both",
    })
    for (const e of eskilar) {
      const a = e.animate(
        [
          {
            transform: getComputedStyle(e).transform === "none" ? "translateY(0)" : getComputedStyle(e).transform,
          },
          { transform: `translateY(${-dir * 105}%)` },
        ],
        { duration: 650, easing: EASE, fill: "both" },
      )
      a.onfinish = () => e.remove()
    }
  }, [])

  const yangila = useCallback(
    (dir: number) => {
      const k = kitoblar[faolIndeks()]
      if (!k) return
      almashtir(sarlavhaRef.current, k.nomi, dir)
      almashtir(muallifRef.current, k.muallif, dir)
      almashtir(metaRef.current, `${k.yil} — ${k.janr}`, dir)
    },
    [almashtir, faolIndeks, kitoblar],
  )

  const qadam = useCallback((n: number) => {
    if (h.current.ochiq) return
    h.current.T = Math.round(h.current.T) + n
  }, [])

  const ochish = useCallback(() => {
    if (h.current.ochiq) return
    h.current.T = Math.round(h.current.T)
    h.current.s = h.current.T
    h.current.ochiq = true
    setDetal(faolIndeks())
    setOchiq(true)
  }, [faolIndeks])

  const yopish = useCallback(() => {
    const varaq = varaqRef.current
    if (!h.current.ochiq || !varaq) return
    const v = ((Math.round(h.current.T) % V) + V) % V
    const r = muqovaRef.current[v]?.getBoundingClientRect()
    const iw = window.innerWidth
    const ih = window.innerHeight
    const ichki = r ? `inset(${r.top}px ${iw - r.right}px ${ih - r.bottom}px ${r.left}px round 6px)` : "inset(50% 50% 50% 50% round 6px)"
    const a = varaq.animate([{ clipPath: "inset(0 round 0)" }, { clipPath: ichki }], {
      duration: h.current.kam ? 1 : 850,
      easing: "cubic-bezier(.76,0,.18,1)",
      fill: "forwards",
    })
    a.onfinish = () => {
      varaq.getAnimations({ subtree: true }).forEach((x) => x.cancel())
      h.current.ochiq = false
      setOchiq(false)
    }
  }, [V])

  // ---------- Varaq ochilish animatsiyasi ----------
  useLayoutEffect(() => {
    const varaq = varaqRef.current
    if (!ochiq || !varaq || detal === null) return
    const kam = h.current.kam
    const v = ((Math.round(h.current.T) % V) + V) % V
    const r = muqovaRef.current[v]?.getBoundingClientRect()
    const iw = window.innerWidth
    const ih = window.innerHeight
    const ichki = r ? `inset(${r.top}px ${iw - r.right}px ${ih - r.bottom}px ${r.left}px round 6px)` : "inset(50% 50% 50% 50% round 6px)"
    varaq.animate([{ clipPath: ichki }, { clipPath: "inset(0 round 0)" }], {
      duration: kam ? 1 : 1050,
      easing: "cubic-bezier(.76,0,.18,1)",
      fill: "both",
    })
    varaq.querySelectorAll<HTMLElement>("[data-qator]").forEach((el, i) => {
      el.animate([{ transform: "translateY(110%)" }, { transform: "translateY(0)" }], {
        duration: kam ? 1 : 900,
        delay: kam ? 0 : 620 + i * 75,
        easing: EASE,
        fill: "both",
      })
    })
    varaq.querySelector<HTMLElement>("[data-yopish]")?.focus({ preventScroll: true })

    // Siyoh dog'lari: doiralar r=0 dan 720 gacha o'sadi, buzilish filtri ularni yirtiq dog'ga aylantiradi
    const doiralar = Array.from(posterRef.current?.querySelectorAll("circle") ?? [])
    const boshlanish = performance.now() + (kam ? -5000 : 520)
    let id = 0
    const chiz = (now: number) => {
      let tugadi = true
      for (const c of doiralar) {
        const kech = Number(c.dataset.kech ?? 0)
        const p = Math.min(1, Math.max(0, (now - boshlanish - kech) / 1250))
        if (p < 1) tugadi = false
        c.setAttribute("r", String(720 * (1 - Math.pow(1 - p, 3))))
      }
      if (!tugadi) id = requestAnimationFrame(chiz)
    }
    for (const c of doiralar) c.setAttribute("r", "0")
    id = requestAnimationFrame(chiz)
    return () => cancelAnimationFrame(id)
  }, [ochiq, detal, V])

  // ---------- Asosiy sikl ----------
  useEffect(() => {
    const sec = sectionRef.current
    if (!sec || N === 0) return
    const st = h.current
    st.kam = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    st.lift = new Array(V).fill(0)

    const olchov = () => {
      const r = sec.getBoundingClientRect()
      st.W = r.width
      st.Hs = r.height
      const tel = r.width < 768
      st.H = tel ? Math.min(r.width * 0.62, r.height * 0.4) : Math.min(r.height * 0.5, r.width * 0.3)
      st.cy = r.height * (tel ? 0.4 : 0.41)
      st.ws = st.H * 0.13
      st.d = (st.H * 2) / 3
      st.gap = st.H * 0.035
      st.U = st.H * (tel ? 1.05 : 1.3)
      const XS = [0]
      for (let u = 0; u < st.U * 3; u += 2) XS.push(XS[XS.length - 1] + 2 / (1 + Math.pow(u / st.U, 1.6)))
      st.XS = XS
      sec.style.setProperty("--H", `${st.H}px`)
      sec.style.setProperty("--ws", `${st.ws}px`)
      sec.style.setProperty("--d", `${st.d}px`)
      sec.style.setProperty("--cy", `${st.cy}px`)
    }
    olchov()
    const ro = new ResizeObserver(olchov)
    ro.observe(sec)

    const B = (r: number) => (Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : Math.sign(r) * 0.5)
    const F = (r: number) => r * (st.ws + st.gap) + (st.d - st.ws + 1.4 * st.gap) * B(r)
    const scl = (u: number) => 1 / (1 + Math.pow(Math.abs(u) / st.U, 1.6))
    const xsc = (u: number) => Math.sign(u) * st.XS[Math.min(st.XS.length - 1, Math.floor(Math.abs(u) / 2))]

    st.faol = faolIndeks()
    yangila(0)

    let oldin = performance.now()
    let id = 0
    const kadr = (now: number) => {
      const dt = Math.min(0.05, (now - oldin) / 1000)
      oldin = now
      // Prujina
      const k = st.drag?.surildi ? 18 : 5.2
      st.s = st.kam ? st.T : st.s + (st.T - st.s) * xira(k, dt)
      if (Math.abs(st.T - st.s) < 1e-4) st.s = st.T
      const aylana = V * 4
      if (Math.abs(st.s) > aylana) {
        const siljish = Math.round(st.s / V) * V
        st.s -= siljish
        st.T -= siljish
      }

      const f = ((Math.round(st.s) % N) + N) % N
      if (f !== st.faol) {
        const dir = Math.sign(st.T - st.s) || 1
        st.faol = f
        yangila(dir)
      }

      // Muqova og'ishi
      const tinch = Math.abs(st.T - st.s) < 0.3 && !st.ochiq
      const ustida = st.ichida && tinch && Math.abs(st.mx - st.W / 2) < 0.55 * st.d && Math.abs(st.my - st.cy) < 0.55 * st.H
      const tY = st.ichida ? (ustida ? ((st.mx - st.W / 2) / (0.55 * st.d)) * 8 : ((st.mx - st.W / 2) / st.W) * 4) : 0
      const tX = ustida ? (-(st.my - st.cy) / (st.H / 2)) * 5 : 0
      st.tiltY += (tY - st.tiltY) * xira(7, dt)
      st.tiltX += (tX - st.tiltX) * xira(7, dt)

      for (let v = 0; v < V; v++) {
        const el = tasmaRef.current[v]
        if (!el) continue
        const r = rel(v, st.s)
        const u = F(r)
        if (Math.abs(u) > st.U * 1.95) {
          if (el.style.display !== "none") el.style.display = "none"
          continue
        }
        if (el.style.display === "none") el.style.display = ""
        const o = smooth(Math.max(0, 1 - Math.abs(r)))
        const maqsad = st.hover === v && Math.abs(r) > 0.5 ? 1 : 0
        st.lift[v] = st.kam ? maqsad : st.lift[v] + (maqsad - st.lift[v]) * xira(12, dt)
        const sc = scl(u)
        const kk = 1 / sc
        const z = P * (1 - kk) + o * st.H * 0.1
        const x = xsc(u) * kk
        const y = (st.H * 0.5 * (1 - sc) * 0.42 + o * st.H * 0.012 - st.lift[v] * st.H * 0.05) * kk
        const rY = Math.sign(u) * Math.min(1, Math.abs(u) / st.U) * 26 * (1 - o) - 90 * o + st.tiltY * o
        const rX = st.tiltX * o
        el.style.transform = `translate3d(${x}px,${y}px,${z}px) rotateX(${rX}deg) rotateY(${rY}deg)`
        el.style.zIndex = String(Math.round(3000 + z))
        const us = umurtqaSoyaRef.current[v]
        if (us) us.style.opacity = String(Math.min(0.6, o * 0.55 + (1 - sc) * 0.32))
        const ms = muqovaSoyaRef.current[v]
        if (ms) ms.style.opacity = String((1 - o) * 0.82)
      }

      // Ijro halqasi
      const ring = ringRef.current
      if (ring) {
        const sc = st.ochiq ? 0 : smooth(Math.max(0, 1 - Math.abs(st.T - st.s) * 3))
        ring.style.transform = `translate(-50%,-50%) scale(${sc})`
        ring.style.left = `${st.W / 2 - st.d / 2 - 6}px`
        ring.style.top = `${st.cy + st.H * 0.36}px`
      }

      // Vaqt chizg'ichidagi nuqta
      const nq = nuqtaRef.current
      if (nq && N > 1) {
        const pos = ((st.s % N) + N) % N
        const lo = Math.floor(pos)
        const fr = pos - lo
        // Oxirgidan birinchiga o'tishda yarim yo'lda sakraydi
        const mq = lo === N - 1 ? (fr < 0.5 ? N - 1 : 0) : lo + fr
        const maqsad = mq / (N - 1)
        st.nuqta = Math.abs(maqsad - st.nuqta) > 0.2 || st.kam ? maqsad : st.nuqta + (maqsad - st.nuqta) * xira(14, dt)
        nq.style.left = `${st.nuqta * 100}%`
      }

      // Kursor
      const kur = kursorRef.current
      if (kur) {
        kur.style.transform = `translate3d(${st.mx}px,${st.my}px,0)`
        kur.dataset.holat = ustida ? "ochish" : st.hover >= 0 ? "umurtqa" : "oddiy"
      }

      id = requestAnimationFrame(kadr)
    }
    id = requestAnimationFrame(kadr)

    // ---------- Kiritish ----------
    const joy = (e: PointerEvent) => {
      const r = sec.getBoundingClientRect()
      st.mx = e.clientX - r.left
      st.my = e.clientY - r.top
    }
    const harakat = (e: PointerEvent) => {
      joy(e)
      st.ichida = true
      const tg = (e.target as HTMLElement).closest<HTMLElement>("[data-v]")
      st.hover = tg ? Number(tg.dataset.v) : -1
      if (tg && Math.abs(rel(st.hover, st.s)) < 0.5) st.hover = -1
      const kur = kursorRef.current
      if (kur) kur.classList.toggle("tugma", Boolean((e.target as HTMLElement).closest("button, a, [data-chizgich]")))
      if (st.drag && e.pointerId === st.drag.id) {
        const dx = e.clientX - st.drag.x0
        if (!st.drag.surildi && Math.abs(dx) > 5) st.drag.surildi = true
        if (st.drag.surildi) st.T = st.drag.T0 - dx / (st.ws + st.gap)
      }
    }
    const bosish = (e: PointerEvent) => {
      if (st.ochiq || (e.target as HTMLElement).closest("button, a, [data-chizgich]")) return
      st.drag = { x0: e.clientX, T0: st.T, surildi: false, id: e.pointerId }
    }
    const qoyish = () => {
      if (!st.drag) return
      st.surildi = st.drag.surildi
      if (st.drag.surildi) st.T = Math.round(st.T)
      st.drag = null
    }
    const chiqish = () => {
      st.ichida = false
      st.hover = -1
    }
    const gildirak = (e: WheelEvent) => {
      if (st.ochiq) return
      // Faqat javon chizig'i ustida — boshqa joyda sahifa odatdagidek aylanadi
      const r = sec.getBoundingClientRect()
      const y = e.clientY - r.top
      if (Math.abs(y - st.cy) > st.H / 2 + 50) return
      e.preventDefault()
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      st.T += (delta / (st.ws + st.gap)) * 0.5
      clearTimeout(st.gildirak)
      st.gildirak = setTimeout(() => (st.T = Math.round(st.T)), 160)
    }
    const tugmalar = (e: KeyboardEvent) => {
      const tg = e.target as HTMLElement
      if (tg.closest("input, textarea, select, [contenteditable=true]")) return
      if (e.key === "Escape" && st.ochiq) return yopish()
      if (st.ochiq) return
      if (e.key === "ArrowLeft") qadam(-1)
      else if (e.key === "ArrowRight") qadam(1)
      else if (e.key === "Enter" && !tg.closest("button, a")) ochish()
    }

    sec.addEventListener("pointermove", harakat)
    sec.addEventListener("pointerdown", bosish)
    sec.addEventListener("pointerleave", chiqish)
    window.addEventListener("pointerup", qoyish)
    window.addEventListener("pointercancel", qoyish)
    sec.addEventListener("wheel", gildirak, { passive: false })
    window.addEventListener("keydown", tugmalar)
    return () => {
      cancelAnimationFrame(id)
      ro.disconnect()
      clearTimeout(st.gildirak)
      sec.removeEventListener("pointermove", harakat)
      sec.removeEventListener("pointerdown", bosish)
      sec.removeEventListener("pointerleave", chiqish)
      window.removeEventListener("pointerup", qoyish)
      window.removeEventListener("pointercancel", qoyish)
      sec.removeEventListener("wheel", gildirak)
      window.removeEventListener("keydown", tugmalar)
    }
  }, [N, V, rel, faolIndeks, yangila, qadam, ochish, yopish])

  const tasmaBosildi = (v: number) => {
    const st = h.current
    if (st.surildi) {
      st.surildi = false
      return
    }
    const r = rel(v, st.s)
    if (Math.abs(r) < 0.5) ochish()
    else st.T = Math.round(st.T + r)
  }

  const chizgichBosildi = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.round(((e.clientX - r.left) / r.width) * (N - 1))
    const st = h.current
    const hozir = ((Math.round(st.T) % N) + N) % N
    let farq = i - hozir
    if (farq > N / 2) farq -= N
    if (farq < -N / 2) farq += N
    st.T = Math.round(st.T) + farq
  }

  const k = detal !== null ? kitoblar[detal] : null
  const belgiQadami = Math.max(1, Math.round(N / 9))

  return (
    <>
      <section
        ref={sectionRef}
        aria-roledescription={t("kitob javoni")}
        aria-label={t("Kitob javoni")}
        className="javon relative isolate h-[calc(100svh-7.5rem)] min-h-[34rem] bg-background w-full touch-pan-y overflow-hidden select-none"
        style={{
          perspective: `${P}px`,
          perspectiveOrigin: "50% var(--cy, 41%)",
        }}
      >
        {/* Qog'oz donadorligi */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-40 size-full opacity-50 mix-blend-multiply dark:opacity-20"
        >
          <filter id="javon-don">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix values="0 0 0 0 .45  0 0 0 0 .42  0 0 0 0 .38  0 0 0 .22 0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#javon-don)" />
        </svg>

        {/* Orqa fondagi nuqtali (halftone) katta harflar */}
        <span aria-hidden="true" className="javon-harf top-[10%] left-[2.4vw]">
          ZAR
        </span>
        <span aria-hidden="true" className="javon-harf top-[6%] right-[2.4vw]">
          LIB
        </span>

        {/* Pol soyasi */}
        <div
          ref={soyaRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 z-[5] -translate-x-1/2"
          style={{
            top: "calc(var(--cy) + var(--H) * .47 - var(--H) * .13)",
            width: "min(96vw, calc(var(--H) * 3.6))",
            height: "calc(var(--H) * .26)",
            background: "radial-gradient(50% 50% at 50% 40%, rgb(40 32 20 / .30), rgb(40 32 20 / .10) 55%, transparent 72%)",
          }}
        />

        {/* Javon */}
        <div ref={stageRef} className="absolute left-1/2 z-10 size-0" style={{ top: "var(--cy)", transformStyle: "preserve-3d" }}>
          {virtual.map((v) => {
            const kitob = kitoblar[v % N]
            const [c1, c2] = rangi(kitob, v % N)
            return (
              <div
                key={v}
                ref={(el) => {
                  tasmaRef.current[v] = el
                }}
                data-v={v}
                onClick={() => tasmaBosildi(v)}
                className="absolute top-0 left-0 size-0 cursor-pointer"
                style={{ transformStyle: "preserve-3d", display: "none" }}
              >
                {/* Umurtqa */}
                <div
                  className="absolute flex flex-col items-center justify-between overflow-hidden rounded-[2px] py-[0.9em] text-[#fdf6e3] [backface-visibility:hidden]"
                  style={{
                    width: "var(--ws)",
                    height: "var(--H)",
                    left: "calc(var(--ws) / -2)",
                    top: "calc(var(--H) / -2)",
                    transform: "translateZ(calc(var(--d) / 2))",
                    background: `linear-gradient(90deg, rgb(0 0 0 / .28), transparent 18%, rgb(255 255 255 / .08) 50%, transparent 82%, rgb(0 0 0 / .3)), linear-gradient(180deg, ${c1}, ${c2})`,
                    fontSize: "calc(var(--ws) * .3)",
                  }}
                >
                  <span className="text-[#f0b44c]">✦</span>
                  <span
                    className="line-clamp-1 max-h-[70%] font-heading font-bold [writing-mode:vertical-rl]"
                    style={{ fontSize: "1.05em" }}
                  >
                    {kitob.nomi}
                  </span>
                  <span className="max-h-[22%] truncate text-[0.62em] tracking-[0.12em] uppercase opacity-80 [writing-mode:vertical-rl]">
                    {kitob.muallif.split(" ").slice(-1)[0]}
                  </span>
                  <span
                    ref={(el) => {
                      umurtqaSoyaRef.current[v] = el
                    }}
                    className="pointer-events-none absolute inset-0 bg-black opacity-0"
                  />
                </div>
                {/* Muqova */}
                <div
                  ref={(el) => {
                    muqovaRef.current[v] = el
                  }}
                  className="absolute [backface-visibility:hidden]"
                  style={{
                    width: "var(--d)",
                    height: "var(--H)",
                    left: "calc(var(--d) / -2)",
                    top: "calc(var(--H) / -2)",
                    transform: "rotateY(90deg) translateZ(calc(var(--ws) / 2))",
                    boxShadow: "0 34px 60px -30px rgb(20 16 10 / .6)",
                  }}
                >
                  <BookCover book={kitob} className="h-full rounded-[3px] shadow-none" sizes="320px" />
                  <span
                    ref={(el) => {
                      muqovaSoyaRef.current[v] = el
                    }}
                    className="pointer-events-none absolute inset-0 rounded-[3px] bg-black"
                  />
                </div>
              </div>
            )
          })}
        </div>

        {/* Ijro (o'qish) halqasi */}
        <button
          ref={ringRef}
          type="button"
          onClick={ochish}
          aria-label={t("Kitobni ochish")}
          className="absolute z-20 flex size-11 items-center justify-center rounded-full border border-foreground bg-background/80 text-foreground backdrop-blur-sm"
          style={{ transform: "translate(-50%,-50%) scale(0)" }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 1l9 5-9 5z" fill="currentColor" />
          </svg>
        </button>

        {/* Sarlavha */}
        <div
          className="absolute inset-x-0 z-20 grid justify-items-center gap-2.5 px-4 text-center"
          style={{ top: "calc(var(--cy) + var(--H) / 2 + 3.4vh)" }}
        >
          <div
            ref={sarlavhaRef}
            aria-live="polite"
            className="relative w-[min(80vw,640px)] overflow-hidden font-heading text-[clamp(26px,3.2vw,44px)] leading-[1.15] font-bold text-foreground"
          />
          <div
            ref={muallifRef}
            className="relative w-[min(80vw,640px)] overflow-hidden text-[11px] font-semibold tracking-[0.22em] text-zar uppercase"
          />
          <span aria-hidden="true" className="h-px w-[18px] bg-foreground" />
          <div
            ref={metaRef}
            className="relative w-[min(80vw,640px)] overflow-hidden text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase"
          />
        </div>

        {/* O'qlar */}
        <button
          type="button"
          onClick={() => qadam(-1)}
          aria-label={t("Oldingi kitob")}
          className="absolute z-20 flex size-11 -translate-x-1/2 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted max-md:bottom-[118px] max-md:left-6 md:left-[calc(50%-min(19vw,250px))]"
          style={{ top: "calc(var(--cy) + var(--H) / 2 + 3.4vh + 4px)" }}
        >
          <svg width="24" height="12" viewBox="0 0 24 12" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
            <path d="M6 1L1 6l5 5M1 6h23" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => qadam(1)}
          aria-label={t("Keyingi kitob")}
          className="absolute z-20 flex size-11 -translate-x-1/2 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted max-md:right-6 max-md:translate-x-1/2 md:left-[calc(50%+min(19vw,250px))]"
          style={{ top: "calc(var(--cy) + var(--H) / 2 + 3.4vh + 4px)" }}
        >
          <svg width="24" height="12" viewBox="0 0 24 12" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
            <path d="M18 1l5 5-5 5M23 6H0" />
          </svg>
        </button>

        {/* Yillar chizg'ichi */}
        <div className="absolute inset-x-4 bottom-8 z-20 h-10 sm:inset-x-9 sm:bottom-10">
          <div className="absolute inset-x-0 top-3 h-px bg-foreground/75" />
          {kitoblar.map((kb, i) => {
            const katta = i % belgiQadami === 0 || i === N - 1
            const left = N > 1 ? (i / (N - 1)) * 100 : 50
            return (
              <span key={kb.id} aria-hidden="true">
                <span
                  className={cn("absolute top-3 w-px bg-foreground", katta ? "h-[13px] opacity-75" : "h-[7px] opacity-40")}
                  style={{ left: `${left}%` }}
                />
                {katta && (
                  <span
                    className={cn(
                      "absolute top-[30px] text-[9.5px] font-medium whitespace-nowrap text-foreground",
                      i === 0 ? "" : i === N - 1 ? "-translate-x-full" : "-translate-x-1/2",
                      i % (belgiQadami * 2) !== 0 && i !== N - 1 && "max-sm:hidden",
                    )}
                    style={{ left: `${left}%` }}
                  >
                    {kb.yil}
                  </span>
                )}
              </span>
            )
          })}
          <span
            ref={nuqtaRef}
            aria-hidden="true"
            className="absolute top-3 size-[9px] -translate-1/2 rounded-full bg-primary ring-2 ring-background"
          />
          <div data-chizgich role="presentation" onClick={chizgichBosildi} className="absolute inset-x-0 -top-2 h-12 cursor-pointer" />
        </div>

        {/* Maxsus kursor (sichqoncha bilan) */}
        <div ref={kursorRef} aria-hidden="true" className="javon-kursor">
          <span className="javon-kursor-halqa" />
          <span className="javon-kursor-nuqta" />
          <span className="javon-kursor-yozuv">{t("Ochish")}</span>
        </div>
      </section>

      {/* Batafsil varaq (section tashqarisida: perspective fixed elementni qamab qo'ymasin) */}
      <div
        ref={varaqRef}
        role="dialog"
        aria-modal="true"
        aria-label={k?.nomi}
        hidden={!ochiq}
        className="fixed inset-0 z-[60] overflow-y-auto bg-card text-card-foreground"
      >
        {k && (
          <div className="grid min-h-full gap-[4vw] px-5 pt-24 pb-14 md:grid-cols-2 md:pr-[6vw] md:pl-[7vw]">
            <button
              type="button"
              data-yopish
              onClick={yopish}
              className="absolute top-7 left-5 inline-flex h-9 items-center rounded-full border border-foreground/80 px-4 text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors hover:bg-foreground hover:text-background md:left-9"
            >
              {t("Yopish")}
            </button>
            <span className="absolute top-9 right-5 text-[11px] font-semibold tracking-[0.14em] text-zar uppercase md:right-9">
              ZARLIB — {t("Kitob javoni")}
            </span>

            <div className="order-2 flex max-w-[520px] flex-col justify-center gap-4 md:order-1">
              <Qator>
                <span className="text-[11px] font-semibold tracking-[0.24em] text-zar uppercase">{k.janr}</span>
              </Qator>
              <Qator>
                <h2 className="font-heading text-[clamp(40px,5vw,76px)] leading-[1.02] font-bold">{k.nomi}</h2>
              </Qator>
              <Qator>
                <p className="text-sm text-muted-foreground">
                  {k.muallif} / {k.yil}
                  {k.sahifalar ? ` / ${t("{n} bet", { n: k.sahifalar })}` : ""}
                </p>
              </Qator>
              <Qator>
                <p className="max-w-[42ch] font-[family-name:var(--font-noto-serif),Georgia,serif] text-[17px] leading-relaxed">
                  {k.qisqa}
                </p>
              </Qator>
              <Qator>
                <div className="flex flex-wrap gap-3 pt-2">
                  {k.holat === "matn" && (
                    <Link
                      href={`/oqish/${k.id}`}
                      className="inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
                    >
                      {t("O'qishni boshlash")}
                    </Link>
                  )}
                  <Link
                    href={`/kitob/${k.id}`}
                    className="inline-flex h-11 items-center rounded-full border border-foreground/80 px-6 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background"
                  >
                    {t("Batafsil")}
                  </Link>
                </div>
              </Qator>
            </div>

            <div className="order-1 flex items-center justify-center md:order-2">
              <svg viewBox="0 0 400 600" className="h-[46svh] w-auto md:h-[min(100%,78vh)]" aria-hidden="true">
                <defs>
                  <filter id="javon-siyoh" x="-20%" y="-20%" width="140%" height="140%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" seed="7" result="n" />
                    <feDisplacementMap in="SourceGraphic" in2="n" scale="120" xChannelSelector="R" yChannelSelector="G" />
                  </filter>
                  <mask id="javon-niqob">
                    <g ref={posterRef} filter="url(#javon-siyoh)" fill="#fff">
                      {[
                        [130, 220, 0],
                        [290, 400, 120],
                        [210, 80, 220],
                        [80, 510, 300],
                        [340, 170, 360],
                        [220, 575, 420],
                        [195, 315, 180],
                      ].map(([cx, cy, kech]) => (
                        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={0} data-kech={kech} />
                      ))}
                    </g>
                  </mask>
                  <linearGradient id="javon-rang" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor={rangi(k, detal ?? 0)[0]} />
                    <stop offset="1" stopColor={rangi(k, detal ?? 0)[1]} />
                  </linearGradient>
                </defs>
                <g mask="url(#javon-niqob)">
                  {k.muqova ? (
                    <image href={k.muqova} width="400" height="600" preserveAspectRatio="xMidYMid slice" />
                  ) : (
                    <>
                      <rect width="400" height="600" fill="url(#javon-rang)" />
                      <text x="200" y="300" textAnchor="middle" fill="#fdf6e3" fontSize="34" fontWeight="700">
                        {k.nomi}
                      </text>
                      <text x="200" y="350" textAnchor="middle" fill="#f0b44c" fontSize="16" letterSpacing="2">
                        {k.muallif.toUpperCase()}
                      </text>
                    </>
                  )}
                </g>
              </svg>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

/** Varaqdagi har bir qator o'z niqobida pastdan ko'tariladi */
function Qator({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden">
      <div data-qator>{children}</div>
    </div>
  )
}
