import Link from "next/link"
import { ChevronLeft } from "lucide-react"

import { Logo } from "@/components/logo"

/** Kirish va ro'yxatdan o'tish sahifalari uchun umumiy fon: to'q ko'k + tilla nur (ZARLIB uslubi). */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative isolate flex min-h-dvh flex-1 flex-col overflow-hidden bg-background">
      {/* Shisha (glass) karta ortida rang bo'lishi uchun yumshoq tilla va ko'k nurlar */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 left-1/2 size-[42rem] -translate-x-1/2 rounded-full bg-[#d4a24c]/25 blur-3xl dark:bg-[#d4a24c]/18" />
        <div className="absolute -bottom-48 -left-32 size-[32rem] rounded-full bg-[#1d3a6e]/30 blur-3xl dark:bg-[#1d3a6e]/55" />
        <div className="absolute -right-40 bottom-10 size-[26rem] rounded-full bg-[#7a1f2b]/15 blur-3xl dark:bg-[#7a1f2b]/30" />
      </div>

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" aria-label="ZARLIB — bosh sahifa" className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Logo />
        </Link>
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-zar">
          <ChevronLeft className="size-4" /> Bosh sahifa
        </Link>
      </header>

      <div className="flex flex-1 items-center justify-center px-4 pt-4 pb-14 sm:px-6">{children}</div>
    </main>
  )
}

/** Karta ichidagi logo (SplitField va ro'yxatdan o'tish kartasi uchun) */
export function BrandLogo() {
  return <Logo />
}
