"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { yolTozala } from "@/lib/til"
import { useState } from "react"
import { Maximize2, Sparkles } from "lucide-react"

import { YordamchiSuhbat } from "@/components/ai/yordamchi-suhbat"
import { useSession } from "@/components/session-provider"
import { useT } from "@/components/til-provider"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

/**
 * Har bir sahifada pastki o'ng burchakdagi "Yordamchi" tugmasi. AI o'chiq bo'lsa (kalit yo'q) — umuman
 * ko'rinmaydi. useSession() ishlatgani uchun <Suspense> ichida turadi.
 */
export function YordamchiTugma() {
  const { ai } = useSession()
  const pathname = yolTozala(usePathname())
  const [ochiq, setOchiq] = useState(false)
  const t = useT()
  if (!ai || pathname === "/yordamchi") return null

  return (
    <Sheet open={ochiq} onOpenChange={setOchiq}>
      <SheetTrigger
        aria-label={t("ZARLIB yordamchisini ochish")}
        className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex h-12 items-center gap-2 rounded-full bg-primary pr-4 pl-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-black/25 ring-1 ring-zar/40 transition-transform outline-none hover:scale-[1.03] focus-visible:ring-3 focus-visible:ring-ring/60 active:scale-95 sm:right-6 sm:bottom-6 max-sm:size-12 max-sm:justify-center max-sm:p-0"
      >
        <Sparkles className="size-5 text-zar" aria-hidden="true" />
        <span className="max-sm:sr-only">{t("Yordamchi")}</span>
      </SheetTrigger>
      <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:w-full sm:data-[side=right]:max-w-md">
        <SheetHeader className="border-b px-4 py-3 pr-12">
          <SheetTitle className="flex items-center gap-2 font-heading text-lg">
            <Sparkles className="size-5 text-zar" /> {t("ZARLIB yordamchisi")}
          </SheetTitle>
          <SheetDescription className="flex items-center justify-between gap-2 text-xs">
            {t("Kitob tanlashda yordam beradi")}
            <Link href="/yordamchi" onClick={() => setOchiq(false)} className="inline-flex items-center gap-1 text-zar hover:underline">
              <Maximize2 className="size-3" /> {t("To'liq sahifa")}
            </Link>
          </SheetDescription>
        </SheetHeader>
        <YordamchiSuhbat ixcham keyin={pathname ?? "/"} />
      </SheetContent>
    </Sheet>
  )
}
