"use client"

import { useState, useTransition } from "react"
import { Check, Loader2, Pencil, Target, X } from "lucide-react"

import { saveMaqsad } from "@/app/actions/maqsad"
import { useT } from "@/components/til-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

/** "{yil}-yilgi maqsad": nechta kitob o'qish rejasi va shu yil o'qilganlar soni */
export function MaqsadKarta({ yil, oqilgan, boshlangich }: { yil: number; oqilgan: number; boshlangich: number | null }) {
  const t = useT()
  const [maqsad, setMaqsadState] = useState(boshlangich)
  const [tahrir, setTahrir] = useState(false)
  const [qiymat, setQiymat] = useState(String(boshlangich ?? 12))
  const [xato, setXato] = useState("")
  const [pending, startTransition] = useTransition()

  /** Yillik o'qish maqsadini serverga saqlaydi (null — maqsadni olib tashlaydi) */
  function saqla(yangi: number | null) {
    setXato("")
    startTransition(async () => {
      const res = await saveMaqsad(yangi)
      if (res.ok) {
        setMaqsadState(res.maqsad)
        setTahrir(false)
      } else setXato(t("Saqlab bo'lmadi. Qayta urinib ko'ring."))
    })
  }

  const foiz = maqsad ? Math.min(100, Math.round((oqilgan / maqsad) * 100)) : 0

  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card/60 p-4 sm:max-w-xl sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-heading text-base font-semibold">
          <Target className="size-4 text-zar" /> {t("{yil}-yilgi o'qish maqsadi", { yil })}
        </h2>
        {maqsad !== null && !tahrir && (
          <Button variant="ghost" size="sm" onClick={() => setTahrir(true)}>
            <Pencil /> {t("O'zgartirish")}
          </Button>
        )}
      </div>

      {tahrir || maqsad === null ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const n = Number(qiymat)
            if (!Number.isInteger(n) || n < 1 || n > 500) return setXato(t("1 dan 500 gacha son kiriting."))
            saqla(n)
          }}
        >
          <label htmlFor="maqsad" className="text-sm text-muted-foreground">
            {t("Bu yil nechta kitob o'qimoqchisiz?")}
          </label>
          <Input
            id="maqsad"
            type="number"
            inputMode="numeric"
            min={1}
            max={500}
            value={qiymat}
            onChange={(e) => setQiymat(e.target.value)}
            className="h-10 w-24"
          />
          <Button type="submit" disabled={pending} className="h-10">
            {pending ? <Loader2 className="animate-spin" /> : <Check />} {t("Saqlash")}
          </Button>
          {maqsad !== null && (
            <Button type="button" variant="ghost" className="h-10" onClick={() => setTahrir(false)}>
              <X /> {t("Bekor qilish")}
            </Button>
          )}
        </form>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm">
            <span className="font-heading text-2xl font-bold">{oqilgan}</span>
            <span className="text-muted-foreground">
              {" "}
              / {maqsad} {t("kitob o'qildi")}
            </span>
          </p>
          <div
            className="h-2.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={foiz}
            aria-label={t("Maqsad bajarilishi")}
          >
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${foiz}%` }} />
          </div>
          <p className="text-xs text-muted-foreground">
            {oqilgan >= maqsad
              ? t("Tabriklaymiz! Bu yilgi maqsadingizga erishdingiz.")
              : t("Yana {n} ta kitob qoldi.", { n: maqsad - oqilgan })}
          </p>
        </div>
      )}
      {xato && (
        <p role="alert" className="text-xs text-destructive">
          {xato}
        </p>
      )}
    </section>
  )
}
