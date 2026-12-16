"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"
import { ExternalLink, Loader2, Pencil, Search, Trash2 } from "lucide-react"

import { BookCover } from "@/components/book-cover"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { normalize } from "@/lib/kitob-utils"

export type AdminKitobQatori = {
  id: string
  nomi: string
  muallif: string
  janr: string
  yil: string
  holat: "matn" | "mavjud"
  muqova?: string
  rang?: [string, string]
  saqlagan: number
}

const HAMMASI = "__hammasi__"

/** Admin: kitoblar jadvali (qidiruv, filtr, tahrirlash va tasdiq bilan o'chirish) */
export function KitoblarJadvali({ qatorlar, janrlar }: { qatorlar: AdminKitobQatori[]; janrlar: string[] }) {
  const router = useRouter()
  const [q, setQ] = useState("")
  const [janr, setJanr] = useState(HAMMASI)
  const [ochirilayotgan, setOchirilayotgan] = useState<AdminKitobQatori | null>(null)
  const [xato, setXato] = useState("")
  const [pending, startTransition] = useTransition()

  const janrItems = useMemo(
    () => [{ value: HAMMASI, label: "Barcha janrlar" }, ...janrlar.map((j) => ({ value: j, label: j }))],
    [janrlar]
  )

  const korinadigan = useMemo(() => {
    const nq = normalize(q)
    return qatorlar.filter(
      (b) =>
        (janr === HAMMASI || b.janr === janr) &&
        (!nq || normalize(`${b.nomi} ${b.muallif} ${b.id}`).includes(nq))
    )
  }, [qatorlar, q, janr])

  /** Tanlangan kitobni o'chiradi (tasdiqlangandan keyin) */
  function ochir() {
    const b = ochirilayotgan
    if (!b) return
    setXato("")
    startTransition(async () => {
      const res = await fetch(`/api/admin/kitoblar/${encodeURIComponent(b.id)}`, { method: "DELETE" }).catch(() => null)
      if (!res?.ok) {
        setXato("O'chirib bo'lmadi. Sahifani yangilab, qayta urinib ko'ring.")
        return
      }
      setOchirilayotgan(null)
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nomi, muallifi yoki manzili bo'yicha qidirish…"
            aria-label="Kitob qidirish"
            className="h-10 pl-9"
          />
        </div>
        <Select items={janrItems} value={janr} onValueChange={(v) => setJanr(typeof v === "string" ? v : HAMMASI)}>
          <SelectTrigger aria-label="Janr bo'yicha filtr" className="h-10 w-full sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} className="max-h-72">
            {janrItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {korinadigan.length} ta kitob ko&apos;rsatilmoqda
      </p>

      <div className="overflow-hidden rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-14">Muqova</TableHead>
              <TableHead>Nomi</TableHead>
              <TableHead className="hidden md:table-cell">Janr</TableHead>
              <TableHead className="hidden lg:table-cell">Yil</TableHead>
              <TableHead className="hidden sm:table-cell">Holat</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Saqlagan</TableHead>
              <TableHead className="text-right">Amallar</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {korinadigan.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  Hech narsa topilmadi
                </TableCell>
              </TableRow>
            )}
            {korinadigan.map((b) => (
              <TableRow key={b.id}>
                <TableCell>
                  <div className="w-10">
                    <BookCover book={b} sizes="40px" className="rounded-sm shadow-none" />
                  </div>
                </TableCell>
                <TableCell className="max-w-0 whitespace-normal">
                  <p className="line-clamp-2 font-medium">{b.nomi}</p>
                  <p className="truncate text-xs text-muted-foreground">{b.muallif}</p>
                  <p className="mt-1 text-xs text-muted-foreground sm:hidden">
                    {b.holat === "matn" ? "To'liq matn" : "Faqat tavsif"} · {b.saqlagan} saqlagan
                  </p>
                </TableCell>
                <TableCell className="hidden text-sm md:table-cell">{b.janr}</TableCell>
                <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{b.yil}</TableCell>
                <TableCell className="hidden sm:table-cell">
                  {b.holat === "matn" ? (
                    <Badge className="bg-success/15 text-success">To&apos;liq matn</Badge>
                  ) : (
                    <Badge variant="outline">Faqat tavsif</Badge>
                  )}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{b.saqlagan}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-0.5">
                    <Link
                      href={`/admin/kitoblar/${b.id}`}
                      aria-label={`${b.nomi} — tahrirlash`}
                      title="Tahrirlash"
                      className={buttonVariants({ variant: "ghost", size: "icon", className: "size-10" })}
                    >
                      <Pencil />
                    </Link>
                    <a
                      href={`/kitob/${b.id}`}
                      target="_blank"
                      rel="noopener"
                      aria-label={`${b.nomi} — saytda ko'rish`}
                      title="Saytda ko'rish"
                      className={buttonVariants({ variant: "ghost", size: "icon", className: "size-10" })}
                    >
                      <ExternalLink />
                    </a>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-10 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`${b.nomi} — o'chirish`}
                      title="O'chirish"
                      onClick={() => {
                        setXato("")
                        setOchirilayotgan(b)
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={ochirilayotgan !== null} onOpenChange={(open) => !open && !pending && setOchirilayotgan(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Bu kitobni o&apos;chirasizmi?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong className="text-foreground">&ldquo;{ochirilayotgan?.nomi}&rdquo;</strong> o&apos;chiriladi.
              Foydalanuvchilar kutubxonasidan ham olib tashlanadi
              {ochirilayotgan && ochirilayotgan.saqlagan > 0 && ` (${ochirilayotgan.saqlagan} kishi saqlagan)`}. Bu
              amalni qaytarib bo&apos;lmaydi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {xato && (
            <p role="alert" className="text-sm text-destructive">
              {xato}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={ochir} disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : <Trash2 />} O&apos;chirish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
