import type { Metadata, Viewport } from "next"
import { Inter, Playfair_Display } from "next/font/google"
import "./globals.css"
import { INTRO_HEAD_SCRIPT } from "@/lib/intro-skript"
import { saytManzili } from "@/lib/sayt"

// latin-ext — o'zbek harflari (oʻ, gʻ) va boshqa kengaytirilgan lotin belgilari uchun
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
})

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin", "latin-ext"],
})

export const metadata: Metadata = {
  // Sayt manzili: NEXT_PUBLIC_SITE_URL (Open Graph rasmlari va havolalar uchun)
  metadataBase: new URL(saytManzili()),
  title: {
    default: "ZARLIB — o'zbek adabiyoti onlayn kutubxonasi",
    template: "%s — ZARLIB",
  },
  description: "Zar kabi qimmatli kitoblar, bir joyda. O'zbek adabiyoti durdonalari — bepul, hamma uchun.",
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="uz"
      suppressHydrationWarning
      className={`${inter.variable} ${playfair.variable} dark h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: INTRO_HEAD_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  )
}
