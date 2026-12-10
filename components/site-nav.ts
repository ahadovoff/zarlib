export type NavItem = {
  label: string
  href: string
  /** Hali tayyor emas — "tez orada" belgisi bilan, bosilmaydi */
  tezOrada?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Bosh sahifa", href: "/" },
  { label: "Katalog", href: "/katalog" },
  { label: "Mualliflar", href: "/mualliflar", tezOrada: true },
  { label: "Biz haqimizda", href: "/haqimizda" },
]

/** pathname null — manzil hali noma'lum (statik qobiq): hech bir band faol emas */
export function isActive(pathname: string | null, href: string) {
  if (pathname === null) return false
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
}
