"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Suspense, useState, useTransition } from "react"
import { BookmarkCheck, BookmarkPlus, ChevronDown, Loader2, Trash2 } from "lucide-react"

import { saveBookStatus } from "@/app/actions/library"
import { useSession } from "@/components/session-provider"
import { useT } from "@/components/til-provider"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { isSavedStatus, SAVED_STATUSES, type SavedStatus, STATUS_LABEL } from "@/lib/library-shared"

const BTN = "h-11 px-5 text-base"

/** "Kutubxonamga qo'shish" tugmasi va holat tanlash menyusi (o'qilmoqda / o'qildi / rejada) */
function LibraryButtonInner({ bookId }: { bookId: string }) {
  const { user, saved, setLocalStatus } = useSession()
  const t = useT()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState("")
  const loginHref = `/kirish?keyin=${encodeURIComponent(`/kitob/${bookId}`)}`

  if (!user) {
    return (
      <Link href={loginHref} className={buttonVariants({ variant: "outline", size: "lg", className: BTN })}>
        <BookmarkPlus /> {t("Kutubxonamga qo'shish")}
      </Link>
    )
  }

  const current = saved[bookId]

  /** Kitob holatini saqlaydi yoki kutubxonadan olib tashlaydi (null) */
  function change(status: SavedStatus | null) {
    setError("")
    startTransition(async () => {
      const res = await saveBookStatus(bookId, status)
      if (res.ok) setLocalStatus(bookId, res.status)
      else if (res.error === "login") router.push(loginHref)
      else setError(t("Saqlab bo'lmadi. Qayta urinib ko'ring."))
    })
  }

  return (
    <div className="flex flex-col gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={pending}
          render={<Button variant={current ? "secondary" : "outline"} size="lg" className={BTN} />}
        >
          {pending ? <Loader2 className="animate-spin" /> : current ? <BookmarkCheck className="text-zar" /> : <BookmarkPlus />}
          {current ? t(STATUS_LABEL[current]) : t("Kutubxonamga qo'shish")}
          <ChevronDown className="opacity-60" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t("Holatni tanlang")}</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={current ?? ""}
              onValueChange={(value) => {
                if (isSavedStatus(value) && value !== current) change(value)
              }}
            >
              {SAVED_STATUSES.map((s) => (
                <DropdownMenuRadioItem key={s} value={s} className="py-2">
                  {t(STATUS_LABEL[s])}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          {current && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" className="py-2" onClick={() => change(null)}>
                <Trash2 /> {t("Kutubxonadan olib tashlash")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

/** "Kutubxonamga qo'shish" — holat tanlash menyusi. Kirmagan bo'lsa — kirish sahifasiga. */
export function LibraryButton({ bookId }: { bookId: string }) {
  const t = useT()
  return (
    <Suspense
      fallback={
        <Button variant="outline" size="lg" className={BTN} disabled>
          <BookmarkPlus /> {t("Kutubxonamga qo'shish")}
        </Button>
      }
    >
      <LibraryButtonInner bookId={bookId} />
    </Suspense>
  )
}
