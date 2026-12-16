// AI uchun kontekst (faqat serverda): katalog ro'yxati, tizim ko'rsatmalari va kitob matnidan
// savolga mos bo'laklarni tanlash (oddiy kalit so'z qidiruvi).

import type { Book } from "@/lib/kitob-turlari"
import { yilMatni } from "@/lib/kitob-utils"
import { getFullMatn, matnVersiyasi } from "@/lib/matn"
import { htmlToText } from "@/lib/sanitize"

/* ---------- Katalog va yordamchi ---------- */

/** Katalogni AI uchun qisqa jadval ko'rinishiga keltiradi (id | nomi | muallif | ...) */
export function katalogMatni(books: Book[]): string {
  return books
    .map((b) =>
      [b.id, b.nomi, b.muallif, b.janr, yilMatni(b.yil), b.holat === "matn" ? "to'liq matn" : "faqat tavsif", b.qisqa]
        .map((x) => String(x).replace(/\s+/g, " ").replace(/\|/g, "/").trim())
        .join(" | ")
    )
    .join("\n")
}

/** AI yordamchining tizim ko'rsatmasi: qoidalar, foydalanuvchi o'qigan kitoblar va katalog */
export function yordamchiTizimi(o: { katalog: string; ism?: string; oqilgan: string[]; oqilmoqda: string[] }): string {
  const shaxsiy: string[] = []
  if (o.ism) shaxsiy.push(`Foydalanuvchining ismi: ${o.ism}.`)
  if (o.oqilgan.length) shaxsiy.push(`Foydalanuvchi allaqachon O'QIGAN kitoblar (ularni qayta tavsiya qilma): ${o.oqilgan.join(", ")}.`)
  if (o.oqilmoqda.length)
    shaxsiy.push(
      `Foydalanuvchi hozir O'QIYOTGAN kitoblar (yangi tavsiya sifatida taklif qilma, lekin ular haqida gaplashish mumkin): ${o.oqilmoqda.join(", ")}.`
    )

  return `Sen — ZARLIB kutubxonachisisan. ZARLIB — o'zbek adabiyoti onlayn kutubxonasi. Vazifang — foydalanuvchiga kitob tanlashda yordam berish.

QOIDALAR:
1. Foydalanuvchi qaysi tilda yozsa, o'sha tilda javob ber. Odatda o'zbek tilida, lotin yozuvida yoz.
2. FAQAT quyidagi KATALOGdagi kitoblarni tavsiya qil. Katalogda yo'q kitobni hech qachon "bizda bor" yoki "kutubxonamizda bor" dema. So'ralgan kitob katalogda bo'lmasa, buni ochiq ayt va katalogdan o'xshashini taklif qil.
3. Katalogdagi kitobni tilga olsang, uni albatta [[kitob-id]] ko'rinishida belgila (id — katalog qatoridagi birinchi ustun), masalan: [[otkan-kunlar]]. Saytda bu belgi bosiladigan kitob kartochkasiga aylanadi, shuning uchun kitob nomini belgidan oldin takrorlash shart emas. Katalogda yo'q id ni hech qachon yozma.
4. "to'liq matn" — kitobni saytda o'qish mumkin; "faqat tavsif" — saytda faqat ma'lumoti bor.
5. Mualliflar va asarlar haqida umumiy ma'lumot berishing mumkin, lekin ishonching komil bo'lmagan faktlarni o'ylab topma.
6. Adabiyotdan tashqari mavzudagi savolga bir-ikki gapda qisqa javob ber va suhbatni kitoblarga qaytar.
7. Qisqa yoz: odatda 2–4 ta kitob, har biriga bir-ikki gap. Jadval ishlatma; oddiy ro'yxat ("- ") va **qalin** yetarli.
${shaxsiy.length ? `\nFOYDALANUVCHI HAQIDA:\n${shaxsiy.join("\n")}\n` : ""}
KATALOG (id | nomi | muallif | janr | yil | holat | qisqa tavsif):
${o.katalog}`
}

/* ---------- Kitob matni: bo'laklar va qidiruv ---------- */

export type Bolak = { bob: number; sarlavha: string; matn: string; tartib: number }

const BOLAK_HAJMI = 1500
/** Shundan kichik kitob butunligicha beriladi */
const KICHIK_KITOB = 14_000
const SAVOL_BUDJETI = 9_000
const UMUMIY_BUDJET = 16_000

const indeks = new Map<string, { versiya: string; bolaklar: Bolak[]; jami: number }>()

/** Kitob matnini ~1500 belgilik bo'laklarga ajratadi (xatboshi chegarasida). Fayl o'zgarsa qayta quriladi. */
export async function kitobBolaklari(id: string): Promise<{ bolaklar: Bolak[]; jami: number } | null> {
  const versiya = await matnVersiyasi(id)
  if (!versiya) return null
  const bor = indeks.get(id)
  if (bor && bor.versiya === versiya) return bor

  const matn = await getFullMatn(id)
  if (!matn) return null
  const bolaklar: Bolak[] = []
  matn.boblar.forEach((bob, i) => {
    const sarlavha = htmlToText(bob.sarlavha).trim()
    let joriy = ""
    const chiqar = () => {
      if (joriy.trim()) bolaklar.push({ bob: i + 1, sarlavha, matn: joriy.trim(), tartib: bolaklar.length })
      joriy = ""
    }
    for (const blok of bob.bloklar) {
      const t = htmlToText(blok.x)
        .replace(/[ \t]+/g, " ")
        .trim()
      if (!t) continue
      // Juda uzun xatboshini gaplar bo'yicha bo'lamiz
      const qismlar = t.length > BOLAK_HAJMI ? (t.match(/[^.!?…]+[.!?…]*\s*/g) ?? [t]) : [t]
      for (const q of qismlar) {
        if (joriy.length + q.length > BOLAK_HAJMI && joriy.length > BOLAK_HAJMI / 3) chiqar()
        joriy += (joriy ? (q === t ? "\n" : "") : "") + q
      }
    }
    chiqar()
  })
  const natija = { versiya, bolaklar, jami: bolaklar.reduce((n, b) => n + b.matn.length, 0) }
  indeks.set(id, natija)
  return natija
}

/** oʻ / o' / o‘ / o` — barchasini bir xil qiladi, tutuq belgisini olib tashlaydi */
export function normallashtir(s: string): string {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[ʻʼ‘’`´'ʹ]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
}

const TOXTASH = new Set(
  "va bilan uchun bu u ul shu ham deb edi emas bor yoq yo'q nima nimalar qanday qaysi kim kimlar nega qachon qayerda qancha haqida asar asarda asarning kitob kitobda kitobning matn matnda menga mening bizga mi chi da ga ni ning dan bir biror har hamma lekin ammo yoki agar the and of"
    .split(" ")
    .map(normallashtir)
)

const ozak = (w: string) => (w.length > 6 ? w.slice(0, 6) : w)

/** Matndan qidiruv uchun so'zlar (qisqa va yordamchi so'zlarsiz) */
function sozlar(s: string): string[] {
  return normallashtir(s)
    .split(/[\s-]+/)
    .filter((w) => w.length >= 3 && !TOXTASH.has(w))
}

/** Savolga eng mos bo'laklarni tanlaydi (kalit so'zlar, o'zak bo'yicha, kamyob so'zlar og'irroq) */
function moslarini(bolaklar: Bolak[], savol: string, budjet: number): Bolak[] {
  const qOzaklar = Array.from(new Set(sozlar(savol).map(ozak)))
  if (qOzaklar.length === 0) return []
  const bolakOzaklari = bolaklar.map((b) => {
    const m = new Map<string, number>()
    for (const w of sozlar(b.matn)) {
      const o = ozak(w)
      m.set(o, (m.get(o) ?? 0) + 1)
    }
    return m
  })
  const N = bolaklar.length
  const idf = new Map(qOzaklar.map((q) => [q, Math.log(1 + N / (1 + bolakOzaklari.filter((m) => m.has(q)).length))]))
  const ballar = bolaklar
    .map((b, i) => ({
      b,
      ball: qOzaklar.reduce((s, q) => s + (bolakOzaklari[i].has(q) ? (1 + Math.log(bolakOzaklari[i].get(q)!)) * idf.get(q)! : 0), 0),
    }))
    .filter((x) => x.ball > 0)
    .sort((a, b) => b.ball - a.ball)

  const tanlangan: Bolak[] = []
  let hajm = 0
  for (const { b } of ballar) {
    if (hajm + b.matn.length > budjet && tanlangan.length > 0) break
    tanlangan.push(b)
    hajm += b.matn.length
  }
  return tanlangan.sort((a, b) => a.tartib - b.tartib)
}

/** Butun kitobdan teng oraliqda bo'laklar (umumiy savollar uchun: mazmun, qahramonlar) */
function tengOraliqda(bolaklar: Bolak[], budjet: number): Bolak[] {
  const ortacha = bolaklar.reduce((n, b) => n + b.matn.length, 0) / Math.max(1, bolaklar.length)
  const soni = Math.max(1, Math.min(bolaklar.length, Math.floor(budjet / Math.max(1, ortacha))))
  const out: Bolak[] = []
  for (let k = 0; k < soni; k++) {
    const b = bolaklar[Math.floor((k * bolaklar.length) / soni)]
    if (!out.includes(b)) out.push(b)
  }
  return out
}

export type SavolTuri = "mazmun" | "qahramonlar" | "nima-haqida" | "muallif" | "erkin"

/**
 * Savol uchun kitob matnidan kontekst. Kichik kitob — butunligicha; umumiy savol — teng oraliqda;
 * aniq savol — kalit so'z bo'yicha (hech narsa topilmasa — boshidan bir oz, model "topilmadi" deyishi uchun).
 */
export async function savolKonteksti(id: string, savol: string, turi: SavolTuri): Promise<Bolak[] | null> {
  const ind = await kitobBolaklari(id)
  if (!ind) return null
  const { bolaklar, jami } = ind
  if (jami <= KICHIK_KITOB) return bolaklar
  if (turi === "mazmun" || turi === "qahramonlar" || turi === "nima-haqida") return tengOraliqda(bolaklar, UMUMIY_BUDJET)

  const mos = moslarini(bolaklar, savol, SAVOL_BUDJETI)
  if (turi === "muallif") {
    // Muallif haqida ma'lumot ko'pincha kirish so'zida — boshidagi bo'laklarni ham qo'shamiz
    const bosh = bolaklar.slice(0, 2).filter((b) => !mos.includes(b))
    return [...bosh, ...mos].sort((a, b) => a.tartib - b.tartib)
  }
  return mos.length > 0 ? mos : bolaklar.slice(0, 2)
}

/** Tanlangan parchalarni bob sarlavhalari bilan bitta matnga birlashtiradi */
export function bolaklarMatni(bolaklar: Bolak[]): string {
  return bolaklar.map((b) => `--- ${b.bob}-bob ("${b.sarlavha}") ---\n${b.matn}`).join("\n\n")
}

/** Kitob haqidagi asosiy ma'lumotlar (nomi, muallif, janr, yil, tavsif) — AI uchun */
export function kitobMalumoti(b: Book): string {
  return `Nomi: ${b.nomi}\nMuallif: ${b.muallif}\nJanr: ${b.janr}\nYil: ${yilMatni(b.yil)}\nTavsif: ${b.tavsif}`
}

const SAVOL_KORSATMASI: Record<SavolTuri, string> = {
  mazmun:
    "Asarning qisqacha mazmunini yoz (6–10 gap). Parchalar butun kitobdan teng oraliqda olingan — ular asosida umumiy syujetni tikla, lekin parchalarda yo'q voqealarni qo'shma.",
  qahramonlar: "Asardagi asosiy qahramonlarni sanab ber (ro'yxat, har biriga bir-ikki gap). Faqat parchalarda uchragan qahramonlarni yoz.",
  "nima-haqida": "Asar nima haqida ekanini, asosiy mavzusi va g'oyasini 4–6 gapda tushuntir.",
  muallif:
    "Muallif haqida gapir. Faqat KITOB MA'LUMOTI va matn parchalaridagi ma'lumotlarga tayan; ularda yo'q faktlarni (sanalar, asarlar) qo'shma.",
  erkin: "Foydalanuvchi savoliga javob ber.",
}

/** "Kitob haqida so'rang" uchun AI ko'rsatmasi: faqat berilgan parchalarga tayanish */
export function kitobSavolTizimi(book: Book, turi: SavolTuri, kontekst: string): string {
  return `Sen — ZARLIB kutubxonasining yordamchisisan. Foydalanuvchi "${book.nomi}" (${book.muallif}) asari haqida so'rayapti.

QOIDALAR:
1. Javobni FAQAT quyidagi KITOB MA'LUMOTI va MATN PARCHALARIga asosla. O'zingdan ma'lumot qo'shma, o'ylab topma.
2. Agar savolga javob parchalarda bo'lmasa, aynan shunday yoz: "Matnda bu haqda ma'lumot topilmadi." — va taxmin qilma.
3. Foydalanuvchi qaysi tilda so'rasa, o'sha tilda javob ber (odatda o'zbek tili, lotin yozuvi).
4. Qisqa va aniq yoz. Jadval ishlatma; kerak bo'lsa oddiy ro'yxat ("- ") va **qalin**.
5. Javobning eng oxirida, alohida qatorda, qaysi boblarga tayanganingni aynan shu shaklda yoz: [[boblar: 2, 5]]
   Agar ma'lumot topilmagan bo'lsa yoki faqat KITOB MA'LUMOTIga tayangan bo'lsang: [[boblar: ]]

VAZIFA: ${SAVOL_KORSATMASI[turi]}

KITOB MA'LUMOTI:
${kitobMalumoti(book)}

MATN PARCHALARI:
${kontekst}`
}

/** Belgilangan parchani tushuntirish uchun AI ko'rsatmasi */
export function tushuntirTizimi(book: Book): string {
  return `Sen — o'zbek tili va mumtoz adabiyoti bo'yicha mutaxassissan. Foydalanuvchi "${book.nomi}" (${book.muallif}, ${yilMatni(book.yil)}) asarini o'qiyapti va matndan parcha belgiladi.

Vazifang — belgilangan parchani tushuntirish:
- **Ma'nosi:** eski, arabcha-forscha yoki notanish so'zlarning ma'nosi (qaysi tildan kelganini bilsang, qisqa ayt). Agar notanish so'z bo'lmasa — bu bo'limni tashlab ket.
- **Hozirgi tilda:** parchaning hozirgi o'zbek adabiy tilidagi ma'nosi, oddiy so'zlar bilan.
- **Kontekst:** parcha atrofdagi voqea yoki fikrga qanday bog'liq (1–2 gap).

Shu uch bo'lim sarlavhalarini **qalin** qilib yoz. Hammasi 130 so'zdan oshmasin. O'zbek tilida, lotin yozuvida yoz.
Ishonching komil bo'lmasa, buni ochiq ayt — o'ylab topma. Atrofdagi matn faqat kontekst uchun berilgan.`
}

/** Admin uchun kitob tavsifi qoralamasini yozish ko'rsatmasi (JSON javob) */
export function adminTavsifTizimi(): string {
  return `Sen — ZARLIB onlayn kutubxonasi muharririsan. Berilgan asar matnidan parchalar va ma'lumotlar asosida kitob sahifasi uchun tavsif QORALAMASINI yoz.

Natijani FAQAT JSON obyekt sifatida qaytar, boshqa hech narsa yozma:
{"qisqa": "...", "tavsif": "..."}

- "qisqa": 1–2 gap, 120–280 belgi. Katalog kartochkasida chiqadi: asar nima haqida.
- "tavsif": 2–3 xatboshi (xatboshilar orasida bo'sh qator — "\\n\\n"), 600–1500 belgi: asar mavzusi, asosiy qahramonlar yoki g'oyasi, muallif va davr haqida qisqa (faqat berilgan ma'lumot asosida).
- O'zbek tilida, lotin yozuvida (oʻ, gʻ o'rniga o' va g' ishlatsa ham bo'ladi). Xolis, kitobxonni qiziqtiradigan uslubda; oxirini (yakunini) oshkor qilma.
- Matnda yo'q faktlarni o'ylab topma. HTML yoki markdown ishlatma.`
}

/* ---------- O'qish oynasida: bob bo'yicha suhbat ---------- */

export type BobTuri = "mazmun" | "qahramonlar" | "voqealar" | "sozlar" | "erkin"

/** Bob shundan qisqa bo'lsa, butunligicha beriladi */
const BOB_BUTUN = 24_000
const BOB_BUDJET = 20_000

/**
 * Bob matnidan kontekst. Qisqa bob — butunligicha; tahlil savollari — bob bo'ylab teng oraliqda;
 * erkin savol — kalit so'zlar bo'yicha (bobning boshi bilan birga).
 */
export async function bobKonteksti(
  id: string,
  bob: number,
  savol: string,
  turi: BobTuri
): Promise<{ matn: string; toliq: boolean } | null> {
  const ind = await kitobBolaklari(id)
  if (!ind) return null
  const bobniki = ind.bolaklar.filter((b) => b.bob === bob)
  if (bobniki.length === 0) return null
  const jami = bobniki.reduce((n, b) => n + b.matn.length, 0)
  const qosh = (bl: Bolak[]) => bl.map((b) => b.matn).join("\n\n")
  if (jami <= BOB_BUTUN) return { matn: qosh(bobniki), toliq: true }
  if (turi !== "erkin") return { matn: qosh(tengOraliqda(bobniki, BOB_BUDJET)), toliq: false }
  const mos = moslarini(bobniki, savol, BOB_BUDJET - 3000)
  const tanlangan = [...new Set([bobniki[0], ...(mos.length ? mos : tengOraliqda(bobniki, BOB_BUDJET - 3000))])].sort(
    (a, b) => a.tartib - b.tartib
  )
  return { matn: qosh(tanlangan), toliq: false }
}

const BOB_VAZIFA: Record<BobTuri, string> = {
  mazmun: "Shu bobning qisqacha mazmunini yoz: 5–8 gapda, voqealar tartibida.",
  qahramonlar:
    "Shu bobda ishtirok etgan qahramonlarni tahlil qil. Har biri uchun: kim ekani, xarakteri (matndagi xatti-harakati va gaplariga tayanib), bu bobdagi o'rni. Qahramonlar o'rtasidagi munosabatni ham qisqa ayt. Ro'yxat ko'rinishida yoz.",
  voqealar:
    "Shu bobdagi asosiy voqealarni ketma-ket tahlil qil: nima sodir bo'ldi, sababi va oqibati, nega muhim. Oxirida bu bobning asar syujetidagi o'rnini 1–2 gapda ayt.",
  sozlar:
    "Shu bobdan o'quvchiga qiyin bo'lishi mumkin bo'lgan 6–12 ta eski, arabcha-forscha, sheva yoki murakkab so'z va iborani tanla. Har biri uchun: **so'z** — qisqa ma'nosi (bilsang, kelib chiqishi) va matndagi ma'nosi. Faqat matnda haqiqatan uchragan so'zlarni ol.",
  erkin: "Foydalanuvchining savoliga javob ber.",
}

/** Bob bo'yicha suhbat uchun AI ko'rsatmasi: bob matni, vazifa turi va qoidalar */
export function bobSuhbatTizimi(o: {
  book: Book
  bob: number
  sarlavha: string
  jami: number
  matn: string
  toliq: boolean
  turi: BobTuri
}): string {
  const { book } = o
  const asl = book.matnTili === "ru" ? "rus" : book.matnTili === "en" ? "ingliz" : null
  return `Sen — ZARLIB kutubxonasining adabiy suhbatdoshisan. Foydalanuvchi "${book.nomi}" (${book.muallif}, ${yilMatni(book.yil)}) asarini o'qiyapti va hozir ${o.bob}-bob ("${o.sarlavha}", jami ${o.jami} bob) ustida sen bilan suhbatlashyapti.

QOIDALAR:
1. Javobni avvalo quyidagi BOB MATNIga asosla. Asar haqidagi umumiy bilimingdan ham foydalanishing mumkin, lekin matnda yo'q narsani "matnda shunday deyilgan" deb ko'rsatma va o'ylab topma. Ishonching komil bo'lmasa, ochiq ayt.
2. Foydalanuvchi so'ramaguncha keyingi boblardagi voqealarni va asar yakunini oshkor qilma.
3. Matndan qisqa iqtibos keltirsang, «...» ichida yoz.${asl ? `\n4. Bob matni asl ${asl} tilida. Iqtiboslarni asl tilda keltirib, ma'nosini javob tilida tushuntir.` : ""}
${asl ? "5" : "4"}. Odatda o'zbek tilida, lotin yozuvida yoz (foydalanuvchi boshqa tilda yozsa — o'sha tilda). Aniq va tushunarli yoz: jadval ishlatma; kerak bo'lsa ro'yxat ("- ") va **qalin**.
${asl ? "6" : "5"}. Savol asar yoki adabiyotga aloqasiz bo'lsa, bir gapda javob berib, suhbatni shu bobga qaytar.

VAZIFA: ${BOB_VAZIFA[o.turi]}

KITOB MA'LUMOTI:
${kitobMalumoti(book)}

BOB MATNI${o.toliq ? "" : " (bob uzun — tanlangan parchalar)"}:
${o.matn}`
}
