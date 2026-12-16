"use client"

import Link from "next/link"
import { Suspense, useSyncExternalStore } from "react"
import { BookOpen, BookOpenCheck } from "lucide-react"

import { useSession } from "@/components/session-provider"
import { useT } from "@/components/til-provider"
import { buttonVariants } from "@/components/ui/button"
import { isProgress, newest, PROGRESS_KEY, type Progress } from "@/lib/progress-shared"

const CLS = "h-11 px-6 text-base"

/* localStorage dagi qolgan joyni o'qish (server HTML'i bilan farq qilmasligi uchun useSyncExternalStore) */
function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === PROGRESS_KEY && cb()
  window.addEventListener("storage", onStorage)
  return () => window.removeEventListener("storage", onStorage)
}
const getRaw = () => {
  try {
    return localStorage.getItem(PROGRESS_KEY) ?? ""
  } catch {
    return ""
  }
}
const getServerRaw = () => ""

/** Brauzer xotirasidagi o'qish joyini o'qiydi (kirmagan foydalanuvchi uchun) */
function localProgress(raw: string, bookId: string): Progress | null {
  if (!raw) return null
  try {
    const p = JSON.parse(raw)?.[bookId]
    return isProgress(p) ? p : null
  } catch {
    return null
  }
}

/** "O'qish" / "Davom ettirish (N-bob)" tugmasi */
function Inner({ bookId }: { bookId: string }) {
  const { progress } = useSession()
  const t = useT()
  const raw = useSyncExternalStore(subscribe, getRaw, getServerRaw)
  const best = newest(localProgress(raw, bookId), progress[bookId])

  if (!best) {
    return (
      <Link href={`/oqish/${bookId}`} className={buttonVariants({ size: "lg", className: CLS })}>
        <BookOpen /> {t("O'qish")}
      </Link>
    )
  }
  return (
    <Link href={`/oqish/${bookId}?bob=${best.bob}`} className={buttonVariants({ size: "lg", className: CLS })}>
      <BookOpenCheck /> {t("Davom ettirish ({bob}-bob, {n}%)", { bob: best.bob, n: Math.round(best.umumiy) })}
    </Link>
  )
}

/** Kitob sahifasidagi asosiy tugma: "O'qish" yoki "Davom ettirish (3-bob, 45%)" */
export function ReadButton({ bookId }: { bookId: string }) {
  const t = useT()
  return (
    <Suspense
      fallback={
        <Link href={`/oqish/${bookId}`} className={buttonVariants({ size: "lg", className: CLS })}>
          <BookOpen /> {t("O'qish")}
        </Link>
      }
    >
      <Inner bookId={bookId} />
    </Suspense>
  )
}
