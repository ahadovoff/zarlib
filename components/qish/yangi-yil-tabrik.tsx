"use client"

import { useT } from "@/components/til-provider"
import { useEffect, useState } from "react"
import { PartyPopper, TreePine, X } from "lucide-react"

/**
 * Yangi yil tabrigi: 1-dekabrdan 31-dekabrgacha — Yangi yilgacha qolgan vaqt (har soniya yangilanadi),
 * 1–14-yanvar — "Yangi yil muborak!". Boshqa vaqtda ko'rinmaydi.
 * Vaqtga bog'liq, shuning uchun faqat brauzerda chiziladi. Yopilsa — shu yil uchun eslab qolinadi.
 */
type Holat = { tur: "sanoq"; yil: number; qoldi: number } | { tur: "muborak"; yil: number } | null

function holatniTop(hozir: Date): Holat {
  const oy = hozir.getMonth()
  const yil = hozir.getFullYear()
  if (oy === 11) return { tur: "sanoq", yil: yil + 1, qoldi: new Date(yil + 1, 0, 1).getTime() - hozir.getTime() }
  if (oy === 0 && hozir.getDate() <= 14) return { tur: "muborak", yil }
  return null
}

const ikki = (n: number) => String(n).padStart(2, "0")

const kalitNomi = (h: NonNullable<Holat>) => `zarlib-tabrik-${h.yil}-${h.tur}`

function yopilganmi(h: NonNullable<Holat>): boolean {
  try {
    return localStorage.getItem(kalitNomi(h)) === "1"
  } catch {
    return false
  }
}

export function YangiYilTabrik() {
  const [holat, setHolat] = useState<Holat>(null)
  const t = useT()

  useEffect(() => {
    // Har soniya: vaqtni va "yopilgan"ligini qayta o'qiymiz (setState faqat taymer ichida)
    const yangila = () => {
      const h = holatniTop(new Date())
      setHolat(h && !yopilganmi(h) ? h : null)
    }
    const birinchi = setTimeout(yangila, 0)
    const t = setInterval(yangila, 1000)
    return () => {
      clearTimeout(birinchi)
      clearInterval(t)
    }
  }, [])

  if (!holat) return null

  const yop = () => {
    try {
      localStorage.setItem(kalitNomi(holat), "1")
    } catch {}
    setHolat(null)
  }

  let matn: React.ReactNode
  if (holat.tur === "sanoq") {
    const s = Math.max(0, Math.floor(holat.qoldi / 1000))
    const kun = Math.floor(s / 86400)
    const soat = Math.floor((s % 86400) / 3600)
    const daq = Math.floor((s % 3600) / 60)
    const son = s % 60
    matn = (
      <>
        <TreePine className="size-4 shrink-0 text-emerald-400" />
        <span>
          {t("{yil}-yilgacha", { yil: holat.yil })}{" "}
          <span className="tabular-nums">
            {kun > 0 && <b className="font-semibold">{t("{n} kun", { n: kun })} </b>}
            <b className="font-semibold">
              {ikki(soat)}:{ikki(daq)}:{ikki(son)}
            </b>
          </span>{" "}
          {t("qoldi")}
        </span>
        <span className="hidden text-muted-foreground sm:inline">· {t("Yangi yilni yangi kitob bilan kutib oling!")}</span>
      </>
    )
  } else {
    matn = (
      <>
        <PartyPopper className="size-4 shrink-0 text-zar" />
        <span>
          <b className="font-heading font-semibold text-zar">{t("Yangi yil muborak!")}</b>{" "}
          <span className="text-muted-foreground">{t("{yil}-yil kitobga boy bo'lsin.", { yil: holat.yil })}</span>
        </span>
      </>
    )
  }

  return (
    <div className="relative z-30 mx-auto mt-9 w-full max-w-6xl px-4 sm:px-6">
      <div className="yangi-yil-tabrik mx-auto flex w-fit max-w-full items-center gap-2 rounded-full border border-zar/30 bg-background/70 py-1.5 pr-1.5 pl-4 text-sm shadow-lg shadow-black/10 backdrop-blur-md">
        {matn}
        <button
          type="button"
          onClick={yop}
          aria-label={t("Tabrikni yopish")}
          className="ml-1 grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  )
}
