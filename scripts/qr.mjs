// QR kod yasovchi (tashqi kutubxonasiz). Telegram va Instagram havolalari uchun public/qr/*.svg yozadi.
// Ishlatish: node scripts/qr.mjs
// Bayt rejimi, xatoni tuzatish darajasi M, 1–5 versiyalar (bitta blok), eng yaxshi niqob avtomatik tanlanadi.

import fs from "node:fs"
import path from "node:path"

// M darajasi: versiya -> [jami kodso'zlar, ECC kodso'zlar] (1–4 versiyalar bitta blokda)
const JADVAL = { 1: [26, 10], 2: [44, 16], 3: [70, 26] }
const TEKIS = { 1: [], 2: [6, 18], 3: [6, 22] }

const gfMul = (x, y) => {
  let z = 0
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d)
    z ^= ((y >>> i) & 1) * x
  }
  return z & 0xff
}

/** Reed-Solomon xatoni tuzatish kodi uchun bo'luvchi ko'phad */
function rsBoluvchi(daraja) {
  const r = new Array(daraja).fill(0)
  r[daraja - 1] = 1
  let ildiz = 1
  for (let i = 0; i < daraja; i++) {
    for (let j = 0; j < r.length; j++) {
      r[j] = gfMul(r[j], ildiz)
      if (j + 1 < r.length) r[j] ^= r[j + 1]
    }
    ildiz = gfMul(ildiz, 0x02)
  }
  return r
}

/** Ma'lumot uchun Reed-Solomon tuzatish baytlarini hisoblaydi */
function rsQoldiq(data, bol) {
  const r = new Array(bol.length).fill(0)
  for (const b of data) {
    const f = b ^ r.shift()
    r.push(0)
    bol.forEach((c, i) => (r[i] ^= gfMul(c, f)))
  }
  return r
}

/** Matndan QR kod matritsasini yasaydi (qora/oq kataklar) */
export function qrMatritsa(matn) {
  const bayt = [...Buffer.from(matn, "utf8")]
  const ver = Object.keys(JADVAL)
    .map(Number)
    .find((v) => (JADVAL[v][0] - JADVAL[v][1]) * 8 >= 12 + bayt.length * 8)
  if (!ver) throw new Error("Matn juda uzun")
  const [jami, eccSoni] = JADVAL[ver]
  const dataSoni = jami - eccSoni
  const size = ver * 4 + 17

  // Ma'lumot bitlari
  const bitlar = []
  const qosh = (val, n) => {
    for (let i = n - 1; i >= 0; i--) bitlar.push((val >>> i) & 1)
  }
  qosh(0b0100, 4)
  qosh(bayt.length, 8)
  bayt.forEach((b) => qosh(b, 8))
  qosh(0, Math.min(4, dataSoni * 8 - bitlar.length))
  qosh(0, (8 - (bitlar.length % 8)) % 8)
  for (let p = 0xec; bitlar.length < dataSoni * 8; p ^= 0xec ^ 0x11) qosh(p, 8)
  const data = []
  for (let i = 0; i < bitlar.length; i += 8) data.push(parseInt(bitlar.slice(i, i + 8).join(""), 2))
  const kod = [...data, ...rsQoldiq(data, rsBoluvchi(eccSoni))]

  // Matritsa
  const m = Array.from({ length: size }, () => new Array(size).fill(false))
  const fn = Array.from({ length: size }, () => new Array(size).fill(false))
  const set = (x, y, d) => {
    m[y][x] = d
    fn[y][x] = true
  }
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }
  const izlovchi = (x, y) => {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy))
        const xx = x + dx
        const yy = y + dy
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) set(xx, yy, d !== 2 && d !== 4)
      }
  }
  izlovchi(3, 3)
  izlovchi(size - 4, 3)
  izlovchi(3, size - 4)
  const tp = TEKIS[ver]
  for (let i = 0; i < tp.length; i++)
    for (let j = 0; j < tp.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === tp.length - 1) || (i === tp.length - 1 && j === 0)) continue
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) set(tp[i] + dx, tp[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
    }
  const format = (niqob) => {
    const d = (0 << 3) | niqob // M = 0
    let r = d
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537)
    const b = ((d << 10) | r) ^ 0x5412
    const bit = (i) => ((b >>> i) & 1) === 1
    for (let i = 0; i <= 5; i++) set(8, i, bit(i))
    set(8, 7, bit(6))
    set(8, 8, bit(7))
    set(7, 8, bit(8))
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i))
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i))
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i))
    set(8, size - 8, true)
  }
  format(0)

  // Kodso'zlarni joylash (zigzag)
  let i = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let v = 0; v < size; v++)
      for (let j = 0; j < 2; j++) {
        const x = right - j
        const y = ((right + 1) & 2) === 0 ? size - 1 - v : v
        if (!fn[y][x] && i < kod.length * 8) {
          m[y][x] = ((kod[i >>> 3] >>> (7 - (i & 7))) & 1) === 1
          i++
        }
      }
  }

  const shart = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ]
  const niqobla = (n) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && shart[n](x, y)) m[y][x] = !m[y][x]
  }
  const jarima = () => {
    let p = 0
    const qator = (get) => {
      for (let a = 0; a < size; a++) {
        let run = 1
        for (let b = 1; b <= size; b++) {
          if (b < size && get(a, b) === get(a, b - 1)) run++
          else {
            if (run >= 5) p += run - 2
            run = 1
          }
        }
      }
    }
    qator((a, b) => m[a][b])
    qator((a, b) => m[b][a])
    for (let y = 0; y < size - 1; y++)
      for (let x = 0; x < size - 1; x++) if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3
    const qora = m.flat().filter(Boolean).length
    p += Math.floor(Math.abs(qora * 20 - size * size * 10) / (size * size)) * 10
    return p
  }
  let eng = 0
  let engJ = Infinity
  for (let n = 0; n < 8; n++) {
    niqobla(n)
    format(n)
    const j = jarima()
    if (j < engJ) {
      engJ = j
      eng = n
    }
    niqobla(n)
  }
  niqobla(eng)
  format(eng)
  return m
}

/** QR kodni SVG rasmga aylantiradi */
export function qrSvg(matn, rang = "#0f1a2e") {
  const m = qrMatritsa(matn)
  const chet = 4
  const n = m.length + chet * 2
  let d = ""
  m.forEach((qator, y) =>
    qator.forEach((q, x) => {
      if (q) d += `M${x + chet} ${y + chet}h1v1h-1z`
    })
  )
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path fill="${rang}" d="${d}"/></svg>\n`
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1"))) {
  const papka = path.join(process.cwd(), "public", "qr")
  fs.mkdirSync(papka, { recursive: true })
  const HAVOLALAR = { telegram: "https://t.me/ahadovoff", instagram: "https://www.instagram.com/ahadovoff/" }
  for (const [nom, url] of Object.entries(HAVOLALAR)) {
    fs.writeFileSync(path.join(papka, `${nom}.svg`), qrSvg(url))
    console.log(`${nom}.svg ← ${url}`)
  }
}
