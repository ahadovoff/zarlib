import type { Metadata } from "next"
import Link from "next/link"
import { Home, LibraryBig } from "lucide-react"

import { LogoMark } from "@/components/logo"
import { SessionProvider } from "@/components/session-provider"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { buttonVariants } from "@/components/ui/button"
import { loadSessionInfo } from "@/lib/session"

export const metadata: Metadata = {
  title: "Sahifa topilmadi",
}

export default function NotFound() {
  return (
    <SessionProvider sessionPromise={loadSessionInfo()}>
      <SiteHeader />
      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgb(212_162_76/0.14),transparent_55%)]"
        />
        <div className="relative flex max-w-md flex-col items-center gap-5 text-center">
          <LogoMark className="size-16 text-zar" />
          <p className="font-heading text-7xl font-bold text-zar sm:text-8xl">404</p>
          <h1 className="font-heading text-2xl font-bold sm:text-3xl">Bu sahifa javonda yo&apos;q</h1>
          <p className="text-muted-foreground">
            Siz qidirgan sahifa ko&apos;chirilgan, o&apos;chirilgan yoki umuman bo&apos;lmagan bo&apos;lishi mumkin.
            Keling, boshqa kitob topamiz.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link href="/" className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>
              <Home /> Bosh sahifa
            </Link>
            <Link href="/katalog" className={buttonVariants({ variant: "outline", size: "lg", className: "h-11 px-5" })}>
              <LibraryBig /> Katalog
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </SessionProvider>
  )
}
