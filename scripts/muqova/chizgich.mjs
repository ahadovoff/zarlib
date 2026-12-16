// Rasmli muqovalar uchun chizish asboblari (SVG qismlar).
// Har bir funksiya `c` (muqova konteksti) ga element qo'shadi. O'lcham: 400×600, chap 26px — umurtqa.

/** Sonni 1 xonagacha yaxlitlaydi (SVG fayl kichikroq bo'lsin) */
export const r1 = (n) => Math.round(n * 10) / 10

/** Takrorlanadigan tasodifiy sonlar (har kitob uchun bir xil natija) */
export function urugli(matn) {
  let h = 2166136261
  for (const ch of matn) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Muqova chizish konteksti: SVG qismlarini yig'adi va noyob id lar beradi */
export function kontekst(id) {
  const c = { id: id.replace(/[^a-z0-9]/gi, ""), defs: [], el: [], n: 0, rnd: urugli(id) }
  c.uid = () => `${c.id}${c.n++}`
  c.add = (s) => c.el.push(s)
  return c
}

// ---------- Fon va yorug'lik ----------
export function fon(c, ranglar, { x = 0, y = 0, w = 400, h = 600, yon = "v" } = {}) {
  const id = c.uid()
  const [x2, y2] = yon === "v" ? [0, 1] : yon === "d" ? [1, 1] : [1, 0]
  c.defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${ranglar
    .map((r, i) => `<stop offset="${r1(i / Math.max(1, ranglar.length - 1))}" stop-color="${r}"/>`)
    .join("")}</linearGradient>`)
  c.add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>`)
}

/** Yumshoq yorug' dog' (nur) */
export function nur(c, cx, cy, r, rang, op = 0.6) {
  const id = c.uid()
  c.defs.push(`<radialGradient id="${id}"><stop offset="0" stop-color="${rang}" stop-opacity="${op}"/><stop offset="1" stop-color="${rang}" stop-opacity="0"/></radialGradient>`)
  c.add(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})"/>`)
}

/** Quyosh: halqa va nurlari bilan */
export function quyosh(c, cx, cy, r, rang, { halqa, nurlar } = {}) {
  nur(c, cx, cy, r * 2.6, rang, 0.45)
  if (halqa) c.add(`<g fill="none" stroke="${halqa}" opacity=".55">${[1.35, 1.75, 2.2].map((k, i) => `<circle cx="${cx}" cy="${cy}" r="${r1(r * k)}" stroke-width="${1.4 - i * 0.35}"/>`).join("")}</g>`)
  if (nurlar) {
    const s = []
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      s.push(`<path d="M${r1(cx + Math.cos(a) * r * 1.25)} ${r1(cy + Math.sin(a) * r * 1.25)} L${r1(cx + Math.cos(a) * r * 1.65)} ${r1(cy + Math.sin(a) * r * 1.65)}"/>`)
    }
    c.add(`<g stroke="${nurlar}" stroke-width="3" stroke-linecap="round">${s.join("")}</g>`)
  }
  c.add(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${rang}"/>`)
}

/** Yangi oy (o'roqsimon), o'ng tomoni yorug' */
export function oy(c, cx, cy, r, rang, { nurRang } = {}) {
  if (nurRang) nur(c, cx, cy, r * 3, nurRang, 0.35)
  c.add(`<path d="M${cx} ${cy - r} A${r} ${r} 0 1 1 ${cx} ${cy + r} A${r1(r * 0.72)} ${r} 0 1 0 ${cx} ${cy - r} Z" fill="${rang}" transform="rotate(-25 ${cx} ${cy})"/>`)
}

/** To'lin oy (dog'lari bilan) */
export function tolinOy(c, cx, cy, r, rang, dog = "#00000022") {
  nur(c, cx, cy, r * 3, rang, 0.3)
  c.add(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${rang}"/><g fill="${dog}"><circle cx="${r1(cx - r * 0.3)}" cy="${r1(cy - r * 0.2)}" r="${r1(r * 0.18)}"/><circle cx="${r1(cx + r * 0.25)}" cy="${r1(cy + r * 0.3)}" r="${r1(r * 0.12)}"/><circle cx="${r1(cx + r * 0.35)}" cy="${r1(cy - r * 0.35)}" r="${r1(r * 0.08)}"/></g>`)
}

/** Berilgan sohada tasodifiy yulduzlar */
export function yulduzlar(c, n, [x0, y0, x1, y1], rang = "#fdf6e0") {
  const s = []
  for (let i = 0; i < n; i++) {
    const x = r1(x0 + c.rnd() * (x1 - x0))
    const y = r1(y0 + c.rnd() * (y1 - y0))
    const r = r1(0.6 + c.rnd() * 1.6)
    s.push(c.rnd() < 0.12 ? yulduzShakl(x, y, r * 3) : `<circle cx="${x}" cy="${y}" r="${r}"/>`)
  }
  c.add(`<g fill="${rang}" opacity=".9">${s.join("")}</g>`)
}
const yulduzShakl = (x, y, r) => `<path d="M${x} ${r1(y - r)} L${r1(x + r * 0.28)} ${r1(y - r * 0.28)} L${r1(x + r)} ${y} L${r1(x + r * 0.28)} ${r1(y + r * 0.28)} L${x} ${r1(y + r)} L${r1(x - r * 0.28)} ${r1(y + r * 0.28)} L${r1(x - r)} ${y} L${r1(x - r * 0.28)} ${r1(y - r * 0.28)} Z"/>`
/** Bitta to'rt qirrali yulduz */
export const yulduz = (c, x, y, r, rang) => c.add(`<g fill="${rang}">${yulduzShakl(x, y, r)}</g>`)

/** Bulut */
export function bulut(c, x, y, s, rang, op = 0.8) {
  c.add(`<g fill="${rang}" opacity="${op}" transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="34" ry="12"/><ellipse cx="-14" cy="-8" rx="16" ry="12"/><ellipse cx="10" cy="-12" rx="18" ry="15"/><ellipse cx="28" cy="-4" rx="12" ry="9"/></g>`)
}

// ---------- Yer ----------
/** To'lqinsimon tepalik qatlami (base — o'rtacha balandlik) */
export function tepalik(c, base, amp, rang, { tez = 1, faza = 0, op = 1 } = {}) {
  const p = [`M0 600 L0 ${r1(base)}`]
  for (let x = 0; x <= 400; x += 20) {
    const y = base + Math.sin((x / 400) * Math.PI * 2 * tez + faza) * amp + Math.sin((x / 400) * Math.PI * 5 * tez + faza * 2) * amp * 0.3
    p.push(`L${x} ${r1(y)}`)
  }
  p.push("L400 600 Z")
  c.add(`<path d="${p.join(" ")}" fill="${rang}" opacity="${op}"/>`)
}

/** Tog' tizmasi: cho'qqilar [x, balandlik(y)], ixtiyoriy qor qalpoqlari */
export function toglar(c, base, cho, rang, qor) {
  const p = [`M0 ${base}`]
  let oldingi = [0, base]
  for (const [x, y] of cho) {
    p.push(`L${r1((oldingi[0] + x) / 2)} ${r1(Math.max(y, oldingi[1]) + (base - Math.max(y, oldingi[1])) * 0.35)}`)
    p.push(`L${x} ${y}`)
    oldingi = [x, y]
  }
  p.push(`L400 ${r1(base - 10)} L400 600 L0 600 Z`)
  c.add(`<path d="${p.join(" ")}" fill="${rang}"/>`)
  if (qor) {
    const q = cho.map(([x, y]) => `<path d="M${x} ${y} L${r1(x - 18)} ${r1(y + 22)} L${r1(x - 8)} ${r1(y + 17)} L${x} ${r1(y + 26)} L${r1(x + 9)} ${r1(y + 16)} L${r1(x + 18)} ${r1(y + 22)} Z"/>`)
    c.add(`<g fill="${qor}">${q.join("")}</g>`)
  }
}

/** Yer (pastki yaxlit qism) */
export const yer = (c, y, rang) => c.add(`<rect x="0" y="${y}" width="400" height="${600 - y}" fill="${rang}"/>`)

/** Yo'l (berilgan chiziq bo'yicha) */
export function yol(c, d, rang, op = 0.5) {
  c.add(`<path d="${d}" fill="${rang}" opacity="${op}"/>`)
}

/** Daryo va undagi yorug' aks */
export function daryo(c, y, rang, nurRang) {
  c.add(`<path d="M0 ${y} Q120 ${y - 14} 220 ${y + 4} T400 ${y - 6} V${y + 40} Q260 ${y + 26} 160 ${y + 44} T0 ${y + 36} Z" fill="${rang}"/>`)
  if (nurRang) c.add(`<g stroke="${nurRang}" stroke-width="2" stroke-linecap="round" opacity=".6"><path d="M90 ${y + 14} h40"/><path d="M200 ${y + 22} h60"/><path d="M300 ${y + 12} h34"/></g>`)
}

// ---------- O'simliklar ----------
export function terak(c, x, base, h, rang) {
  const w = h * 0.16
  c.add(`<g fill="${rang}"><path d="M${x} ${r1(base - h)} C${r1(x + w)} ${r1(base - h * 0.75)} ${r1(x + w * 0.9)} ${r1(base - h * 0.2)} ${x} ${r1(base - h * 0.08)} C${r1(x - w * 0.9)} ${r1(base - h * 0.2)} ${r1(x - w)} ${r1(base - h * 0.75)} ${x} ${r1(base - h)} Z"/><rect x="${r1(x - 1.5)}" y="${r1(base - h * 0.12)}" width="3" height="${r1(h * 0.12)}"/></g>`)
}

/** Dumaloq daraxt (tana bilan) */
export function daraxt(c, x, base, r, rang, tana) {
  c.add(`<g fill="${rang}"><rect x="${r1(x - r * 0.1)}" y="${r1(base - r * 1.2)}" width="${r1(r * 0.2)}" height="${r1(r * 1.2)}" fill="${tana ?? rang}"/><circle cx="${x}" cy="${r1(base - r * 1.5)}" r="${r}"/><circle cx="${r1(x - r * 0.6)}" cy="${r1(base - r * 1.1)}" r="${r1(r * 0.65)}"/><circle cx="${r1(x + r * 0.6)}" cy="${r1(base - r * 1.15)}" r="${r1(r * 0.7)}"/></g>`)
}

/** Gullagan shox (o'rik/olcha): shox va gullar */
export function gullaganShox(c, x, y, s, shoxRang, gulRang, { chapga = false } = {}) {
  const t = `translate(${x} ${y}) scale(${chapga ? -s : s} ${s})`
  const gullar = [[40, -10], [70, -26], [95, -14], [120, -34], [60, 8], [145, -22], [100, 10], [30, 14], [160, -8], [128, 4]]
  c.add(`<g transform="${t}"><path d="M0 0 C40 -6 80 -20 170 -30 M70 -16 C90 -40 110 -50 130 -56 M100 -22 C120 -6 140 0 165 4" fill="none" stroke="${shoxRang}" stroke-width="4" stroke-linecap="round"/>${gullar
    .map(([gx, gy]) => `<g transform="translate(${gx} ${gy})" fill="${gulRang}"><circle r="4" cx="0" cy="-5"/><circle r="4" cx="5" cy="-1"/><circle r="4" cx="3" cy="5"/><circle r="4" cx="-3" cy="5"/><circle r="4" cx="-5" cy="-1"/><circle r="1.8" fill="#f6c453"/></g>`)
    .join("")}</g>`)
}

/** Gul */
export function gul(c, x, y, s, rang, barg = "#2f5a3a") {
  c.add(`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C-4 30 4 60 0 90" stroke="${barg}" stroke-width="3" fill="none"/><path d="M0 40 C-20 30 -28 40 -30 50 C-16 52 -6 48 0 40 Z M0 58 C18 50 28 58 30 66 C16 70 6 66 0 58 Z" fill="${barg}"/><g fill="${rang}"><circle cx="0" cy="-6" r="14"/><path d="M-16 -4 C-22 14 -6 22 0 18 C6 22 22 14 16 -4 C10 8 -10 8 -16 -4 Z"/></g><path d="M-6 -10 C0 -2 6 -6 6 -12 M-8 -2 C0 6 8 2 10 -4" stroke="#00000040" stroke-width="1.6" fill="none"/></g>`)
}

/** Lola */
export function lola(c, x, y, s, rang, barg = "#2f6b3a") {
  c.add(`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V70" stroke="${barg}" stroke-width="3"/><path d="M0 50 C-18 36 -22 20 -20 10 C-8 22 -2 36 0 50 Z M0 60 C16 48 22 34 22 22 C10 32 2 44 0 60 Z" fill="${barg}"/><path d="M-14 -24 L-7 -14 L0 -28 L7 -14 L14 -24 L14 -4 C14 6 -14 6 -14 -4 Z" fill="${rang}"/></g>`)
}

/** Sarv daraxti */
export function sarv(c, x, base, h, rang) {
  c.add(`<path d="M${x} ${base - h} C${r1(x + h * 0.12)} ${r1(base - h * 0.6)} ${r1(x + h * 0.1)} ${r1(base - h * 0.1)} ${x} ${base} C${r1(x - h * 0.1)} ${r1(base - h * 0.1)} ${r1(x - h * 0.12)} ${r1(base - h * 0.6)} ${x} ${base - h} Z" fill="${rang}"/>`)
}

// ---------- Me'morchilik ----------
export function minora(c, x, base, h, w, rang) {
  c.add(`<g fill="${rang}"><path d="M${r1(x - w / 2)} ${base} L${r1(x - w * 0.4)} ${r1(base - h)} L${r1(x + w * 0.4)} ${r1(base - h)} L${r1(x + w / 2)} ${base} Z"/><rect x="${r1(x - w * 0.62)}" y="${r1(base - h - 8)}" width="${r1(w * 1.24)}" height="8"/><rect x="${r1(x - w * 0.36)}" y="${r1(base - h - 22)}" width="${r1(w * 0.72)}" height="14"/><path d="M${r1(x - w * 0.36)} ${r1(base - h - 22)} Q${x} ${r1(base - h - 22 - w * 1.1)} ${r1(x + w * 0.36)} ${r1(base - h - 22)} Z"/></g>`)
}

/** Gumbaz */
export function gumbaz(c, x, base, w, h, rang) {
  c.add(`<g fill="${rang}"><rect x="${r1(x - w / 2)}" y="${r1(base - h * 0.45)}" width="${w}" height="${r1(h * 0.45)}"/><rect x="${r1(x - w * 0.36)}" y="${r1(base - h * 0.58)}" width="${r1(w * 0.72)}" height="${r1(h * 0.14)}"/><path d="M${r1(x - w * 0.36)} ${r1(base - h * 0.57)} Q${r1(x - w * 0.38)} ${r1(base - h * 1.02)} ${x} ${r1(base - h * 1.04)} Q${r1(x + w * 0.38)} ${r1(base - h * 1.02)} ${r1(x + w * 0.36)} ${r1(base - h * 0.57)} Z"/><rect x="${r1(x - 1)}" y="${r1(base - h * 1.16)}" width="2" height="${r1(h * 0.13)}"/></g>`)
}

/** Peshtoq (ravoqli darvoza) */
export function peshtoq(c, x, base, w, h, rang, ich) {
  const iw = w * 0.5
  c.add(`<g><rect x="${r1(x - w / 2)}" y="${r1(base - h)}" width="${w}" height="${h}" fill="${rang}"/><path d="M${r1(x - iw / 2)} ${base} V${r1(base - h * 0.55)} Q${x} ${r1(base - h * 0.95)} ${r1(x + iw / 2)} ${r1(base - h * 0.55)} V${base} Z" fill="${ich}"/></g>`)
}

/** Eski shahar siluyeti: gumbaz, minora va uylar aralash */
export function shahar(c, base, rang, { zich = 1, balandlik = 1, chegara = [26, 400] } = {}) {
  const [a, b] = chegara
  let x = a + 6
  while (x < b) {
    const t = c.rnd()
    if (t < 0.22 * zich) {
      minora(c, r1(x + 8), base, r1((70 + c.rnd() * 60) * balandlik), 14, rang)
      x += 26
    } else if (t < 0.55) {
      const w = 40 + c.rnd() * 30
      gumbaz(c, r1(x + w / 2), base, r1(w), r1((50 + c.rnd() * 30) * balandlik), rang)
      x += w + 4
    } else {
      const w = 24 + c.rnd() * 30
      const h = (18 + c.rnd() * 26) * balandlik
      c.add(`<rect x="${r1(x)}" y="${r1(base - h)}" width="${r1(w)}" height="${r1(h)}" fill="${rang}"/>`)
      x += w
    }
  }
}

/** Qishloq uylari: tekis tomli, derazalari bilan */
export function uylar(c, base, rang, deraza, { soni = 6, bal = 1 } = {}) {
  const w = 374 / soni
  for (let i = 0; i < soni; i++) {
    const x = 26 + i * w + c.rnd() * 6
    const h = (34 + c.rnd() * 30) * bal
    const uw = w * (0.7 + c.rnd() * 0.3)
    c.add(`<rect x="${r1(x)}" y="${r1(base - h)}" width="${r1(uw)}" height="${r1(h + 2)}" fill="${rang}"/><rect x="${r1(x - 3)}" y="${r1(base - h - 4)}" width="${r1(uw + 6)}" height="5" fill="${rang}"/>`)
    if (deraza && c.rnd() < 0.7) c.add(`<rect x="${r1(x + uw * 0.35)}" y="${r1(base - h * 0.62)}" width="${r1(uw * 0.22)}" height="${r1(h * 0.26)}" fill="${deraza}"/>`)
  }
}

/** Ravoqli eshik (ochiq bo'lsa ichidan nur chiqadi) */
export function eshik(c, x, base, w, h, rang, ich, { ochiq = false, nur: nurRang } = {}) {
  c.add(`<rect x="${r1(x - w / 2 - 8)}" y="${r1(base - h - 8)}" width="${r1(w + 16)}" height="${r1(h + 8)}" fill="${rang}"/>`)
  c.add(`<rect x="${r1(x - w / 2)}" y="${r1(base - h)}" width="${w}" height="${h}" fill="${ich}"/>`)
  if (ochiq) c.add(`<path d="M${r1(x - w / 2)} ${r1(base - h)} L${r1(x - w / 2 - w * 0.35)} ${r1(base - h + 10)} L${r1(x - w / 2 - w * 0.35)} ${r1(base - 4)} L${r1(x - w / 2)} ${base} Z" fill="${rang}" opacity=".85"/>`)
  if (nurRang) c.add(`<path d="M${r1(x - w / 2)} ${base} L${r1(x + w / 2)} ${base} L${r1(x + w * 1.4)} ${r1(base + 70)} L${r1(x - w * 1.1)} ${r1(base + 70)} Z" fill="${nurRang}" opacity=".35"/>`)
}

// ---------- Odamlar va hayvonlar ----------
export function odam(c, x, base, s, rang, { yurish = false, ayol = false, bola = false, qol = false } = {}) {
  const k = bola ? 0.75 : 1
  const parts = [
    `<circle cx="0" cy="${-60 * k}" r="${7 * k}"/>`,
    ayol
      ? `<path d="M${-6 * k} ${-52 * k} Q0 ${-56 * k} ${6 * k} ${-52 * k} L${13 * k} ${-4 * k} L${-13 * k} ${-4 * k} Z"/>`
      : `<path d="M${-7 * k} ${-52 * k} L${7 * k} ${-52 * k} L${8 * k} ${-24 * k} L${-8 * k} ${-24 * k} Z"/>`,
  ]
  if (!ayol) {
    parts.push(
      yurish
        ? `<path d="M${-6 * k} ${-25 * k} L${-13 * k} 0 L${-8 * k} 0 L${-1 * k} ${-22 * k} Z M${2 * k} ${-24 * k} L${11 * k} ${-1 * k} L${15 * k} ${-3 * k} L${7 * k} ${-25 * k} Z"/>`
        : `<path d="M${-7 * k} ${-25 * k} L${-6 * k} 0 L${-1 * k} 0 L0 ${-22 * k} Z M0 ${-22 * k} L${1 * k} 0 L${6 * k} 0 L${7 * k} ${-25 * k} Z"/>`
    )
  }
  if (ayol) parts.push(`<path d="M${-5 * k} ${-62 * k} Q${-12 * k} ${-40 * k} ${-8 * k} ${-18 * k} L${-5 * k} ${-18 * k} Q${-7 * k} ${-40 * k} ${-1 * k} ${-58 * k} Z"/>`)
  if (qol) parts.push(`<path d="M${6 * k} ${-50 * k} L${22 * k} ${-70 * k} L${25 * k} ${-67 * k} L${9 * k} ${-46 * k} Z"/>`)
  else parts.push(`<path d="M${6 * k} ${-50 * k} L${12 * k} ${-30 * k} L${9 * k} ${-29 * k} L${4 * k} ${-46 * k} Z M${-6 * k} ${-50 * k} L${-12 * k} ${-30 * k} L${-9 * k} ${-29 * k} L${-4 * k} ${-46 * k} Z"/>`)
  c.add(`<g fill="${rang}" transform="translate(${x} ${base}) scale(${s})">${parts.join("")}</g>`)
}

/** Otliq (yuguryotgan yoki turgan) */
export function otliq(c, x, y, s, rang, { yugur = false } = {}) {
  c.add(`<g transform="translate(${x} ${y}) scale(${s})" fill="${rang}">
<ellipse cx="0" cy="-17" rx="20" ry="8"/><path d="M-12 -21 L-22 -38 L-26 -37 L-34 -30 L-32 -27 L-24 -31 L-16 -16 Z"/><path d="M-23 -38 L-21 -44 L-19 -38 Z"/>
<path d="M18 -21 C27 -20 30 -10 26 -2 C25 -9 22 -14 17 -14 Z"/>
${yugur ? `<path d="M-15 -12 L-26 -4 L-24 -1 L-12 -9 Z M-8 -11 L-14 0 L-10 1 L-4 -10 Z M9 -11 L18 -2 L21 -4 L12 -12 Z M15 -12 L28 -8 L28 -5 L16 -9 Z"/>` : `<path d="M-15 -12 L-18 0 L-15 0 L-12 -11 Z M-8 -11 L-7 0 L-4 0 L-5 -11 Z M9 -11 L11 0 L14 0 L12 -11 Z M15 -12 L19 0 L22 0 L17 -13 Z"/>`}
<path d="M-5 -24 L-3 -42 L4 -42 L6 -24 Z"/><circle cx="0.5" cy="-47" r="5"/><path d="M-5 -50 Q0.5 -57 6 -50 Z"/>
<path d="M1 -25 L3 -12 L6 -12 L5 -25 Z"/><path d="M4 -40 L14 -33 L12 -31 L3 -37 Z"/></g>`)
}

/** Tuya */
export function tuya(c, x, base, s, rang) {
  c.add(`<g fill="${rang}" transform="translate(${x} ${base}) scale(${s})"><path d="M-30 -30 Q-26 -46 -14 -44 Q-8 -58 2 -46 Q10 -54 18 -42 Q24 -36 24 -28 L22 -24 L-26 -24 Z"/><path d="M22 -36 Q32 -40 34 -56 L40 -60 L46 -56 L44 -52 L40 -52 Q38 -36 26 -26 Z"/><path d="M-24 -26 L-26 0 L-22 0 L-19 -25 Z M-14 -25 L-14 0 L-10 0 L-10 -25 Z M8 -25 L8 0 L12 0 L12 -25 Z M17 -26 L20 0 L24 0 L21 -26 Z"/><path d="M-30 -30 Q-36 -26 -34 -14" stroke="${rang}" stroke-width="2" fill="none"/></g>`)
}

/** Uchayotgan qush */
export function qush(c, x, y, s, rang) {
  c.add(`<path d="M${x - 10 * s} ${y} Q${x - 5 * s} ${y - 6 * s} ${x} ${y} Q${x + 5 * s} ${y - 6 * s} ${x + 10 * s} ${y}" fill="none" stroke="${rang}" stroke-width="${r1(1.8 * Math.sqrt(s))}" stroke-linecap="round"/>`)
}

/** Shoxda o'tirgan bulbul (o'ngga qaragan) */
export function bulbul(c, x, y, s, rang, { chapga = false } = {}) {
  c.add(`<g fill="${rang}" transform="translate(${x} ${y}) scale(${chapga ? -s : s} ${s})"><path d="M-18 -2 Q-6 -20 10 -14 Q18 -24 24 -16 L32 -15 L24 -11 Q22 0 10 4 Q-4 8 -18 -2 Z"/><path d="M-16 -3 L-32 -10 L-30 -2 Z"/><path d="M2 4 L0 10 M8 4 L8 10" stroke="${rang}" stroke-width="1.6"/></g>`)
}

/** Lochin */
export function lochin(c, x, y, s, rang) {
  c.add(`<g fill="${rang}" transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 Q-30 -26 -70 -20 Q-44 -12 -30 0 Q-44 6 -60 22 Q-26 12 -6 8 L-2 26 L6 26 L6 8 Q26 12 60 22 Q44 6 30 0 Q44 -12 70 -20 Q30 -26 0 0 Z"/><circle cx="0" cy="-4" r="6"/><path d="M4 -6 L12 -2 L4 0 Z"/></g>`)
}

// ---------- Narsalar ----------
export function kitobOchiq(c, x, y, w, muqova, sahifa, chiziq) {
  const h = w * 0.42
  c.add(`<g transform="translate(${x} ${y})"><path d="M${-w / 2 - 6} ${h * 0.12} L0 ${h * 0.28} L${w / 2 + 6} ${h * 0.12} L${w / 2 + 6} ${h + 8} L0 ${h + 16} L${-w / 2 - 6} ${h + 8} Z" fill="${muqova}"/><path d="M0 ${h * 0.2} Q${-w * 0.25} ${-h * 0.05} ${-w / 2} ${h * 0.05} L${-w / 2} ${h} Q${-w * 0.25} ${h * 0.92} 0 ${h + 8} Z" fill="${sahifa}"/><path d="M0 ${h * 0.2} Q${w * 0.25} ${-h * 0.05} ${w / 2} ${h * 0.05} L${w / 2} ${h} Q${w * 0.25} ${h * 0.92} 0 ${h + 8} Z" fill="${sahifa}"/>${chiziq ? [0.3, 0.45, 0.6, 0.75].map((k) => `<path d="M${-w * 0.42} ${r1(h * k)} Q${-w * 0.22} ${r1(h * k - 6)} -8 ${r1(h * k + 6)} M8 ${r1(h * k + 6)} Q${w * 0.22} ${r1(h * k - 6)} ${w * 0.42} ${r1(h * k)}" stroke="${chiziq}" stroke-width="1.6" fill="none"/>`).join("") : ""}</g>`)
}

/** Qalam (pero) */
export function qalam(c, x, y, s, rang, tomir) {
  c.add(`<g transform="translate(${x} ${y}) scale(${s}) rotate(-35)"><path d="M0 0 C-14 -40 -10 -90 0 -130 C10 -90 14 -40 0 0 Z" fill="${rang}"/><path d="M0 -4 L0 -124" stroke="${tomir}" stroke-width="1.4"/>${[-30, -50, -70, -90, -110].map((yy) => `<path d="M0 ${yy} L-8 ${yy + 10} M0 ${yy} L8 ${yy + 10}" stroke="${tomir}" stroke-width=".9"/>`).join("")}<path d="M0 0 L-2 14 L0 20 L2 14 Z" fill="${tomir}"/></g>`)
}

/** Siyohdon */
export function siyohdon(c, x, base, s, rang, ich) {
  c.add(`<g transform="translate(${x} ${base}) scale(${s})"><path d="M-24 0 Q-28 -26 -14 -32 L14 -32 Q28 -26 24 0 Z" fill="${rang}"/><rect x="-10" y="-42" width="20" height="10" fill="${rang}"/><ellipse cx="0" cy="-42" rx="10" ry="3" fill="${ich}"/></g>`)
}

/** Yonib turgan sham */
export function sham(c, x, base, s, rang, olov) {
  nur(c, x, base - 70 * s, 80 * s, olov, 0.5)
  c.add(`<g transform="translate(${x} ${base}) scale(${s})"><ellipse cx="0" cy="0" rx="30" ry="6" fill="${rang}" opacity=".9"/><rect x="-10" y="-56" width="20" height="56" fill="${rang}"/><path d="M-10 -56 Q-4 -50 0 -56 Q6 -50 10 -56" fill="${rang}"/><path d="M0 -60 V-66" stroke="#2a1a10" stroke-width="1.5"/><path d="M0 -92 C8 -80 8 -70 0 -64 C-8 -70 -8 -80 0 -92 Z" fill="${olov}"/><path d="M0 -82 C3 -76 3 -70 0 -67 C-3 -70 -3 -76 0 -82 Z" fill="#fff7d6"/></g>`)
}

/** Osma chiroq */
export function chiroq(c, x, y, s, rang, olov) {
  nur(c, x, y + 30 * s, 60 * s, olov, 0.55)
  c.add(`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -60 V0" stroke="${rang}" stroke-width="1.5"/><path d="M-12 0 h24 l-4 8 h-16 Z" fill="${rang}"/><path d="M-14 8 Q-18 30 -10 50 h20 Q18 30 14 8 Z" fill="${olov}" opacity=".9"/><path d="M-14 8 Q-18 30 -10 50 h20 Q18 30 14 8 Z M-6 8 V50 M6 8 V50" stroke="${rang}" stroke-width="2" fill="none"/><path d="M-12 50 h24 l-6 8 h-12 Z" fill="${rang}"/></g>`)
}

/** Sahna pardasi */
export function parda(c, rang, soya) {
  c.add(`<path d="M0 0 H150 Q140 120 110 230 Q86 330 30 600 H0 Z" fill="${rang}"/><path d="M400 0 H250 Q260 120 290 230 Q314 330 370 600 H400 Z" fill="${rang}"/><g stroke="${soya}" stroke-width="5" opacity=".5" fill="none"><path d="M40 0 Q34 300 14 600"/><path d="M80 0 Q70 260 40 520"/><path d="M120 0 Q104 200 70 380"/><path d="M360 0 Q366 300 386 600"/><path d="M320 0 Q330 260 360 520"/><path d="M280 0 Q296 200 330 380"/></g><path d="M0 0 H400 V48 Q300 70 200 50 Q100 70 0 48 Z" fill="${rang}"/><path d="M0 48 Q100 70 200 50 Q300 70 400 48" stroke="${soya}" stroke-width="4" fill="none" opacity=".6"/>`)
}

/** To'lqinli chiziq (dengiz yoki daryo yuzasi) */
export function tolqin(c, y, rang, { amp = 8, qadam = 40, op = 1 } = {}) {
  const p = [`M0 600 L0 ${y}`]
  for (let x = 0; x < 400; x += qadam) p.push(`Q${x + qadam / 4} ${y - amp} ${x + qadam / 2} ${y} T${x + qadam} ${y}`)
  p.push("L400 600 Z")
  c.add(`<path d="${p.join(" ")}" fill="${rang}" opacity="${op}"/>`)
}

/** Yelkanli kema */
export function kema(c, x, base, s, rang, yelkan) {
  c.add(`<g transform="translate(${x} ${base}) scale(${s})"><path d="M-50 -10 L50 -10 L36 10 L-38 10 Z" fill="${rang}"/><path d="M0 -10 V-90" stroke="${rang}" stroke-width="3"/><path d="M2 -86 Q40 -60 34 -16 L2 -16 Z" fill="${yelkan}"/><path d="M-2 -76 Q-30 -56 -26 -18 L-2 -18 Z" fill="${yelkan}" opacity=".85"/></g>`)
}

/** Yurak */
export function yurak(c, x, y, s, rang) {
  c.add(`<path transform="translate(${x} ${y}) scale(${s})" d="M0 30 C-40 0 -40 -30 -18 -34 C-6 -36 0 -26 0 -20 C0 -26 6 -36 18 -34 C40 -30 40 0 0 30 Z" fill="${rang}"/>`)
}

/** Qafas */
export function qafas(c, x, y, s, rang) {
  const t = []
  for (let i = -3; i <= 3; i++) t.push(`<path d="M${i * 10} -60 Q${i * 9} -66 ${i * 4} -72 M${i * 10} -60 V0"/>`)
  c.add(`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${rang}" stroke-width="2"><path d="M-30 -60 Q0 -86 30 -60"/>${t.join("")}<path d="M-34 0 H34 M-32 -60 H32"/><circle cx="0" cy="-80" r="5"/></g>`)
}

/** Zanjir (ikki nuqta orasida) */
export function zanjir(c, x0, y0, x1, y1, rang, n = 7) {
  const s = []
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const x = x0 + (x1 - x0) * t
    const y = y0 + (y1 - y0) * t
    const a = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI + (i % 2 ? 90 : 0)
    s.push(`<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="12" ry="6" transform="rotate(${r1(a)} ${r1(x)} ${r1(y)})"/>`)
  }
  c.add(`<g fill="none" stroke="${rang}" stroke-width="3.5">${s.join("")}</g>`)
}

/** Fonda suzib yuruvchi harflar */
export function harflar(c, matnlar, rang, { y0 = 260, shrift = "Georgia, serif", olcham = 40, op = 0.9 } = {}) {
  c.add(`<g fill="${rang}" opacity="${op}" font-family="${shrift}" font-weight="bold" text-anchor="middle">${matnlar
    .map(([t, x, y, k = 1, rot = 0]) => `<text x="${x}" y="${y ?? y0}" font-size="${r1(olcham * k)}" transform="rotate(${rot} ${x} ${y ?? y0})">${t}</text>`)
    .join("")}</g>`)
}

/** Sandiq */
export function sandiq(c, x, y, s, rang, qopqoq) {
  c.add(`<g transform="translate(${x} ${y}) scale(${s})"><rect x="-40" y="-26" width="80" height="40" fill="${rang}"/><path d="M-42 -26 Q0 -54 42 -26 Z" fill="${qopqoq}"/><path d="M-40 -8 H40 M-20 -26 V14 M20 -26 V14" stroke="${qopqoq}" stroke-width="3"/></g>`)
}

/** Do'ppi (naqshli qalpoq) */
export function qalpoq(c, x, y, s, rang, naqsh) {
  c.add(`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-40 0 L-36 -34 L36 -34 L40 0 Z" fill="${rang}"/><path d="M-36 -34 L-30 -50 L30 -50 L36 -34 Z" fill="${rang}"/><g fill="none" stroke="${naqsh}" stroke-width="2.4"><path d="M-24 -6 Q-18 -26 -10 -6 M10 -6 Q18 -26 24 -6 M-6 -38 Q0 -48 6 -38"/><path d="M-40 -2 H40"/></g></g>`)
}

/** Tanbur (cholg'u) */
export function tanbur(c, x, y, s, rang, tor) {
  c.add(`<g transform="translate(${x} ${y}) scale(${s}) rotate(-28)"><ellipse cx="0" cy="40" rx="26" ry="34" fill="${rang}"/><rect x="-4" y="-150" width="8" height="160" fill="${rang}"/><path d="M-6 -150 L-8 -166 L8 -166 L6 -150 Z" fill="${rang}"/><g stroke="${tor}" stroke-width=".8"><path d="M-2 -150 V60 M0 -150 V62 M2 -150 V60"/></g>${[-120, -90, -60, -30].map((yy) => `<path d="M-5 ${yy} H5" stroke="${tor}" stroke-width="1.4"/>`).join("")}</g>`)
}

/** Rasadxona */
export function rasadxona(c, x, base, s, rang, chiziq) {
  c.add(`<g transform="translate(${x} ${base}) scale(${s})"><path d="M-90 0 V-60 Q0 -130 90 -60 V0 Z" fill="${rang}"/><g fill="none" stroke="${chiziq}" stroke-width="2" opacity=".8"><path d="M-70 0 A90 90 0 0 1 20 -100"/><path d="M-60 -2 A80 80 0 0 1 14 -88"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${-70 + i * 16} -${i * 15 + 4} l6 -6"/>`).join("")}</g><g fill="${chiziq}" opacity=".6">${[-60, -20, 20, 60].map((xx) => `<rect x="${xx - 6}" y="-40" width="12" height="26"/>`).join("")}</g></g>`)
}

/** Teatr niqobi */
export function maska(c, x, y, s, rang, ko) {
  c.add(`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-40 -40 Q0 -56 40 -40 Q46 0 30 30 Q0 50 -30 30 Q-46 0 -40 -40 Z" fill="${rang}"/><g fill="${ko}"><path d="M-26 -14 Q-16 -24 -6 -14 Q-16 -6 -26 -14 Z"/><path d="M6 -14 Q16 -24 26 -14 Q16 -6 6 -14 Z"/><path d="M-16 14 Q0 28 16 14 Q0 20 -16 14 Z"/></g><path d="M-40 -40 L-50 -66 L-28 -48 Z M40 -40 L50 -66 L28 -48 Z" fill="${rang}"/></g>`)
}

/** Gulxan olovi */
export function olov(c, x, base, s, tashqi, ichki) {
  nur(c, x, base - 60 * s, 110 * s, tashqi, 0.45)
  c.add(`<g transform="translate(${x} ${base}) scale(${s})"><path d="M0 -150 C30 -110 50 -80 44 -40 C40 -10 20 0 0 0 C-20 0 -40 -10 -44 -40 C-48 -70 -30 -90 -24 -120 C-14 -96 -8 -88 -4 -100 C0 -116 -2 -130 0 -150 Z" fill="${tashqi}"/><path d="M0 -90 C16 -70 24 -50 20 -30 C16 -10 8 -4 0 -4 C-8 -4 -18 -12 -20 -28 C-22 -48 -8 -60 0 -90 Z" fill="${ichki}"/></g>`)
}

/** Arava */
export function arava(c, x, base, s, rang) {
  c.add(`<g transform="translate(${x} ${base}) scale(${s})" fill="${rang}"><rect x="-40" y="-44" width="80" height="14"/><path d="M40 -38 L90 -30 L90 -27 L40 -33 Z"/><circle cx="-10" cy="-22" r="22" fill="none" stroke="${rang}" stroke-width="4"/><path d="M-10 -44 V0 M-32 -22 H12 M-26 -38 L6 -6 M6 -38 L-26 -6" stroke="${rang}" stroke-width="2"/></g>`)
}
