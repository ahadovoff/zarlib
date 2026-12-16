import { Sparkles } from "lucide-react"

import { BookCard } from "@/components/book-card"
import { getAllBooks, toSummary } from "@/lib/kitoblar-til"
import { getCurrentUser } from "@/lib/session"
import { shaxsiyTavsiyalar, type TavsiyaSabab } from "@/lib/tavsiya"
import type { T } from "@/lib/til"
import { tOl } from "@/lib/til/server"

/** Tavsiya sababini matnga aylantiradi, masalan "«X» muallifidan" */
function sababMatni(s: TavsiyaSabab, t: T): string {
  if (s.tur === "muallif") return t("«{kitob}» muallifidan", { kitob: s.kitob })
  if (s.tur === "janr") return t("Siz yoqtirgan janr: {janr}", { janr: s.janr })
  return t("«{kitob}» bilan bir davrda yozilgan", { kitob: s.kitob })
}

/**
 * "Siz uchun" — o'qish tarixiga qarab tanlangan kitoblar. Kirmagan yoki tarixi bo'sh foydalanuvchiga
 * hech narsa ko'rsatilmaydi. Sessiya o'qiladi — Suspense ichida ishlatilsin.
 */
export async function SizUchun({ limit = 12 }: { limit?: number }) {
  const user = await getCurrentUser()
  if (!user) return null
  const tavsiyalar = await shaxsiyTavsiyalar(user.id, await getAllBooks(), limit)
  if (tavsiyalar.length === 0) return null
  const t = await tOl()

  return (
    <section className="flex flex-col gap-4" aria-labelledby="siz-uchun">
      <div>
        <h2 id="siz-uchun" className="flex items-center gap-2 font-heading text-2xl font-bold sm:text-3xl">
          <Sparkles className="size-6 text-zar" aria-hidden="true" /> {t("Siz uchun tavsiyalar")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("O'qigan va baholagan kitoblaringizga qarab tanlandi")}</p>
      </div>
      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6">
        {tavsiyalar.map(({ book, sabab }) => (
          <li key={book.id} className="flex w-36 shrink-0 snap-start flex-col gap-1 sm:w-44">
            <BookCard book={toSummary(book)} />
            <p className="line-clamp-2 px-1 text-xs leading-snug text-zar">{sababMatni(sabab, t)}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
