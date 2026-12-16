"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { yolTozala } from "@/lib/til"
import { useState } from "react"
import { Library, Loader2, LogIn, LogOut, ShieldCheck } from "lucide-react"

import { useSession } from "@/components/session-provider"
import { useT } from "@/components/til-provider"
import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SheetClose } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

/** Ismning bosh harfi bilan doira */
export function UserAvatar({ name, className }: { name: string; className?: string }) {
  const letter = Array.from(name.trim())[0]?.toLocaleUpperCase("uz") ?? "?"
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-sm font-bold text-primary-foreground ring-2 ring-primary/30",
        className
      )}
    >
      {letter}
    </span>
  )
}

/** Chiqish: sessiya serverda o'chiriladi, keyin sahifa to'liq yangilanadi (eski ma'lumot qolmasin) */
async function logout() {
  try {
    await fetch("/api/auth/logout", { method: "POST" })
  } finally {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- ataylab to'liq yangilash: eski sessiya ma'lumoti hech qayerda qolmasin
    window.location.assign("/")
  }
}

/** Kirish havolasi: kirgandan keyin hozirgi sahifaga qaytadigan qilib */
function useLoginHref() {
  const pathname = yolTozala(usePathname())
  return pathname && pathname !== "/" ? `/kirish?keyin=${encodeURIComponent(pathname)}` : "/kirish"
}

/** Kompyuter menyusi uchun: "Kirish" tugmasi yoki avatar + menyu */
export function DesktopUserMenu() {
  const { user } = useSession()
  const t = useT()
  const loginHref = useLoginHref()
  const [leaving, setLeaving] = useState(false)

  if (!user) {
    return (
      <Link href={loginHref} className={buttonVariants({ size: "sm", className: "ml-1 h-8 px-3" })}>
        <LogIn /> {t("Kirish")}
      </Link>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("Hisob menyusi: {ism}", { ism: user.name })}
        className="ml-1 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <UserAvatar name={user.name} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5 py-2">
            <span className="truncate text-sm font-semibold text-foreground">{user.name}</span>
            <span className="truncate font-normal">{user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/mening-kutubxonam" />}>
          <Library /> {t("Mening kutubxonam")}
        </DropdownMenuItem>
        {user.isAdmin && (
          <DropdownMenuItem render={<Link href="/admin" />}>
            <ShieldCheck /> {t("Admin panel")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          variant="destructive"
          closeOnClick={false}
          disabled={leaving}
          onClick={() => {
            setLeaving(true)
            void logout()
          }}
        >
          {leaving ? <Loader2 className="animate-spin" /> : <LogOut />} {t("Chiqish")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Telefon menyusi (Sheet) uchun */
export function MobileUserSection() {
  const { user } = useSession()
  const t = useT()
  const loginHref = useLoginHref()
  const [leaving, setLeaving] = useState(false)

  if (!user) {
    return (
      <SheetClose nativeButton={false} render={<Link href={loginHref} className={buttonVariants({ size: "lg", className: "h-11 w-full" })} />}>
        <LogIn /> {t("Kirish")}
      </SheetClose>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-3 px-3 py-2">
        <UserAvatar name={user.name} className="size-10 text-base" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <SheetClose nativeButton={false}
        render={
          <Link
            href="/mening-kutubxonam"
            className="flex items-center gap-2 rounded-lg px-3 py-3 text-base font-medium hover:bg-muted [&_svg]:size-4 [&_svg]:text-zar"
          />
        }
      >
        <Library /> {t("Mening kutubxonam")}
      </SheetClose>
      {user.isAdmin && (
        <SheetClose
          nativeButton={false}
          render={
            <Link
              href="/admin"
              className="flex items-center gap-2 rounded-lg px-3 py-3 text-base font-medium hover:bg-muted [&_svg]:size-4 [&_svg]:text-zar"
            />
          }
        >
          <ShieldCheck /> {t("Admin panel")}
        </SheetClose>
      )}
      <button
        type="button"
        disabled={leaving}
        onClick={() => {
          setLeaving(true)
          void logout()
        }}
        className="flex items-center gap-2 rounded-lg px-3 py-3 text-left text-base font-medium text-destructive hover:bg-destructive/10 disabled:opacity-60 [&_svg]:size-4"
      >
        {leaving ? <Loader2 className="animate-spin" /> : <LogOut />} {t("Chiqish")}
      </button>
    </div>
  )
}
