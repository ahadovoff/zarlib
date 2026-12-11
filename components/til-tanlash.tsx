"use client"

import { Check, Languages } from "lucide-react"

import { tilniAlmashtir, useT, useTil } from "@/components/til-provider"
import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { TIL_NOMI, TIL_QISQA, TILLAR } from "@/lib/til"
import { cn } from "@/lib/utils"

/** Sayt tilini tanlash: oʻzbek (lotin), ўзбек (кирилл), русский */
export function TilTanlash({ className, align = "end" }: { className?: string; align?: "start" | "end" }) {
  const til = useTil()
  const t = useT()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("Tilni tanlash")}
        title={t("Tilni tanlash")}
        className={cn(buttonVariants({ variant: "ghost", size: "sm", className: "h-8 gap-1 px-2 text-xs font-semibold" }), className)}
      >
        <Languages className="size-4" />
        {TIL_QISQA[til]}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("Sayt tili")}</DropdownMenuLabel>
        </DropdownMenuGroup>
        {TILLAR.map((x) => (
          <DropdownMenuItem key={x} onClick={() => x !== til && tilniAlmashtir(x)} className="justify-between py-2" lang={x === "ru" ? "ru" : x === "kr" ? "uz-Cyrl" : "uz"}>
            {TIL_NOMI[x]}
            {x === til && <Check className="size-4 text-zar" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
