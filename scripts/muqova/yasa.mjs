// Rasmli muqovalarni yasaydi: node scripts/muqova/yasa.mjs [chiqish-papka]
// Papka berilmasa — public/muqovalar/ ga yozadi. Kitoblar ro'yxati mahalliy bazadan (data/kutubxona.db) olinadi.
import fs from "node:fs"
import path from "node:path"
import { createClient } from "@libsql/client"

import { kontekst, r1 } from "./chizgich.mjs"
import { JAHON_KITOBLARI } from "../../lib/jahon-kitoblar.ts"
import { sahnalar as ozbek } from "./sahnalar.mjs"
import { jahonSahnalari } from "./sahnalar-jahon.mjs"

const sahnalar = { ...ozbek, ...jahonSahnalari }

const OUT = path.resolve(process.argv[2] ?? "public/muqovalar")
fs.mkdirSync(OUT, { recursive: true })

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const chiroyli = (s) => esc(s.replace(/'/g, "ʼ"))

/** Kitob nomini qatorlarga bo'lib, eng katta sig'adigan shrift o'lchamini tanlaydi */
function sarlavhaQatorlari(nomi) {
  const sozlar = nomi.replace(/'/g, "ʼ").split(/\s+/)
  let eng = null
  for (let max = 5; max <= 40; max++) {
    const q = []
    for (const s of sozlar) {
      const oxirgi = q[q.length - 1]
      if (oxirgi && (oxirgi + " " + s).length <= max) q[q.length - 1] = oxirgi + " " + s
      else q.push(s)
    }
    const uzun = Math.max(...q.map((x) => x.length))
    const olcham = Math.min(q.length === 1 ? 72 : 56, 330 / (uzun * 0.64))
    const ball = olcham - Math.max(0, q.length - 3) * 14 - (q.length - 1) * 7
    if (!eng || ball > eng.ball) eng = { q, olcham, ball }
  }
  return { qatorlar: eng.q, olcham: r1(eng.olcham) }
}

/** Muqova tepasidagi janr yozuvi */
function yorliqMatni(janr) {
  return janr.toUpperCase().replace(/'/g, "ʼ").replace(/I/g, "I")
}

/** Bitta kitob uchun to'liq muqova SVG sini yasaydi (fon, sahna, nom, muallif) */
function muqova(kitob) {
  const sahna = sahnalar[kitob.id]
  if (!sahna) throw new Error(`Manzara yo'q: ${kitob.id}`)
  const c = kontekst(kitob.id)
  const s = sahna(c)
  const [sRang, yRang, mRang] = s.r
  const { qatorlar, olcham } = sarlavhaQatorlari(kitob.nomi)
  const lh = olcham * 1.04

  const yuqori = s.t === "top"
  const birinchiY = yuqori ? 74 + olcham * 0.92 : 520 - (qatorlar.length - 1) * lh
  const sarlavha = qatorlar.map((q, i) => `<tspan x="213" y="${r1(birinchiY + i * lh)}">${esc(q)}</tspan>`).join("")

  const muallif = kitob.muallif.toUpperCase().replace(/'/g, "ʼ")
  const mOlcham = r1(Math.min(14, 320 / (muallif.length * 0.82 + 2)))
  const ls = mOlcham >= 12 ? 3 : 1.5

  const pardalar = []
  if (s.parda) {
    pardalar.push(`<linearGradient id="pp${c.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.parda}" stop-opacity="0"/><stop offset="1" stop-color="${s.parda}" stop-opacity=".88"/></linearGradient>`)
    if (yuqori) pardalar.push(`<linearGradient id="pt${c.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.parda}" stop-opacity=".7"/><stop offset="1" stop-color="${s.parda}" stop-opacity="0"/></linearGradient>`)
  }
  const pardaY = yuqori ? 470 : birinchiY - olcham - 60

  const nom = `${kitob.nomi} — ${kitob.muallif}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600" role="img" aria-label="${esc(nom)}">
<title>${esc(nom)}</title>
<defs>
<linearGradient id="sp${c.id}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".55" stop-color="#fff" stop-opacity=".10"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
<filter id="dn${c.id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .12 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
${c.defs.join("\n")}
${pardalar.join("\n")}
</defs>
${c.el.join("\n")}
${s.parda ? `<rect x="0" y="${r1(pardaY)}" width="400" height="${r1(600 - pardaY)}" fill="url(#pp${c.id})"/>` : ""}
${s.parda && yuqori ? `<rect x="0" y="0" width="400" height="${r1(birinchiY + (qatorlar.length - 1) * lh + 40)}" fill="url(#pt${c.id})"/>` : ""}
<rect width="400" height="600" fill="#000" filter="url(#dn${c.id})"/>
<text x="213" y="56" text-anchor="middle" font-family="Verdana, Arial, sans-serif" font-size="11" letter-spacing="5" fill="${yRang}">${esc(yorliqMatni(kitob.janr))}</text>
<text x="213" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="bold" font-size="${olcham}" letter-spacing="-1" fill="${sRang}">${sarlavha}</text>
<text x="213" y="556" text-anchor="middle" font-family="Verdana, Arial, sans-serif" font-size="${mOlcham}" letter-spacing="${ls}" fill="${mRang}">${chiroyli(muallif)}</text>
<text x="213" y="578" text-anchor="middle" font-family="Georgia, serif" font-size="10" letter-spacing="6" fill="${mRang}" fill-opacity=".6">ZARLIB</text>
<rect x="0" y="0" width="26" height="600" fill="url(#sp${c.id})"/>
<line x1="26" y1="0" x2="26" y2="600" stroke="#000" stroke-opacity=".25"/>
</svg>
`
}

const db = createClient({ url: "file:data/kutubxona.db" })
const bazada = (await db.execute("SELECT id, nomi, muallif, janr FROM kitoblar ORDER BY tartib, id")).rows
// Jahon adabiyoti kitoblari bazaga ilova birinchi ulanganda qo'shiladi — muqovalar undan oldin ham yasalsin
const kitoblar = [...bazada, ...JAHON_KITOBLARI.filter((j) => !bazada.some((k) => k.id === j.id))]
const faqat = process.argv[3] ? new Set(process.argv[3].split(",")) : null
let n = 0
for (const k of kitoblar) {
  if (faqat && !faqat.has(k.id)) continue
  fs.writeFileSync(path.join(OUT, `${k.id}.svg`), muqova(k))
  n++
}
const yoq = Object.keys(sahnalar).filter((id) => !kitoblar.some((k) => k.id === id))
if (yoq.length) console.warn("Bazada yo'q manzaralar:", yoq.join(", "))
console.log(`${n} ta muqova yozildi → ${OUT}`)
