"use client"

import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"

import { useT } from "@/components/til-provider"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/** Parol maydoni: o'ng tomondagi ko'z tugmasi yozilgan parolni ko'rsatadi / yashiradi */
export function ParolInput({ className, ...props }: Omit<React.ComponentProps<typeof Input>, "type">) {
  const t = useT()
  const [korinadi, setKorinadi] = useState(false)
  return (
    <div className="relative">
      <Input {...props} type={korinadi ? "text" : "password"} className={cn(className, "pr-12")} />
      <button
        type="button"
        onClick={() => setKorinadi((v) => !v)}
        disabled={props.disabled}
        aria-label={korinadi ? t("Parolni yashirish") : t("Parolni ko'rsatish")}
        aria-pressed={korinadi}
        title={korinadi ? t("Parolni yashirish") : t("Parolni ko'rsatish")}
        className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
      >
        {korinadi ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
      </button>
    </div>
  )
}
