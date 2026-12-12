"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { Trash2 } from "lucide-react"

import { useT } from "@/components/til-provider"

/** Xatcho'p yoki iqtibosni o'chirish tugmasi */
export function BelgiOchirTugma({ id }: { id: number }) {
  const t = useT()
  const router = useRouter()
  const [band, start] = useTransition()
  return (
    <button
      type="button"
      disabled={band}
      onClick={() =>
        start(async () => {
          const r = await fetch(`/api/belgilar/${id}`, { method: "DELETE" }).catch(() => null)
          if (r?.ok) router.refresh()
        })
      }
      aria-label={t("O'chirish")}
      title={t("O'chirish")}
      className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-60 hover:bg-destructive/10 hover:text-destructive disabled:opacity-30 group-hover:opacity-100"
    >
      <Trash2 className="size-3.5" />
    </button>
  )
}
