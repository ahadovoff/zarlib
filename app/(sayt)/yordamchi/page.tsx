import type { Metadata } from "next"
import { Suspense } from "react"
import { Sparkles } from "lucide-react"

import { YordamchiSuhbat } from "@/components/ai/yordamchi-suhbat"
import { Skeleton } from "@/components/ui/skeleton"

export const metadata: Metadata = {
  title: "ZARLIB yordamchisi",
  description: "Sun'iy intellekt yordamchisi: kayfiyatingizga mos kitobni ZARLIB katalogidan topib beradi.",
}

export default function YordamchiPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-2">
        <h1 className="flex items-center gap-2 font-heading text-3xl font-bold sm:text-4xl">
          <Sparkles className="size-7 text-zar" /> ZARLIB yordamchisi
        </h1>
        <p className="text-muted-foreground">
          Qanday kitob o&apos;qimoqchi ekaningizni yozing — yordamchi katalogimizdan mosini topib beradi. Javoblarni
          sun&apos;iy intellekt yozadi, shuning uchun ba&apos;zan xato qilishi mumkin.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="min-h-[60vh] w-full rounded-2xl" />}>
        <YordamchiSuhbat keyin="/yordamchi" />
      </Suspense>
    </div>
  )
}
