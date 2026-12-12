"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { Ban, Loader2, Trash2, Undo2 } from "lucide-react"

import { adminSharhniOchir, foydalanuvchiniBloklash } from "@/app/actions/admin"
import { Button } from "@/components/ui/button"

/** Foydalanuvchini bloklash / blokdan chiqarish tugmasi */
export function BloklashTugmasi({ userId, ism, bloklangan }: { userId: number; ism: string; bloklangan: boolean }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [xato, setXato] = useState("")
  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant={bloklangan ? "outline" : "destructive"}
        size="sm"
        disabled={pending}
        onClick={() => {
          const savol = bloklangan
            ? `${ism} blokdan chiqarilsinmi? U yana saytga kira oladi.`
            : `${ism} bloklansinmi? U saytdan chiqarib yuboriladi va qayta kira olmaydi, sharhlari yashiriladi.`
          if (!confirm(savol)) return
          setXato("")
          startTransition(async () => {
            const res = await foydalanuvchiniBloklash(userId, !bloklangan)
            if (res.ok) router.refresh()
            else setXato(res.error)
          })
        }}
      >
        {pending ? <Loader2 className="animate-spin" /> : bloklangan ? <Undo2 /> : <Ban />}
        {bloklangan ? "Blokdan chiqarish" : "Bloklash"}
      </Button>
      {xato && <p className="text-xs text-destructive">{xato}</p>}
    </div>
  )
}

/** Sharhni o'chirish tugmasi */
export function SharhOchirTugmasi({ userId, bookId }: { userId: number; bookId: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-destructive"
      disabled={pending}
      onClick={() => {
        if (!confirm("Bu sharh o'chirilsinmi? Uni qaytarib bo'lmaydi.")) return
        startTransition(async () => {
          const res = await adminSharhniOchir(userId, bookId)
          if (res.ok) router.refresh()
          else alert(res.error)
        })
      }}
    >
      {pending ? <Loader2 className="animate-spin" /> : <Trash2 />} O&apos;chirish
    </Button>
  )
}
