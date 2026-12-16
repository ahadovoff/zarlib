import type { Metadata, Viewport } from "next"
import { Inter, Manrope } from "next/font/google"
import "../globals.css"
import { TilProvider } from "@/components/til-provider"
import { INTRO_HEAD_SCRIPT } from "@/lib/intro-skript"
import { saytManzili } from "@/lib/sayt"
import { HTML_LANG, TILLAR } from "@/lib/til"
import { tilOl, tOl } from "@/lib/til/server"

// latin-ext — o'zbek harflari (oʻ, gʻ); cyrillic / cyrillic-ext — kirill va rus tillari (ў, қ, ғ, ҳ)
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
})

// Sarlavhalar: Manrope (kirill harflari ham bor)
const manrope = Manrope({
  variable: "--font-sarlavha",
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
})

/** Saytning umumiy sarlavhasi, tavsifi va ijtimoiy tarmoqlar uchun ma'lumot (tanlangan tilda) */
export async function generateMetadata(): Promise<Metadata> {
  const t = await tOl()
  return {
    // Sayt manzili: NEXT_PUBLIC_SITE_URL (Open Graph rasmlari va havolalar uchun)
    metadataBase: new URL(saytManzili()),
    title: {
      default: `ZARLIB — ${t("o'zbek adabiyoti onlayn kutubxonasi")}`,
      template: "%s — ZARLIB",
    },
    description: t("Zar kabi qimmatli kitoblar, bir joyda. O'zbek adabiyoti durdonalari — bepul, hamma uchun."),
  }
}

/** Uch til ham oldindan tayyorlanadi: /uz, /kr, /ru (brauzer manzilida ko'rinmaydi — proxy.ts) */
export function generateStaticParams() {
  return TILLAR.map((til) => ({ til }))
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0f0e" },
  ],
}

// Sahifa chizilishidan oldin mavzuni qo'yadi (miltillash bo'lmasligi uchun).
// Standart — yorug'; foydalanuvchi tanlovi localStorage da saqlanadi.
const themeScript = `(function(){try{var t=localStorage.getItem("zarlib-mavzu");document.documentElement.classList.toggle("dark",t==="dark")}catch(e){}})()`

/** Eng tashqi qobiq (html, body): shriftlar, til, mavzu (kun/tun) va kirish videosi skriptlari */
export default async function RootLayout({ children }: LayoutProps<"/[til]">) {
  const til = await tilOl()
  return (
    <html
      lang={HTML_LANG[til]}
      suppressHydrationWarning
      className={`${inter.variable} ${manrope.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: INTRO_HEAD_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <TilProvider til={til}>{children}</TilProvider>
      </body>
    </html>
  )
}
