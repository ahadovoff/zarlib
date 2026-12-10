import { Suspense } from "react"

import { YordamchiTugma } from "@/components/ai/yordamchi-tugma"
import { SessionProvider } from "@/components/session-provider"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { loadSessionInfo } from "@/lib/session"

export default function SaytLayout({ children }: { children: React.ReactNode }) {
  // Kutilmaydi (await yo'q): sahifa statik qoladi, foydalanuvchi ma'lumoti
  // Suspense ichidagi komponentlarga (menyu, "saqlangan" belgilari) oqib keladi.
  const sessionPromise = loadSessionInfo()

  return (
    <SessionProvider sessionPromise={sessionPromise}>
      <SiteHeader />
      <main className="flex flex-1 flex-col">{children}</main>
      <SiteFooter />
      {/* AI yordamchi tugmasi: kalit bo'lmasa ko'rinmaydi (sessiya ma'lumoti kelgach aniqlanadi) */}
      <Suspense fallback={null}>
        <YordamchiTugma />
      </Suspense>
    </SessionProvider>
  )
}
