"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { BookCheck, Check, Loader2 } from "lucide-react"

import { useT } from "@/components/til-provider"
import { saveBookStatus } from "@/app/actions/library"

/** "Kitob tugadi" ekranidagi tugma: kitobni "O'qildi" ga o'tkazadi (kirmagan bo'lsa — kirish sahifasiga) */
export function MarkReadButton({ bookId, bob }: { bookId: string; bob: number }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [done, setDone] = useState(false)
  const [error, setError] = useState("")
  const t = useT()

  /** Kitobni "O'qildi" deb belgilaydi */
  function mark() {
    setError("")
    startTransition(async () => {
      const res = await saveBookStatus(bookId, "oqildi")
      if (res.ok) setDone(true)
      else if (res.error === "login") router.push(`/kirish?keyin=${encodeURIComponent(`/oqish/${bookId}?bob=${bob}`)}`)
      else setError(t("Saqlab bo'lmadi. Qayta urinib ko'ring."))
    })
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={mark}
        disabled={pending || done}
        className="inline-flex h-12 items-center gap-2 rounded-xl bg-[var(--r-accent)] px-6 text-base font-semibold text-[var(--r-bg)] transition-opacity hover:opacity-90 disabled:opacity-80"
      >
        {pending ? <Loader2 className="size-5 animate-spin" /> : done ? <Check className="size-5" /> : <BookCheck className="size-5" />}
        {done ? t("O'qildi deb belgilandi") : t("O'qildi deb belgilash")}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}
    </div>
  )
}
