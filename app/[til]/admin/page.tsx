import Link from "next/link"
import { BookCopy, BookOpenText, FileText, Plus, Sparkles, UserPlus, Users } from "lucide-react"

import { BookCover } from "@/components/book-cover"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { requireAdminPage } from "@/lib/admin"
import { boshqaruvStatistikasi } from "@/lib/admin-stats"
import { aiStatistika } from "@/lib/ai"

export const metadata = { title: "Boshqaruv" }

/** Admin bosh sahifasi: kitoblar, foydalanuvchilar, o'qishlar va AI ishlatilishi statistikasi */
export default async function AdminDashboard() {
  const admin = await requireAdminPage()
  const [s, ai] = await Promise.all([boshqaruvStatistikasi(), aiStatistika()])

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Xush kelibsiz, {admin.name}</p>
          <h1 className="font-heading text-3xl font-bold">Boshqaruv paneli</h1>
        </div>
        <Link href="/admin/kitoblar/yangi" className={buttonVariants({ className: "h-10 px-4" })}>
          <Plus /> Yangi kitob
        </Link>
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={<BookCopy />} label="Kitoblar" value={s.kitoblar.jami} />
        <Stat icon={<FileText />} label="To'liq matnli" value={s.kitoblar.matn} hint={`${s.kitoblar.mavjud} tasi faqat tavsif`} />
        <Stat icon={<Users />} label="Foydalanuvchilar" value={s.foydalanuvchilar} />
        <Stat icon={<UserPlus />} label="Bugun ro'yxatdan o'tdi" value={s.bugunRoyxatdan} />
      </dl>

      <AiKartochka ai={ai} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-heading text-xl">
            <BookOpenText className="size-5 text-zar" /> Eng ko&apos;p o&apos;qilayotgan kitoblar
          </CardTitle>
        </CardHeader>
        <CardContent>
          {s.engKopOqilayotgan.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Hozircha hech kim kitob o&apos;qishni boshlamagan. Foydalanuvchilar o&apos;qish oynasini ochganda bu yerda
              ko&apos;rinadi.
            </p>
          ) : (
            <ol className="flex flex-col divide-y">
              {s.engKopOqilayotgan.map((b, i) => (
                <li key={b.id} className="flex items-center gap-4 py-3">
                  <span className="w-5 text-center font-heading text-lg font-bold text-zar">{i + 1}</span>
                  <div className="w-10 shrink-0">
                    <BookCover book={b} sizes="40px" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link href={`/kitob/${b.id}`} className="line-clamp-1 font-medium hover:text-zar">
                      {b.nomi}
                    </Link>
                    <p className="truncate text-sm text-muted-foreground">{b.muallif}</p>
                  </div>
                  <span className="shrink-0 text-sm tabular-nums">
                    <strong>{b.oquvchilar}</strong> <span className="text-muted-foreground">kishi</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </>
  )
}

/** Bitta statistika kartochkasi (belgi, nomi, soni va izoh) */
function Stat({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: number; hint?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-card p-4">
      <dt className="flex items-start gap-2 text-sm leading-tight text-muted-foreground [&_svg]:mt-px [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-zar">
        {icon} {label}
      </dt>
      <dd className="font-heading text-3xl font-bold tabular-nums">{value.toLocaleString("uz")}</dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
    </div>
  )
}

const PROVIDER_NOMI = { anthropic: "Anthropic", openai: "OpenAI" } as const

/** "AI foydalanish": bugun va shu oy nechta so'rov, taxminiy tokenlar (xato bilan tugaganlari hisobga olinmaydi) */
function AiKartochka({ ai }: { ai: Awaited<ReturnType<typeof aiStatistika>> }) {
  const raqam = (n: number) => n.toLocaleString("uz")
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 font-heading text-xl">
          <Sparkles className="size-5 text-zar" /> AI foydalanish
          <span className="ml-auto text-sm font-normal text-muted-foreground">
            {ai.provider ? `${PROVIDER_NOMI[ai.provider]} · ${ai.model}` : "O'chiq — API kalit qo'yilmagan"}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={<Sparkles />} label="Bugun so'rovlar" value={ai.bugun.sorovlar} hint={ai.bugunXato ? `yana ${ai.bugunXato} tasi xato bilan tugadi` : undefined} />
          <Stat icon={<FileText />} label="Bugun tokenlar (taxm.)" value={ai.bugun.tokenlar} hint={`kiruvchi ${raqam(ai.bugun.kirish)} · chiquvchi ${raqam(ai.bugun.chiqish)}`} />
          <Stat icon={<Sparkles />} label="Shu oy so'rovlar" value={ai.oy.sorovlar} />
          <Stat icon={<FileText />} label="Shu oy tokenlar (taxm.)" value={ai.oy.tokenlar} hint={`kiruvchi ${raqam(ai.oy.kirish)} · chiquvchi ${raqam(ai.oy.chiqish)}`} />
        </dl>
        <p className="text-xs text-muted-foreground">
          Har bir foydalanuvchiga kuniga {ai.limit} ta so&apos;rov (AI_DAILY_LIMIT). Keshdan berilgan &ldquo;Qisqacha mazmuni&rdquo; hisobga olinmaydi.
          Aniq xarajatni provayder hisobidan (billing) ko&apos;ring.
        </p>
      </CardContent>
    </Card>
  )
}
