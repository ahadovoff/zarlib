import { Noto_Serif } from "next/font/google"

// O'qish uchun serif shrift — o'zbek harflari (oʻ, gʻ) uchun latin-ext bilan
const notoSerif = Noto_Serif({
  variable: "--font-noto-serif",
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
})

/** Chop etish (PDF) sahifalarining qobig'i — menyu va fonsiz, faqat matn */
export default function ChopLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${notoSerif.variable} flex flex-1 flex-col`}>{children}</div>
}
