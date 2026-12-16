import type { Metadata } from "next"
import { Code2, ExternalLink } from "lucide-react"

import { saytManzili } from "@/lib/sayt"

export const metadata: Metadata = {
  title: "Ochiq API",
  description: "ZARLIB ochiq API'si: kitoblar katalogi va matnlarini boshqa dasturlarda ishlatish.",
}

/** Bitta API yo'li: manzil, tavsif, parametrlar va "sinab ko'rish" havolasi */
type Yol = { yol: string; tavsif: string; parametrlar?: [string, string][]; namuna: string }

const YOLLAR: Yol[] = [
  { yol: "/api/v1", tavsif: "API haqida ma'lumot va barcha yo'llar ro'yxati.", namuna: "/api/v1" },
  {
    yol: "/api/v1/kitoblar",
    tavsif: "Kitoblar ro'yxati (sahifalarga bo'lingan).",
    parametrlar: [
      ["q", "nomi yoki muallif bo'yicha qidiruv"],
      ["janr", "janr nomi, masalan Roman"],
      ["muallif", "muallif ismi"],
      ["til", "uz, ru yoki en"],
      ["sahifa", "sahifa raqami (1 dan)"],
      ["soni", "bir sahifadagi kitoblar (1–100, standart 20)"],
    ],
    namuna: "/api/v1/kitoblar?q=qodiriy&soni=5",
  },
  {
    yol: "/api/v1/kitoblar/{id}",
    tavsif: "Bitta kitob: tavsif, manba, o'rtacha baho va boblar ro'yxati.",
    namuna: "/api/v1/kitoblar/otkan-kunlar",
  },
  {
    yol: "/api/v1/kitoblar/{id}/boblar/{raqam}",
    tavsif: "Bob matni: xatboshilar ro'yxati (oddiy matn).",
    namuna: "/api/v1/kitoblar/otkan-kunlar/boblar/1",
  },
  { yol: "/api/v1/mualliflar", tavsif: "Mualliflar va ularning kitoblari soni.", namuna: "/api/v1/mualliflar" },
  { yol: "/api/v1/janrlar", tavsif: "Janrlar va har biridagi kitoblar soni.", namuna: "/api/v1/janrlar" },
]

/** Ochiq API hujjati: boshqa dasturchi bu sahifani o'qib, API'ni o'z dasturiga ulay oladi */
export default function ApiHujjatPage() {
  const sayt = saytManzili()
  const jsNamuna = `// Istalgan saytdan yoki Node.js dan
const javob = await fetch("${sayt}/api/v1/kitoblar?q=qodiriy")
const data = await javob.json()
console.log(data.jami, data.kitoblar.map((k) => k.nomi))`
  const pyNamuna = `import requests

data = requests.get("${sayt}/api/v1/kitoblar/otkan-kunlar").json()
print(data["nomi"], len(data["boblar"]), "bob")`

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 py-12 sm:px-6">
      <header className="flex flex-col gap-3 rounded-2xl border bg-card/90 p-6 backdrop-blur-sm">
        <p className="flex items-center gap-2 text-sm font-semibold tracking-widest text-zar uppercase">
          <Code2 className="size-4" /> Dasturchilar uchun
        </p>
        <h1 className="font-heading text-3xl font-bold sm:text-4xl">ZARLIB ochiq API</h1>
        <p className="text-muted-foreground">
          Kitoblar katalogi va to&apos;liq matnlarni boshqa sayt, mobil ilova yoki Telegram bot ichida ishlatish mumkin. Kirish (login)
          talab qilinmaydi, javoblar JSON ko&apos;rinishida keladi va istalgan saytdan chaqirish ruxsat etilgan (CORS). Faqat o&apos;qish
          mumkin — foydalanuvchilar haqidagi ma&apos;lumotlar API orqali berilmaydi.
        </p>
        <p className="text-sm">
          Asosiy manzil: <code className="rounded bg-muted px-1.5 py-0.5 break-all">{sayt}/api/v1</code>
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-2xl font-bold">Yo&apos;llar</h2>
        <ul className="flex flex-col gap-3">
          {YOLLAR.map((y) => (
            <li key={y.yol} className="flex flex-col gap-2 rounded-xl border bg-card/90 p-4 backdrop-blur-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-primary/15 px-2 py-0.5 text-xs font-bold text-zar">GET</span>
                <code className="text-sm font-semibold break-all">{y.yol}</code>
              </div>
              <p className="text-sm text-muted-foreground">{y.tavsif}</p>
              {y.parametrlar && (
                <ul className="grid gap-1 text-sm sm:grid-cols-2">
                  {y.parametrlar.map(([nom, izoh]) => (
                    <li key={nom}>
                      <code className="rounded bg-muted px-1">{nom}</code> — {izoh}
                    </li>
                  ))}
                </ul>
              )}
              <a
                href={y.namuna}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-1 text-sm font-medium break-all text-zar hover:underline"
              >
                Sinab ko&apos;rish: {y.namuna} <ExternalLink className="size-3.5 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-2xl font-bold">Boshqa dasturda chaqirish</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <figure className="flex flex-col gap-2">
            <figcaption className="text-sm font-semibold">JavaScript</figcaption>
            <pre className="overflow-x-auto rounded-xl bg-foreground p-4 text-xs leading-relaxed text-background">{jsNamuna}</pre>
          </figure>
          <figure className="flex flex-col gap-2">
            <figcaption className="text-sm font-semibold">Python</figcaption>
            <pre className="overflow-x-auto rounded-xl bg-foreground p-4 text-xs leading-relaxed text-background">{pyNamuna}</pre>
          </figure>
        </div>
      </section>

      <section className="flex flex-col gap-2 rounded-xl border bg-card/90 p-4 text-sm backdrop-blur-sm">
        <h2 className="font-heading text-lg font-bold">Xatolar</h2>
        <p className="text-muted-foreground">
          Topilmasa — <code>404</code> va <code>{`{ "xato": "Kitob topilmadi." }`}</code>. Javoblar 10 daqiqagacha keshlanadi.
        </p>
      </section>
    </div>
  )
}
