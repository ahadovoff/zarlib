import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ExternalLink } from "lucide-react"

import { AdminNav, AdminNavActive } from "@/components/admin/admin-nav"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAdminPage } from "@/lib/admin"

export const metadata: Metadata = {
  title: { default: "Admin panel", template: "%s · Admin · ZARLIB" },
  robots: { index: false, follow: false },
}

/** Admin panel qobig'i: chap menyu va sahifa (faqat adminlar uchun) */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/admin" aria-label="Admin panel" className="flex items-center gap-2 rounded-md">
            <Logo />
            <Badge variant="outline" className="text-zar">Admin</Badge>
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-zar sm:inline-flex"
            >
              Saytga qaytish <ExternalLink className="size-3.5" />
            </Link>
            <ThemeToggle />
          </div>
        </div>
        {/* Faol bo'lim manzildan aniqlanadi — so'rov vaqtida; shungacha belgisiz menyu */}
        <Suspense fallback={<AdminNav pathname={null} />}>
          <AdminNavActive />
        </Suspense>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        {/* Adminlik serverda tekshiriladi (proxy ham, shu yerda ham, har bir sahifada ham) */}
        <Suspense fallback={<AdminSkeleton />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </main>
    </div>
  )
}

/** Adminlikni serverda qayta tekshiradi: admin bo'lmasa — 404 */
async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdminPage()
  return children
}

/** Admin panel yuklanayotganda ko'rinadigan skelet */
function AdminSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-72 w-full" />
    </div>
  )
}
