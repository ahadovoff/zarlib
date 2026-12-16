import Link from "next/link"

import { Logo } from "@/components/logo"
import { NAV_ITEMS } from "@/components/site-nav"
import { getJanrlar } from "@/lib/kitoblar-til"
import { tOl } from "@/lib/til/server"

/** Saytning pastki qismi: logotip, sahifalar, janrlar va ochiq API havolasi */
export async function SiteFooter() {
  const janrlar = await getJanrlar()
  const t = await tOl()
  return (
    <footer className="relative mt-auto border-t bg-card/40">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            {t("O'zbek adabiyoti onlayn kutubxonasi. Zar kabi qimmatli kitoblar, bir joyda — bepul, hamma uchun.")}
          </p>
        </div>

        <nav aria-label={t("Sahifalar")} className="flex flex-col gap-2 text-sm">
          <h2 className="mb-1 font-heading text-base font-semibold">{t("Sahifalar")}</h2>
          {NAV_ITEMS.filter((i) => !i.tezOrada).map((item) => (
            <Link key={item.href} href={item.href} className="text-muted-foreground hover:text-zar">
              {t(item.label)}
            </Link>
          ))}
          <Link href="/api-hujjat" className="text-muted-foreground hover:text-zar">
            {t("Ochiq API (dasturchilar uchun)")}
          </Link>
        </nav>

        <nav aria-label={t("Janrlar")} className="flex flex-col gap-2 text-sm">
          <h2 className="mb-1 font-heading text-base font-semibold">{t("Janrlar")}</h2>
          {janrlar.slice(0, 6).map((janr) => (
            <Link key={janr} href={`/katalog?janr=${encodeURIComponent(janr)}`} className="text-muted-foreground hover:text-zar">
              {janr}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted-foreground sm:px-6">
          ZARLIB · {t("Saytdagi matnlar jamoat mulki yoki ochiq litsenziyali manbalardan olingan.")}
        </p>
      </div>
    </footer>
  )
}
