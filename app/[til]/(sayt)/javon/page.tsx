import type { Metadata } from "next"

import { EgriJavon, type JavonKitob } from "@/components/javon/egri-javon"
import { compareUz, getAllBooks, yilKaliti } from "@/lib/kitoblar-til"
import { tOl } from "@/lib/til/server"

/** Sahifa sarlavhasi va tavsifi (brauzer oynasi va qidiruv tizimlari uchun) */
export async function generateMetadata(): Promise<Metadata> {
  const t = await tOl()
  return {
    title: t("Kitob javoni"),
    description: t("O'zbek adabiyoti asarlari yillar bo'yicha — 3D javonda varaqlang."),
  }
}

/** /javon — barcha kitoblar yil tartibida egri 3D javonda */
export default async function JavonPage() {
  const [books, t] = await Promise.all([getAllBooks(), tOl()])
  const kitoblar: JavonKitob[] = [...books]
    .sort((a, b) => yilKaliti(a.yil) - yilKaliti(b.yil) || compareUz(a.nomi, b.nomi))
    .map((b) => ({
      id: b.id,
      nomi: b.nomi,
      muallif: b.muallif,
      janr: b.janr,
      yil: typeof b.yil === "number" ? String(b.yil) : b.yil,
      holat: b.holat,
      muqova: b.muqova,
      rang: b.rang,
      qisqa: b.qisqa,
      sahifalar: b.sahifalar,
    }))
  // "O'tkan kunlar" dan boshlanadi (bo'lmasa — o'rtadagi kitobdan)
  const boshi = Math.max(0, kitoblar.findIndex((k) => k.id === "otkan-kunlar"))

  return (
    <>
      <h1 className="sr-only">{t("Kitob javoni")}</h1>
      <EgriJavon kitoblar={kitoblar} boshi={boshi || Math.floor(kitoblar.length / 2)} />
    </>
  )
}
