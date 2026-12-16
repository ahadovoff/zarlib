// Kitoblar matni ichidan qidirish (faqat serverda). Bo'laklar lib/ai-kontekst.ts dagi xotira indeksidan olinadi —
// har bir matn bir marta o'qiladi, keyingi qidiruvlar xotirada bajariladi.

import { kitobBolaklari } from "@/lib/ai-kontekst"
import { getAllBooks as xomKitoblar } from "@/lib/kitoblar"

export const QIDIRUV_MIN = 3
export const QIDIRUV_MAX = 60
const KITOB_PARCHA = 3
const JAMI_KITOB = 30

export type Parcha = { bob: number; bobNomi: string; oldin: string; topilgan: string; keyin: string }
export type QidiruvNatija = { id: string; soni: number; parchalar: Parcha[] }

const TUTUQ = /[ʻʼ‘’`´'ʹ]/

const KIRILL: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  ғ: "g",
  д: "d",
  е: "e",
  ё: "yo",
  ж: "j",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  қ: "q",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  ў: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "x",
  ҳ: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  ъ: "",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
}

/** Qidiruv so'zini solishtirishga tayyorlaydi: kichik harf, tutuq belgisiz, kirill harflari lotinga */
export function soroqniTayyorla(q: string): string {
  return Array.from(q.normalize("NFC").toLowerCase())
    .filter((ch) => !TUTUQ.test(ch))
    .map((ch) => KIRILL[ch] ?? ch)
    .join("")
    .replace(/\s+/g, " ")
    .trim()
}

/** Matnni solishtirish ko'rinishiga keltiradi va har bir belgining asl matndagi o'rnini eslab qoladi */
type Tayyor = { n: string; joy: number[] }
const kesh = new WeakMap<object, Tayyor>()

/** Matnni qidiruvga tayyorlaydi (kichik harf, tutuq belgilarisiz) va natijani eslab qoladi */
function tayyorla(kalit: object, s: string): Tayyor {
  const bor = kesh.get(kalit)
  if (bor) return bor
  let n = ""
  const joy: number[] = []
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (TUTUQ.test(ch)) continue
    const k = /\s/.test(ch) ? " " : ch.toLowerCase()
    if (k === " " && n.endsWith(" ")) continue
    for (const c of k) {
      n += c
      joy.push(i)
    }
  }
  const natija = { n, joy }
  kesh.set(kalit, natija)
  return natija
}

/** Topilgan so'z atrofidan qisqa parcha kesib oladi (natijada ko'rsatish uchun) */
function parcha(asl: string, bosh: number, oxir: number): Omit<Parcha, "bob" | "bobNomi"> {
  const ATROF = 90
  let a = Math.max(0, bosh - ATROF)
  let b = Math.min(asl.length, oxir + ATROF)
  if (a > 0) a = asl.indexOf(" ", a) + 1 || a
  if (b < asl.length) b = asl.lastIndexOf(" ", b) > oxir ? asl.lastIndexOf(" ", b) : b
  const tekis = (s: string) => s.replace(/<\/?br\s*\/?>/gi, " ").replace(/\s+/g, " ")
  return {
    oldin: (a > 0 ? "…" : "") + tekis(asl.slice(a, bosh)),
    topilgan: tekis(asl.slice(bosh, oxir)),
    keyin: tekis(asl.slice(oxir, b)) + (b < asl.length ? "…" : ""),
  }
}

/** Barcha matnli kitoblardan qidiradi. Natija: kitoblar (eng ko'p topilgani birinchi), har biridan bir nechta parcha. */
export async function matndanQidir(soroq: string): Promise<{ natijalar: QidiruvNatija[]; jami: number }> {
  const q = soroqniTayyorla(soroq)
  if (q.length < QIDIRUV_MIN) return { natijalar: [], jami: 0 }

  const kitoblar = (await xomKitoblar()).filter((b) => b.holat === "matn")
  const natijalar: QidiruvNatija[] = []
  let jami = 0

  for (const kitob of kitoblar) {
    const indeks = await kitobBolaklari(kitob.id)
    if (!indeks) continue
    let soni = 0
    const parchalar: Parcha[] = []
    for (const bolak of indeks.bolaklar) {
      const { n, joy } = tayyorla(bolak, bolak.matn)
      let i = n.indexOf(q)
      let shuBolakda = false // bitta bo'lakdan faqat bitta parcha (bir-birini takrorlamasin)
      while (i !== -1) {
        soni++
        if (parchalar.length < KITOB_PARCHA && !shuBolakda) {
          shuBolakda = true
          const bosh = joy[i]
          const oxir = joy[i + q.length - 1] + 1
          parchalar.push({ bob: bolak.bob, bobNomi: bolak.sarlavha, ...parcha(bolak.matn, bosh, oxir) })
        }
        i = n.indexOf(q, i + q.length)
      }
    }
    if (soni > 0) {
      natijalar.push({ id: kitob.id, soni, parchalar })
      jami += soni
    }
  }

  natijalar.sort((a, b) => b.soni - a.soni)
  return { natijalar: natijalar.slice(0, JAMI_KITOB), jami }
}
