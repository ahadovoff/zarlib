"use client"

import { Suspense } from "react"
import { BookmarkCheck } from "lucide-react"

import { useSession } from "@/components/session-provider"
import { useT } from "@/components/til-provider"
import { STATUS_LABEL } from "@/lib/library-shared"

/** Kitob kutubxonada saqlangan bo'lsa — kartochkadagi belgi */
function Mark({ bookId }: { bookId: string }) {
  const { saved } = useSession()
  const t = useT()
  const status = saved[bookId]
  if (!status) return null
  return (
    <span
      title={t("Kutubxonangizda: {holat}", { holat: t(STATUS_LABEL[status]) })}
      className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1 rounded-full bg-primary px-1.5 py-1 text-[10px] font-semibold text-primary-foreground shadow-md"
    >
      <BookmarkCheck className="size-3.5" aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">{t(STATUS_LABEL[status])}</span>
    </span>
  )
}

/** Foydalanuvchi saqlagan kitob muqovasi ustidagi kichik belgi */
export function SavedMark({ bookId }: { bookId: string }) {
  return (
    <Suspense fallback={null}>
      <Mark bookId={bookId} />
    </Suspense>
  )
}
