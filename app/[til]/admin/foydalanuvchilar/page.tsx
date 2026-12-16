import Form from "next/form"
import { Search } from "lucide-react"

import { BloklashTugmasi } from "@/components/admin/admin-tugmalar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { requireAdminPage } from "@/lib/admin"
import { isAdminEmail } from "@/lib/admin-emails"
import { foydalanuvchilar } from "@/lib/admin-stats"
import { normalize } from "@/lib/kitob-utils"

export const metadata = { title: "Foydalanuvchilar" }

const sana = new Intl.DateTimeFormat("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", year: "numeric" })
const sanaVaqt = new Intl.DateTimeFormat("uz-UZ", {
  timeZone: "Asia/Tashkent",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

/** Admin: foydalanuvchilar ro'yxati (email, o'qigan kitoblari, sharhlari, bloklash) */
export default async function FoydalanuvchilarPage({ searchParams }: PageProps<"/[til]/admin/foydalanuvchilar">) {
  const admin = await requireAdminPage()
  const sp = await searchParams
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim() ?? ""
  const hammasi = await foydalanuvchilar()
  const nq = normalize(q)
  const royxat = nq ? hammasi.filter((u) => normalize(`${u.name} ${u.email}`).includes(nq)) : hammasi

  return (
    <>
      <div>
        <h1 className="font-heading text-3xl font-bold">Foydalanuvchilar</h1>
        <p className="text-sm text-muted-foreground">
          Jami {hammasi.length} ta, shundan {hammasi.filter((u) => u.blockedAt).length} tasi bloklangan.
        </p>
        <p className="mt-2 max-w-3xl text-xs text-muted-foreground">
          Parol va kirish kodlari bazada shifrlangan holda (xesh) saqlanadi — ularni hech kim, jumladan admin ham, ko&apos;ra olmaydi.
          Foydalanuvchi parolini unutsa, kirish sahifasidagi &ldquo;Parolni unutdingizmi?&rdquo; orqali o&apos;zi yangilaydi.
        </p>
      </div>

      <Form action="/admin/foydalanuvchilar" role="search" className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Ism yoki pochta bo'yicha qidirish…"
            aria-label="Foydalanuvchi qidirish"
            className="h-10 pl-9"
          />
        </div>
        <Button type="submit" className="h-10 px-4">
          Qidirish
        </Button>
      </Form>

      {q && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          &ldquo;{q}&rdquo; bo&apos;yicha {royxat.length} ta natija
        </p>
      )}

      <div className="overflow-hidden rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ism va pochta</TableHead>
              <TableHead className="hidden sm:table-cell">Ro&apos;yxatdan o&apos;tgan</TableHead>
              <TableHead className="text-right">Saqlagan</TableHead>
              <TableHead className="hidden text-right lg:table-cell">O&apos;qigan</TableHead>
              <TableHead className="hidden text-right lg:table-cell">Sharh</TableHead>
              <TableHead className="hidden md:table-cell">Oxirgi kirish</TableHead>
              <TableHead className="text-right">Amal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {royxat.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  {q ? "Hech kim topilmadi" : "Hozircha foydalanuvchilar yo'q"}
                </TableCell>
              </TableRow>
            )}
            {royxat.map((u) => (
              <TableRow key={u.id} className={u.blockedAt ? "bg-destructive/5" : undefined}>
                <TableCell className="max-w-0 whitespace-normal">
                  <p className="flex items-center gap-2 font-medium">
                    <span className="break-words">{u.name}</span>
                    {isAdminEmail(u.email) && (
                      <Badge variant="outline" className="text-zar">
                        Admin
                      </Badge>
                    )}
                    {u.blockedAt && <Badge variant="destructive">Bloklangan</Badge>}
                  </p>
                  <p className="text-sm break-all text-muted-foreground">{u.email}</p>
                  <p className="text-xs text-muted-foreground sm:hidden">{sana.format(u.createdAt)}</p>
                </TableCell>
                <TableCell className="hidden text-sm sm:table-cell">{sana.format(u.createdAt)}</TableCell>
                <TableCell className="text-right tabular-nums">{u.saqlagan}</TableCell>
                <TableCell className="hidden text-right tabular-nums lg:table-cell">{u.oqilgan}</TableCell>
                <TableCell className="hidden text-right tabular-nums lg:table-cell">
                  {u.sharhlar > 0 ? (
                    <a href={`/admin/sharhlar?q=${encodeURIComponent(u.email)}`} className="text-zar hover:underline">
                      {u.sharhlar}
                    </a>
                  ) : (
                    0
                  )}
                </TableCell>
                <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                  {u.lastLoginAt ? sanaVaqt.format(u.lastLoginAt) : "—"}
                  {u.blockedAt && <span className="block text-xs text-destructive">Bloklangan: {sanaVaqt.format(u.blockedAt)}</span>}
                </TableCell>
                <TableCell className="text-right">
                  {u.id !== admin.id && !isAdminEmail(u.email) ? (
                    <BloklashTugmasi userId={u.id} ism={u.name} bloklangan={Boolean(u.blockedAt)} />
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  )
}
