import { Noto_Serif } from "next/font/google"

// O'qish uchun serif shrift — o'zbek harflari (oʻ, gʻ) uchun latin-ext bilan
const notoSerif = Noto_Serif({
  variable: "--font-noto-serif",
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
})

/** O'qish oynasining qobig'i — sayt menyusisiz, faqat kitob */
export default function OqishLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${notoSerif.variable} flex flex-1 flex-col`}>{children}</div>
}
