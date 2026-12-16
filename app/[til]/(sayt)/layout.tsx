import { Suspense } from "react"

import { YordamchiTugma } from "@/components/ai/yordamchi-tugma"
import { OltinFon } from "@/components/oltin-fon"
import { SessionProvider } from "@/components/session-provider"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { loadSessionInfo } from "@/lib/session"

/** Saytning umumiy qobig'i: jonli fon, menyu, sahifa, pastki qism va AI yordamchi tugmasi */
export default function SaytLayout({ children }: { children: React.ReactNode }) {
  // Kutilmaydi (await yo'q): sahifa statik qoladi, foydalanuvchi ma'lumoti
  // Suspense ichidagi komponentlarga (menyu, "saqlangan" belgilari) oqib keladi.
  const sessionPromise = loadSessionInfo()

  return (
    <SessionProvider sessionPromise={sessionPromise}>
      {/* Jonli fon: uchayotgan oltin varaqlar va chang (kontent uning ustida turadi) */}
      <OltinFon />
      <SiteHeader />
      <main className="relative flex flex-1 flex-col">{children}</main>
      <SiteFooter />
      {/* AI yordamchi tugmasi: kalit bo'lmasa ko'rinmaydi (sessiya ma'lumoti kelgach aniqlanadi) */}
      <Suspense fallback={null}>
        <YordamchiTugma />
      </Suspense>
    </SessionProvider>
  )
}
