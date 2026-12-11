import { yolTozala } from "@/lib/til"

export type NavItem = {
  label: string
  href: string
  /** Hali tayyor emas — "tez orada" belgisi bilan, bosilmaydi */
  tezOrada?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Bosh sahifa", href: "/" },
  { label: "Katalog", href: "/katalog" },
  { label: "Javon", href: "/javon" },
  { label: "Mualliflar", href: "/mualliflar", tezOrada: true },
  { label: "Biz haqimizda", href: "/haqimizda" },
]

/** pathname null — manzil hali noma'lum (statik qobiq): hech bir band faol emas */
export function isActive(yol: string | null, href: string) {
  if (yol === null) return false
  const pathname = yolTozala(yol)
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
}
