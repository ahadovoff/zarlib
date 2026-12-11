import type { Metadata, Viewport } from "next"
import { Inter, Playfair_Display } from "next/font/google"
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

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin", "latin-ext", "cyrillic"],
})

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
    { media: "(prefers-color-scheme: light)", color: "#faf7f0" },
    { media: "(prefers-color-scheme: dark)", color: "#070f1f" },
  ],
}

// Sahifa chizilishidan oldin mavzuni qo'yadi (miltillash bo'lmasligi uchun).
// Standart — qorong'i; foydalanuvchi tanlovi localStorage da saqlanadi.
// Qor yog'ishi o'chirilgan bo'lsa (zarlib-qor=off) — html.qor-yoq ham shu yerda qo'yiladi.
const themeScript = `(function(){try{if(localStorage.getItem("zarlib-qor")==="off")document.documentElement.classList.add("qor-yoq");var t=localStorage.getItem("zarlib-mavzu");document.documentElement.classList.toggle("dark",t!=="light")}catch(e){document.documentElement.classList.add("dark")}})()`

export default async function RootLayout({ children }: LayoutProps<"/[til]">) {
  const til = await tilOl()
  return (
    <html
      lang={HTML_LANG[til]}
      suppressHydrationWarning
      className={`${inter.variable} ${playfair.variable} dark h-full antialiased`}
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
