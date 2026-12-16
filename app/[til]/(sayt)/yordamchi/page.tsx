import type { Metadata } from "next"
import { Suspense } from "react"
import { Sparkles } from "lucide-react"

import { YordamchiSuhbat } from "@/components/ai/yordamchi-suhbat"
import { Skeleton } from "@/components/ui/skeleton"
import { tOl } from "@/lib/til/server"

/** Sahifa sarlavhasi va tavsifi (brauzer oynasi va qidiruv tizimlari uchun) */
export async function generateMetadata(): Promise<Metadata> {
  const t = await tOl()
  return {
    title: t("ZARLIB yordamchisi"),
    description: t("Sun'iy intellekt yordamchisi: kayfiyatingizga mos kitobni ZARLIB katalogidan topib beradi."),
  }
}

/** AI yordamchi sahifasi: kitob tanlashga yordam beruvchi suhbat */
export default async function YordamchiPage() {
  const t = await tOl()
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-2">
        <h1 className="flex items-center gap-2 font-heading text-3xl font-bold sm:text-4xl">
          <Sparkles className="size-7 text-zar" /> {t("ZARLIB yordamchisi")}
        </h1>
        <p className="text-muted-foreground">
          {t("Qanday kitob o'qimoqchi ekaningizni yozing — yordamchi katalogimizdan mosini topib beradi. Javoblarni sun'iy intellekt yozadi, shuning uchun ba'zan xato qilishi mumkin.")}
        </p>
      </div>
      <Suspense fallback={<Skeleton className="min-h-[60vh] w-full rounded-2xl" />}>
        <YordamchiSuhbat keyin="/yordamchi" />
      </Suspense>
    </div>
  )
}
