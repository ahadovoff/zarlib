"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { yolTozala } from "@/lib/til"
import { BookCopy, LayoutDashboard, MessageSquare, Users } from "lucide-react"

import { cn } from "@/lib/utils"

const ITEMS = [
  { href: "/admin", label: "Boshqaruv", icon: LayoutDashboard, exact: true },
  { href: "/admin/kitoblar", label: "Kitoblar", icon: BookCopy },
  { href: "/admin/foydalanuvchilar", label: "Foydalanuvchilar", icon: Users },
  { href: "/admin/sharhlar", label: "Sharhlar", icon: MessageSquare },
]

/** Admin menyusi (joriy manzilni o'zi aniqlaydi) */
export function AdminNavActive() {
  return <AdminNav pathname={yolTozala(usePathname())} />
}

/** Admin panel chap menyusi: Boshqaruv, Kitoblar, Foydalanuvchilar, Sharhlar */
export function AdminNav({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Admin bo'limlari" className="no-scrollbar mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 sm:px-4">
      {ITEMS.map(({ href, label, icon: Icon, exact }) => {
        const active = pathname !== null && (exact ? pathname === href : pathname === href || pathname.startsWith(href + "/"))
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors",
              active ? "border-primary text-zar" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="size-4" /> {label}
          </Link>
        )
      })}
    </nav>
  )
}
