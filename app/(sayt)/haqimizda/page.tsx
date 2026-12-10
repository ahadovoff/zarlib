import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Gem, Globe2, HeartHandshake, Quote, ShieldCheck } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Biz haqimizda",
  description: "ZARLIB — o'zbek adabiyotining boy merosini raqamli shaklda saqlash va kitobxonlarga yetkazish loyihasi.",
}

const TARIX = [
  {
    yil: "2019",
    sarlavha: "G'oya tug'ildi",
    matn: "Bir guruh kitobsevar yoshlar o'zbek adabiyoti durdonalarini internetda qulay va sifatli shaklda jamlash g'oyasini ilgari surdi.",
  },
  {
    yil: "2021",
    sarlavha: "Birinchi kolleksiya",
    matn: "Mumtoz va XX asr adabiyotidan dastlabki asarlar raqamlashtirilib, tahrir qilindi va tizimlashtirildi.",
  },
  {
    yil: "2024",
    sarlavha: "ZARLIB ishga tushdi",
    matn: "Kutubxona keng jamoatchilik uchun ochildi. Kitobxonlar asarlarni onlayn o'qish va yuklab olish imkoniga ega bo'ldi.",
  },
  {
    yil: "2026",
    sarlavha: "Yangi bosqich",
    matn: "Sayt yangilandi: har qanday qurilmaga moslashuvchan dizayn, qulay qidiruv va janrlar bo'yicha katalog.",
  },
]

const MAQSADLAR = [
  {
    icon: Gem,
    sarlavha: "Merosni asrash",
    matn: "O'zbek adabiyotining nodir asarlarini raqamli shaklda kelajak avlodlar uchun saqlab qolish.",
  },
  {
    icon: Globe2,
    sarlavha: "Ochiq kirish",
    matn: "Kitobni har bir insonga — shahar yoki qishloqda, telefon yoki kompyuterda — bepul yetkazish.",
  },
  {
    icon: HeartHandshake,
    sarlavha: "Mutolaa madaniyati",
    matn: "Yoshlar orasida kitobxonlikni targ'ib qilish va o'qishni kundalik odatga aylantirish.",
  },
  {
    icon: ShieldCheck,
    sarlavha: "Sifat va ishonch",
    matn: "Har bir asarni puxta tekshirilgan, toza va o'qishga qulay shaklda taqdim etish.",
  },
]

export default function HaqimizdaPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgb(212_162_76/0.16),transparent_60%)]"
        />
        <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 py-16 text-center sm:px-6 sm:py-20">
          <h1 className="font-heading text-4xl font-bold sm:text-5xl">Biz haqimizda</h1>
          <p className="text-lg text-muted-foreground">
            &ldquo;Zar&rdquo; — oltin, &ldquo;Lib&rdquo; — kutubxona. Biz kitobni oltindek qadrlaymiz.
          </p>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-20 px-4 py-14 sm:px-6">
        {/* Biz kimmiz */}
        <section className="grid items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div className="flex flex-col gap-4">
            <p className="text-sm font-semibold tracking-widest text-zar uppercase">Biz kimmiz</p>
            <h2 className="font-heading text-3xl font-bold sm:text-4xl">Oltin meros — har bir xonadonga</h2>
            <p className="leading-relaxed text-muted-foreground">
              ZARLIB — o&apos;zbek adabiyotining boy merosini raqamli shaklda saqlash va uni keng kitobxonlar
              ommasiga yetkazish maqsadida tashkil etilgan elektron kutubxona. Nomimiz ham shundan: &ldquo;zar&rdquo;
              — oltin, &ldquo;lib&rdquo; — kutubxona. Biz uchun har bir kitob — avloddan avlodga o&apos;tib
              kelayotgan bebaho xazina.
            </p>
            <p className="leading-relaxed text-muted-foreground">
              Kutubxonamizda Alisher Navoiy va Zahiriddin Muhammad Bobur kabi mumtoz adiblardan tortib, Abdulla
              Qodiriy, Cho&apos;lpon, Abdulla Qahhor, O&apos;tkir Hoshimov kabi XX asr ustozlarining asarlarigacha
              jamlangan. Kolleksiyamiz muntazam ravishda yangi kitoblar bilan boyib bormoqda.
            </p>
            <Link href="/katalog" className={buttonVariants({ size: "lg", className: "mt-2 h-11 w-fit px-5" })}>
              Katalogni ko&apos;rish <ArrowRight />
            </Link>
          </div>
          <figure className="relative flex flex-col gap-4 rounded-2xl border bg-card p-8">
            <Quote className="size-8 text-zar" />
            <blockquote className="font-heading text-2xl leading-snug italic">
              &ldquo;Kitob — bilim manbai, bilim — taraqqiyot kaliti.&rdquo;
            </blockquote>
          </figure>
        </section>

        {/* Tarix */}
        <section className="flex flex-col gap-8">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold tracking-widest text-zar uppercase">Tariximiz</p>
            <h2 className="font-heading text-3xl font-bold sm:text-4xl">Bizning yo&apos;limiz</h2>
          </div>
          <ol className="relative flex flex-col gap-8 border-l border-primary/30 pl-6 sm:pl-8">
            {TARIX.map((t) => (
              <li key={t.yil} className="relative">
                <span className="absolute top-1.5 -left-[31px] size-3 rounded-full bg-primary ring-4 ring-background sm:-left-[39px]" />
                <p className="font-heading text-2xl font-bold text-zar">{t.yil}</p>
                <h3 className="mt-1 font-semibold">{t.sarlavha}</h3>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{t.matn}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Maqsadlar */}
        <section className="flex flex-col gap-8">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold tracking-widest text-zar uppercase">Maqsadimiz</p>
            <h2 className="font-heading text-3xl font-bold sm:text-4xl">Nimaga intilamiz</h2>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MAQSADLAR.map(({ icon: Icon, sarlavha, matn }) => (
              <li key={sarlavha}>
                <Card className="h-full">
                  <CardContent className="flex flex-col gap-3">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-primary/15 text-zar">
                      <Icon className="size-5" />
                    </span>
                    <h3 className="font-heading text-lg font-semibold">{sarlavha}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{matn}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>

        {/* Hamkorlik */}
        <section className="flex flex-col items-center gap-4 rounded-2xl border bg-card px-6 py-12 text-center">
          <h2 className="font-heading text-2xl font-bold sm:text-3xl">Biz bilan hamkorlik qiling</h2>
          <p className="max-w-md text-muted-foreground">
            Kitob, taklif yoki g&apos;oyangiz bo&apos;lsa — biz doim ochiqmiz.
          </p>
          <div className="flex items-center gap-2">
            <Button size="lg" disabled className="h-11 px-5">
              Bog&apos;lanish
            </Button>
            <Badge variant="outline" className="text-zar">tez orada</Badge>
          </div>
        </section>
      </div>
    </>
  )
}
