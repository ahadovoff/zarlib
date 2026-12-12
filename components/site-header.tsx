"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Suspense } from "react"
import { Menu } from "lucide-react"

import { Logo } from "@/components/logo"
import { MurojaatMenu } from "@/components/murojaat-menu"
import { isActive, NAV_ITEMS } from "@/components/site-nav"
import { Girlyanda } from "@/components/qish/girlyanda"
import { QorTugma } from "@/components/qish/qor-tugma"
import { ThemeToggle } from "@/components/theme-toggle"
import { useT } from "@/components/til-provider"
import { TilTanlash } from "@/components/til-tanlash"
import { DesktopUserMenu, MobileUserSection } from "@/components/user-menu"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

/**
 * Faol menyu bandi joriy manzildan aniqlanadi. usePathname() Suspense ichida chaqiriladi —
 * aks holda /kitob/[id] kabi dinamik sahifalarning qobig'ini (admin o'zgartirishidan keyin)
 * qayta yasab bo'lmaydi. Manzil kelguncha shapka faol belgisiz ko'rinadi.
 */
export function SiteHeader() {
  return (
    <Suspense fallback={<SiteHeaderView pathname={null} />}>
      <SiteHeaderActive />
    </Suspense>
  )
}

function SiteHeaderActive() {
  return <SiteHeaderView pathname={usePathname()} />
}

function SiteHeaderView({ pathname }: { pathname: string | null }) {
  const t = useT()
  return (
    <header className="qor-shapka sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md supports-backdrop-filter:bg-background/65">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label={`ZARLIB — ${t("bosh sahifa")}`} className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Logo />
        </Link>

        {/* Kompyuter menyusi: "pill" uslubidagi bo'limlar, o'ngda sozlamalar */}
        <nav aria-label={t("Asosiy menyu")} className="hidden items-center gap-1 rounded-full bg-muted p-1 lg:flex">
          {NAV_ITEMS.map((item) =>
            item.tezOrada ? (
              <span
                key={item.href}
                aria-disabled="true"
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full px-4 py-2 text-sm text-muted-foreground/70"
              >
                {t(item.label)}
                <Badge variant="outline" className="h-4 px-1.5 text-[10px]">{t("tez orada")}</Badge>
              </span>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                  isActive(pathname, item.href) && "bg-foreground text-background hover:text-background"
                )}
              >
                {t(item.label)}
              </Link>
            )
          )}
        </nav>
        <div className="hidden items-center gap-1 lg:flex">
          <TilTanlash />
          <QorTugma />
          <ThemeToggle />
          <MurojaatMenu />
          <Suspense fallback={<span className="ml-1 size-8 rounded-full bg-muted" />}>
            <DesktopUserMenu />
          </Suspense>
        </div>

        {/* Telefon menyusi */}
        <div className="flex items-center gap-1 lg:hidden">
          <TilTanlash className="px-1.5" />
          <QorTugma />
          <ThemeToggle />
          <MurojaatMenu />
          <Sheet>
            <SheetTrigger render={<Button variant="ghost" size="icon" aria-label={t("Menyuni ochish")} />}>
              <Menu />
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader className="pt-5">
                <SheetTitle>
                  <Logo />
                </SheetTitle>
                <SheetDescription>{t("Zar kabi qimmatli kitoblar, bir joyda")}</SheetDescription>
              </SheetHeader>
              <Separator />
              <nav aria-label={t("Asosiy menyu")} className="flex flex-col gap-1 px-3">
                {NAV_ITEMS.map((item) =>
                  item.tezOrada ? (
                    <span
                      key={item.href}
                      aria-disabled="true"
                      className="flex items-center justify-between rounded-lg px-3 py-3 text-base text-muted-foreground/70"
                    >
                      {t(item.label)}
                      <Badge variant="outline">{t("tez orada")}</Badge>
                    </span>
                  ) : (
                    <SheetClose
                      nativeButton={false}
                      key={item.href}
                      render={
                        <Link
                          href={item.href}
                          aria-current={isActive(pathname, item.href) ? "page" : undefined}
                          className={cn(
                            "rounded-lg px-3 py-3 text-base font-medium transition-colors hover:bg-muted",
                            isActive(pathname, item.href) && "bg-foreground text-background hover:bg-foreground"
                          )}
                        />
                      }
                    >
                      {t(item.label)}
                    </SheetClose>
                  )
                )}
              </nav>
              <Separator />
              <div className="px-3 pb-4">
                <Suspense fallback={<div className="h-11 rounded-lg bg-muted" />}>
                  <MobileUserSection />
                </Suspense>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      <Girlyanda />
    </header>
  )
}
