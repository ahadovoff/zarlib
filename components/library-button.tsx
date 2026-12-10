"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Suspense, useState, useTransition } from "react"
import { BookmarkCheck, BookmarkPlus, ChevronDown, Loader2, Trash2 } from "lucide-react"

import { saveBookStatus } from "@/app/actions/library"
import { useSession } from "@/components/session-provider"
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

function LibraryButtonInner({ bookId }: { bookId: string }) {
  const { user, saved, setLocalStatus } = useSession()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState("")
  const loginHref = `/kirish?keyin=${encodeURIComponent(`/kitob/${bookId}`)}`

  if (!user) {
    return (
      <Link href={loginHref} className={buttonVariants({ variant: "outline", size: "lg", className: BTN })}>
        <BookmarkPlus /> Kutubxonamga qo&apos;shish
      </Link>
    )
  }

  const current = saved[bookId]

  function change(status: SavedStatus | null) {
    setError("")
    startTransition(async () => {
      const res = await saveBookStatus(bookId, status)
      if (res.ok) setLocalStatus(bookId, res.status)
      else if (res.error === "login") router.push(loginHref)
      else setError("Saqlab bo'lmadi. Qayta urinib ko'ring.")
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
          {current ? STATUS_LABEL[current] : "Kutubxonamga qo'shish"}
          <ChevronDown className="opacity-60" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Holatni tanlang</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={current ?? ""}
              onValueChange={(value) => {
                if (isSavedStatus(value) && value !== current) change(value)
              }}
            >
              {SAVED_STATUSES.map((s) => (
                <DropdownMenuRadioItem key={s} value={s} className="py-2">
                  {STATUS_LABEL[s]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          {current && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" className="py-2" onClick={() => change(null)}>
                <Trash2 /> Kutubxonadan olib tashlash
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
  return (
    <Suspense
      fallback={
        <Button variant="outline" size="lg" className={BTN} disabled>
          <BookmarkPlus /> Kutubxonamga qo&apos;shish
        </Button>
      }
    >
      <LibraryButtonInner bookId={bookId} />
    </Suspense>
  )
}
