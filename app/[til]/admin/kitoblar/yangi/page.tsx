import { KitobForma } from "@/components/admin/kitob-forma"
import { requireAdminPage } from "@/lib/admin"
import { aiYoqilgan } from "@/lib/ai-config"
import { readAllBooks } from "@/lib/kitob-db"
import { compareUz } from "@/lib/kitob-utils"

export const metadata = { title: "Yangi kitob" }

const RANGLAR: [string, string][] = [
  ["#7a1f2b", "#2b0a10"],
  ["#1f4e5f", "#0a1f28"],
  ["#2d2a5c", "#0d0b26"],
  ["#5c3d1e", "#231505"],
  ["#1e5c3a", "#08241a"],
]

/** Admin: yangi kitob qo'shish formasi */
export default async function YangiKitobPage() {
  await requireAdminPage()
  const books = await readAllBooks()
  const rang = RANGLAR[books.length % RANGLAR.length]
  return (
    <>
      <h1 className="font-heading text-3xl font-bold">Yangi kitob</h1>
      <KitobForma
        aiYoqilgan={aiYoqilgan()}
        rejim="yangi"
        janrlar={Array.from(new Set(books.map((b) => b.janr))).sort(compareUz)}
        bandIdlar={books.map((b) => b.id)}
        boshlangich={{
          id: "", nomi: "", muallif: "", janr: "", yil: "", sahifalar: "", til: "O'zbek", qisqa: "", tavsif: "",
          holat: "matn", manbaNom: "", manbaHavola: "", manbaLitsenziya: "", manbaIzoh: "", izoh: "",
          rang1: rang[0], rang2: rang[1],
        }}
      />
    </>
  )
}
