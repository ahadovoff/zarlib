// Har bir kitob uchun manzara. Qaytaradi: { t: "top" | "bottom", r: [sarlavha, yorliq, muallif], parda? }
// t — kitob nomi qayerda turadi. parda — matn o'qilishi uchun pastki qorong'ilik rangi.
import * as d from "./chizgich.mjs"

const { fon, nur, quyosh, oy, tolinOy, yulduzlar, yulduz, bulut, tepalik, toglar, yer, yol, daryo, terak, daraxt } = d
const { gullaganShox, gul, lola, sarv, minora, gumbaz, peshtoq, shahar, uylar, eshik, odam, otliq, tuya, qush, bulbul } = d
const { lochin, kitobOchiq, qalam, siyohdon, sham, chiroq, parda, tolqin, kema, yurak, qafas, zanjir, harflar, sandiq } = d
const { qalpoq, tanbur, rasadxona, maska, olov, arava } = d

// --- qo'shimcha shakllar ---
const kiyik = (c, x, base, s, rang) =>
  c.add(`<g fill="${rang}" transform="translate(${x} ${base}) scale(${s})"><path d="M-26 -40 Q-10 -48 14 -44 L22 -56 L20 -70 L26 -72 L28 -58 L32 -66 L36 -64 L30 -52 L34 -44 L42 -40 L40 -36 L30 -38 Q24 -30 20 -26 L22 0 L18 0 L14 -24 L-10 -24 L-14 0 L-18 0 L-18 -26 L-24 -20 L-28 0 L-32 0 L-30 -28 Q-34 -36 -26 -40 Z"/><path d="M-26 -40 L-34 -46 L-30 -38 Z"/></g>`)

const chayon = (c, x, y, s, rang) =>
  c.add(`<g fill="${rang}" stroke="${rang}" transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="10" ry="16" stroke="none"/><g fill="none" stroke-width="4" stroke-linecap="round"><path d="M0 14 Q2 30 0 40 Q-4 54 6 62 Q18 66 22 54"/><path d="M-8 -10 Q-22 -18 -26 -32"/><path d="M8 -10 Q22 -18 26 -32"/></g><path d="M22 54 L30 46 L26 58 Z"/><path d="M-26 -32 L-34 -40 L-28 -44 L-22 -36 Z M26 -32 L34 -40 L28 -44 L22 -36 Z"/><g fill="none" stroke-width="2.2"><path d="M-8 -2 L-20 -6 L-26 0 M-8 4 L-20 4 L-26 12 M-8 10 L-18 14 L-22 22 M8 -2 L20 -6 L26 0 M8 4 L20 4 L26 12 M8 10 L18 14 L22 22"/></g></g>`)

const kaltaMinor = (c, x, base, s, rang, yol1, yol2) => {
  c.add(`<g transform="translate(${x} ${base}) scale(${s})"><path d="M-46 0 L-36 -150 L36 -150 L46 0 Z" fill="${rang}"/><rect x="-38" y="-158" width="76" height="8" fill="${rang}"/>${[-20, -45, -75, -105, -132].map((yy, i) => `<rect x="${-44 + (yy * -0.06)}" y="${yy - 7}" width="${88 - (-yy * 0.12)}" height="9" fill="${i % 2 ? yol1 : yol2}"/>`).join("")}</g>`)
}

const palma = (c, x, base, h, rang) =>
  c.add(`<g fill="${rang}"><path d="M${x - 3} ${base} Q${x - 6} ${base - h * 0.5} ${x} ${base - h} L${x + 3} ${base - h} Q${x - 1} ${base - h * 0.5} ${x + 3} ${base} Z"/>${[
    [-40, 10], [-34, -6], [-16, -16], [16, -16], [34, -6], [40, 10],
  ].map(([dx, dy]) => `<path d="M${x} ${base - h} Q${x + dx * 0.5} ${base - h + dy - 14} ${x + dx} ${base - h + dy + 6} Q${x + dx * 0.5} ${base - h + dy - 6} ${x} ${base - h + 3} Z"/>`).join("")}</g>`)

const varraq = (c, x, y, w, h, rang, chiziq, rot = 0) =>
  c.add(`<g transform="rotate(${rot} ${x} ${y})"><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" fill="${rang}"/>${Array.from({ length: Math.floor(h / 14) - 1 }, (_, i) => `<path d="M${x - w / 2 + 10} ${y - h / 2 + 16 + i * 14} H${x + w / 2 - 10 - (i % 3) * 14}" stroke="${chiziq}" stroke-width="1.6"/>`).join("")}</g>`)

const varrak = (c, x, y, s, rang, dum) =>
  c.add(`<g transform="translate(${x} ${y}) scale(${s}) rotate(-12)"><path d="M0 -40 L30 0 L0 46 L-30 0 Z" fill="${rang}"/><path d="M0 -40 V46 M-30 0 H30" stroke="#00000030" stroke-width="2"/><path d="M0 46 Q-12 80 6 110 Q22 140 4 170" stroke="${dum}" stroke-width="2" fill="none"/>${[80, 110, 140].map((yy, i) => `<path d="M${i % 2 ? 0 : 4} ${yy} l-8 -4 l2 8 Z" fill="${dum}"/>`).join("")}</g>`)

const chaqmoq = (c, x, y, s, rang) =>
  c.add(`<path transform="translate(${x} ${y}) scale(${s})" d="M10 -60 L-14 4 L2 4 L-10 60 L20 -10 L4 -10 L18 -60 Z" fill="${rang}"/>`)

const doska = (c, x, y, w, h, rang, ram) =>
  c.add(`<rect x="${x - w / 2 - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" fill="${ram}"/><rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" fill="${rang}"/>`)

const blok = (c, x, y, w, h, rang, matn, mRang, olcham = 24) =>
  c.add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${rang}"/><text x="${x + w / 2}" y="${y + h / 2 + olcham * 0.35}" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="${olcham}" fill="${mRang}">${matn}</text>`)

export const sahnalar = {
  "otkan-kunlar"(c) {
    fon(c, ["#f8e9c2", "#f0bf72", "#d6713f", "#a8402a"])
    nur(c, 213, 390, 150, "#fdf0cc", 0.8)
    oy(c, 330, 252, 20, "#fdf3da")
    ;[[120, 260, 1], [146, 244, 0.8], [164, 270, 0.7]].forEach(([x, y, s]) => qush(c, x, y, s, "#6a1a22"))
    tepalik(c, 410, 8, "#9a3a2c", { op: 0.6 })
    shahar(c, 432, "#5a1520", { zich: 1.2 })
    yer(c, 432, "#3a0c14")
    yol(c, "M120 600 Q190 546 232 516 Q262 496 300 494 L314 494 Q278 500 254 518 Q214 548 188 600 Z", "#d6713f", 0.45)
    terak(c, 356, 446, 130, "#2b0a10"); terak(c, 378, 446, 104, "#2b0a10")
    otliq(c, 262, 532, 1.5, "#1c0509")
    return { t: "top", r: ["#4a0f18", "#7a2a2a", "#f6e2b0"] }
  },

  "mehrobdan-chayon"(c) {
    fon(c, ["#0f3b33", "#061a16"])
    peshtoq(c, 213, 600, 300, 500, "#1b5a4c", "#03100d")
    c.add(`<path d="M138 600 V330 Q213 190 288 330 V600" fill="none" stroke="#d8b25a" stroke-width="3"/><path d="M128 600 V326 Q213 170 298 326 V600" fill="none" stroke="#d8b25a" stroke-width="1" opacity=".6"/>`)
    for (let i = 0; i < 9; i++) c.add(`<circle cx="${80 + (i % 2) * 266}" cy="${150 + Math.floor(i / 2) * 80}" r="10" fill="none" stroke="#d8b25a" opacity=".5"/>`)
    chiroq(c, 213, 300, 1.1, "#d8b25a", "#ffd27a")
    nur(c, 213, 470, 90, "#ffd27a", 0.35)
    chayon(c, 213, 470, 1.25, "#d8b25a")
    return { t: "top", r: ["#f2dfaa", "#d8b25a", "#f2dfaa"], parda: "#03100d" }
  },

  "kecha-va-kunduz"(c) {
    c.defs.push(`<clipPath id="chapKK"><rect x="0" y="0" width="213" height="600"/></clipPath>`)
    fon(c, ["#0b1038", "#2a3480"], { w: 213 })
    fon(c, ["#f8e2a0", "#e48a3c"], { x: 213, w: 187 })
    yulduzlar(c, 26, [30, 120, 200, 420])
    c.add(`<g stroke="#fbe6a6" stroke-width="3" stroke-linecap="round" opacity=".9"><path d="M213 168 L213 140"/><path d="M262 180 L278 158"/><path d="M298 214 L322 200"/><path d="M314 262 L342 258"/><path d="M308 312 L334 324"/><path d="M286 352 L304 374"/></g>`)
    c.add(`<circle cx="213" cy="270" r="96" fill="#f6c453"/><g clip-path="url(#chapKK)"><circle cx="213" cy="270" r="96" fill="#ebe6d4"/><circle cx="236" cy="255" r="88" fill="#141c52"/></g>`)
    c.add(`<line x1="213" y1="0" x2="213" y2="440" stroke="#f0c46a" stroke-width="1" opacity=".45"/>`)
    c.add(`<path fill="#0a0d26" d="M26 600 V452 h40 v-14 h36 v20 h28 v-30 h38 v24 h30 v-12 h44 v26 h34 v-20 h28 v14 h22 V600 Z"/>`)
    terak(c, 362, 452, 120, "#0a0d26"); terak(c, 54, 452, 96, "#0a0d26")
    odam(c, 213, 428, 0.75, "#0a0d26", { ayol: true })
    return { t: "bottom", r: ["#fbeed0", "#fdf6e0", "#f0c46a"], parda: "#0a0d26" }
  },

  "baxtsiz-kuyov"(c) {
    fon(c, ["#3a0a12", "#160307"])
    nur(c, 213, 380, 200, "#ffcf7a", 0.5)
    yer(c, 470, "#2a0e08")
    c.add(`<path d="M0 470 H400 L400 480 H0 Z" fill="#5a2a14"/>`)
    sandiq(c, 300, 466, 1.1, "#8a4a1e", "#c9883a")
    odam(c, 170, 470, 1.5, "#120206", {})
    odam(c, 222, 470, 1.4, "#120206", { ayol: true })
    c.add(`<g fill="#e8b85a">${[110, 150, 190, 230, 270, 310].map((x, i) => `<circle cx="${x}" cy="${118 + (i % 2) * 8}" r="4"/>`).join("")}</g><path d="M90 110 Q213 150 336 110" stroke="#e8b85a" fill="none" stroke-width="1.5"/>`)
    parda(c, "#8a1424", "#4a0610")
    return { t: "top", r: ["#f6dfa8", "#e8b85a", "#f6dfa8"], parda: "#160307" }
  },

  uloqda(c) {
    fon(c, ["#cfe3ee", "#f4dcae", "#e6b77a"])
    quyosh(c, 320, 250, 24, "#fff2cf")
    toglar(c, 330, [[70, 230], [150, 260], [240, 210], [330, 250], [390, 225]], "#8aa1b4", "#eef4f8")
    tepalik(c, 380, 10, "#c79a5a")
    tepalik(c, 430, 6, "#a8743a", { faza: 2 })
    nur(c, 200, 470, 150, "#f4dcae", 0.6)
    otliq(c, 150, 480, 1.3, "#3a2210", { yugur: true }); otliq(c, 250, 470, 1.1, "#3a2210", { yugur: true }); otliq(c, 330, 486, 1.0, "#3a2210", { yugur: true })
    odam(c, 80, 500, 0.7, "#3a2210", { bola: true, qol: true })
    yer(c, 500, "#6e4620")
    return { t: "top", r: ["#3a2210", "#6e4620", "#f4dcae"] }
  },

  padarkush(c) {
    fon(c, ["#1a1418", "#050304"])
    nur(c, 213, 380, 190, "#ffbf6a", 0.45)
    yer(c, 480, "#140c08")
    sham(c, 120, 480, 1, "#d8c8a8", "#ffbf4a")
    odam(c, 236, 480, 1.9, "#050304", {})
    c.add(`<path d="M236 480 L380 560 L400 600 L300 600 Z" fill="#000" opacity=".35"/>`)
    maska(c, 320, 200, 0.9, "#c94a3a", "#1a1418")
    parda(c, "#4a0a0e", "#1e0406")
    return { t: "top", r: ["#f2d6a2", "#c94a3a", "#f2d6a2"], parda: "#050304" }
  },

  "turkiy-guliston"(c) {
    fon(c, ["#f3ecd2", "#d6e2bc"])
    nur(c, 213, 300, 180, "#fff8e0", 0.7)
    tepalik(c, 470, 10, "#7da36a")
    yer(c, 500, "#3f6b40")
    gul(c, 140, 330, 1.3, "#c8344a"); gul(c, 290, 350, 1.0, "#e05a6a"); gul(c, 215, 300, 1.6, "#b0283e")
    bulbul(c, 300, 290, 1.1, "#3a2a20", { chapga: true })
    kitobOchiq(c, 213, 440, 130, "#5a2a14", "#fff6dc", "#b89a6a")
    return { t: "top", r: ["#2f4a2a", "#7a6a3a", "#f3ecd2"] }
  },

  "doxtur-muhammadyor"(c) {
    fon(c, ["#0f3a4a", "#061820"])
    yulduzlar(c, 30, [30, 140, 390, 360])
    oy(c, 320, 280, 22, "#eaf4f0", { nurRang: "#eaf4f0" })
    uylar(c, 470, "#05121a", "#ffd27a", { soni: 6 })
    eshik(c, 213, 470, 44, 74, "#0a2230", "#ffd27a", { ochiq: true, nur: "#ffd27a" })
    odam(c, 213, 470, 0.95, "#0a1a20", {})
    yer(c, 470, "#05121a")
    return { t: "top", r: ["#eaf4f0", "#9fd0d0", "#eaf4f0"], parda: "#03090c" }
  },

  "vayronalar-orasidan"(c) {
    fon(c, ["#f0d6a8", "#d79a5c", "#a35a2e"])
    quyosh(c, 120, 260, 30, "#fff0c8")
    toglar(c, 360, [[60, 270], [140, 300], [230, 250], [310, 290], [380, 260]], "#8a5030")
    tepalik(c, 410, 8, "#6a3a20")
    c.add(`<g fill="#3e1e0e"><path d="M40 470 V420 L52 410 L60 426 L70 404 L80 420 V470 Z"/><path d="M300 470 V400 L312 384 L318 404 L330 392 L340 410 L352 398 V470 Z"/><rect x="250" y="440" width="40" height="30"/><path d="M250 440 L260 430 L270 442 L282 428 L290 440 Z"/></g>`)
    yer(c, 470, "#3e1e0e")
    yol(c, "M150 600 Q200 520 210 470 L222 470 Q230 520 290 600 Z", "#c98a52", 0.6)
    arava(c, 190, 520, 0.9, "#1e0c04")
    return { t: "top", r: ["#4a1e0a", "#7a3a1a", "#f0d6a8"] }
  },

  "ahmad-yassaviy"(c) {
    fon(c, ["#14304a", "#3a6a8a", "#e8b070"])
    yulduzlar(c, 30, [30, 100, 390, 260])
    oy(c, 310, 150, 18, "#fff3d0")
    nur(c, 213, 430, 220, "#ffd59a", 0.55)
    c.add(`<g fill="#1a2438"><rect x="80" y="340" width="246" height="140"/><rect x="150" y="250" width="110" height="230"/><path d="M262 340 v-30 h40 v30 Z"/></g>`)
    gumbaz(c, 300, 340, 50, 80, "#2a7a8a")
    gumbaz(c, 110, 340, 40, 60, "#2a7a8a")
    c.add(`<path d="M180 480 V330 Q205 300 230 330 V480 Z" fill="#0a1020"/><g stroke="#2a7a8a" stroke-width="3" opacity=".8">${[264, 280, 296, 312].map((y) => `<path d="M150 ${y} H260"/>`).join("")}</g>`)
    yer(c, 480, "#7a5030")
    tepalik(c, 500, 6, "#5a3820")
    return { t: "top", r: ["#fff3d0", "#cfe4f0", "#fff3d0"], parda: "#2a1a10" }
  },

  "navoiy-gazallar"(c) {
    fon(c, ["#1a1040", "#3a1e5a", "#6a2a5a"])
    yulduzlar(c, 40, [30, 40, 390, 360])
    tolinOy(c, 280, 190, 50, "#fdf0d0")
    gullaganShox(c, 30, 330, 1.4, "#1a0a20", "#f0a0b8")
    gul(c, 160, 420, 1.2, "#c8344a", "#1a3a2a")
    gul(c, 250, 440, 0.9, "#e0607a", "#1a3a2a")
    bulbul(c, 210, 300, 1.2, "#0e0618")
    tepalik(c, 520, 8, "#100820")
    return { t: "bottom", r: ["#fdf0d0", "#e8c0e0", "#f0c46a"], parda: "#0a0418" }
  },

  "bobur-gazallar"(c) {
    fon(c, ["#f2d0c0", "#c89ab8", "#5a4a7a"])
    quyosh(c, 213, 320, 40, "#ffe8c8")
    toglar(c, 360, [[60, 290], [140, 260], [220, 300], [300, 250], [380, 290]], "#7a6a9a", "#f6eef4")
    toglar(c, 410, [[40, 360], [120, 380], [210, 350], [300, 370], [390, 355]], "#4a3a6a")
    ;[60, 100, 300, 340].forEach((x, i) => sarv(c, x, 470, 120 - i * 10, "#1e1830"))
    yer(c, 470, "#1e1830")
    c.add(`<path d="M130 470 H296 V480 H130 Z" fill="#9ab8d8"/>`)
    return { t: "top", r: ["#3a2a4a", "#6a4a6a", "#f2d0c0"] }
  },

  "mashrab-sherlar"(c) {
    fon(c, ["#2a0a0a", "#7a1a10", "#d0501e"])
    nur(c, 213, 380, 220, "#ff9a3a", 0.5)
    olov(c, 213, 420, 1.6, "#f07a28", "#ffd27a")
    tepalik(c, 430, 10, "#3a0a08")
    yer(c, 460, "#1a0404")
    odam(c, 100, 470, 1.5, "#0a0202", { yurish: true, qol: true })
    yulduzlar(c, 18, [30, 60, 390, 160], "#ffd9a0")
    return { t: "top", r: ["#ffe2b0", "#ffb070", "#ffe2b0"], parda: "#0a0202" }
  },

  "qissai-sayfulmuluk"(c) {
    fon(c, ["#0a1a3a", "#1a3a6a", "#4a7aa8"])
    yulduzlar(c, 30, [30, 40, 390, 260])
    tolinOy(c, 120, 170, 36, "#fff6dc")
    c.add(`<g fill="#1a2a4a" opacity=".9">`)
    gumbaz(c, 320, 330, 50, 70, "#26406a"); minora(c, 280, 330, 60, 10, "#26406a"); minora(c, 360, 330, 70, 10, "#26406a")
    c.add(`</g>`)
    tolqin(c, 330, "#16325a")
    c.add(`<path d="M120 330 L134 600 L106 600 Z" fill="#fff6dc" opacity=".12"/>`)
    kema(c, 170, 400, 1.3, "#0a1428", "#e8dcc0")
    tolqin(c, 420, "#0e2448", { amp: 10, qadam: 50 })
    tolqin(c, 470, "#0a1a38", { amp: 8, qadam: 36 })
    return { t: "bottom", r: ["#fff6dc", "#bcd4ee", "#f0c46a"], parda: "#050c1c" }
  },

  "gulshan-ul-asror"(c) {
    fon(c, ["#e8efd8", "#b8d0a0"])
    peshtoq(c, 213, 600, 260, 360, "#2a5a4a", "#f4f0d8")
    c.add(`<path d="M148 600 V380 Q213 270 278 380 V600" fill="none" stroke="#d8b25a" stroke-width="3"/>`)
    nur(c, 213, 420, 120, "#fff6d0", 0.8)
    sarv(c, 180, 560, 150, "#3a6a4a"); sarv(c, 246, 560, 150, "#3a6a4a")
    gul(c, 213, 470, 1.0, "#c8344a", "#2a5a3a")
    c.add(`<g fill="none" stroke="#d8b25a" stroke-width="1.5" opacity=".8">${Array.from({ length: 6 }, (_, i) => `<circle cx="${213 + Math.cos(i) * 20}" cy="${560}" r="${8 + i * 6}"/>`).join("")}</g>`)
    return { t: "top", r: ["#1e3a2e", "#5a7a4a", "#f4f0d8"], parda: "#0e2018" }
  },

  "cholpon-sherlar"(c) {
    fon(c, ["#1a1438", "#5a3a7a", "#e88a8a", "#f6c890"])
    nur(c, 213, 240, 160, "#fff4e0", 0.6)
    yulduz(c, 213, 240, 34, "#fff8e8")
    c.add(`<g stroke="#fff8e8" stroke-width="1.2" opacity=".6">${Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return `<path d="M${213 + Math.cos(a) * 50} ${240 + Math.sin(a) * 50} L${213 + Math.cos(a) * 90} ${240 + Math.sin(a) * 90}"/>` }).join("")}</g>`)
    yulduzlar(c, 20, [30, 60, 390, 200])
    toglar(c, 430, [[60, 360], [150, 330], [240, 370], [330, 340], [390, 360]], "#3a2a5a")
    tepalik(c, 470, 8, "#1e1636")
    return { t: "bottom", r: ["#fff2e0", "#ffd0c0", "#f6c890"], parda: "#120c24" }
  },

  "cholpon-hikoyalar"(c) {
    fon(c, ["#dfe8f2", "#f6f8fb"])
    yulduzlar(c, 50, [30, 30, 390, 470], "#ffffff")
    toglar(c, 380, [[80, 280], [200, 250], [320, 290]], "#b8c8da", "#ffffff")
    tepalik(c, 430, 12, "#e8eef6")
    lola(c, 213, 400, 1.6, "#d8243a", "#2f6b3a")
    c.add(`<ellipse cx="213" cy="512" rx="100" ry="14" fill="#ffffff"/>`)
    nur(c, 213, 380, 80, "#ff8090", 0.3)
    yer(c, 512, "#c8d6e6")
    return { t: "top", r: ["#1e2a40", "#d8243a", "#1e2a40"] }
  },

  "qodiriy-jinlar-bazmi"(c) {
    fon(c, ["#0e1a12", "#24103a"])
    tolinOy(c, 320, 290, 28, "#e8f0a0")
    c.add(`<g fill="#000" opacity=".65">${[[90, 470, 1.4], [160, 470, 1.6], [240, 470, 1.5], [320, 470, 1.3]].map(([x, y, s], i) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 C-14 -10 -18 -40 -8 -60 C-12 -76 -4 -84 0 -86 C4 -84 12 -76 8 -60 C18 -40 14 -10 0 0 Z M-8 -60 L-30 -${70 + i * 6} M8 -60 L30 -${66 + i * 4} M-4 -84 L-10 -96 M4 -84 L10 -96"/>`).join("")}</g>`)
    olov(c, 213, 490, 0.7, "#7ad07a", "#e8ffb0")
    maska(c, 100, 330, 0.7, "#8ac46a", "#0e1a12"); maska(c, 230, 360, 0.6, "#c46ab0", "#24103a")
    yer(c, 490, "#060c08")
    return { t: "top", r: ["#e8f0a0", "#9ad07a", "#e8f0a0"], parda: "#030604" }
  },

  "qodiriy-tarjimai-holim"(c) {
    fon(c, ["#3a2414", "#120a04"])
    nur(c, 150, 330, 200, "#ffc870", 0.45)
    yer(c, 470, "#5a3a20")
    c.add(`<path d="M0 470 H400 V480 H0 Z" fill="#7a5030"/>`)
    sham(c, 120, 470, 1.1, "#e8d8b8", "#ffc04a")
    varraq(c, 240, 420, 120, 90, "#f2e6c8", "#a08a6a", -8)
    varraq(c, 290, 440, 110, 80, "#fbf2dc", "#a08a6a", 6)
    siyohdon(c, 330, 470, 0.9, "#1a1008", "#000")
    qalam(c, 330, 425, 0.9, "#f2e6c8", "#8a7050")
    return { t: "top", r: ["#f6e2b8", "#c89a5a", "#f6e2b8"], parda: "#0a0602" }
  },

  "fitrat-tanlangan"(c) {
    fon(c, ["#0e3a3e", "#051a1c"])
    oy(c, 310, 270, 24, "#f2e2b0", { nurRang: "#f2e2b0" })
    yulduz(c, 342, 252, 8, "#f2e2b0")
    shahar(c, 420, "#082426", { zich: 1 })
    yer(c, 420, "#082426")
    chiroq(c, 110, 290, 0.9, "#d8b25a", "#ffcf7a")
    kitobOchiq(c, 213, 430, 200, "#6a2a1a", "#f8eed4", "#b8a07a")
    qalam(c, 330, 470, 0.8, "#f2e2b0", "#6a5a3a")
    return { t: "top", r: ["#f2e2b0", "#8ac8c0", "#f2e2b0"], parda: "#031012" }
  },

  "behbudiy-maqolalar"(c) {
    fon(c, ["#f6ead0", "#e8c890"])
    quyosh(c, 213, 420, 70, "#f2a24a", { nurlar: "#f2a24a" })
    harflar(c, [["ب", 90, 280, 1.4, -10], ["A", 330, 270, 1.3, 8], ["Я", 120, 380, 1.1, 6], ["ع", 310, 380, 1.2, -6], ["Ö", 200, 250, 0.9, 0], ["ش", 250, 330, 1, 4]], "#6a3a1a", { olcham: 48, op: 0.75 })
    kitobOchiq(c, 213, 420, 190, "#6a2a14", "#fffaf0", "#c8a87a")
    yer(c, 520, "#6a2a14")
    return { t: "top", r: ["#4a1e08", "#8a4a1a", "#fffaf0"] }
  },

  "avloniy-sherlar"(c) {
    fon(c, ["#fff0c8", "#f8c870", "#e88a3a"])
    quyosh(c, 213, 420, 60, "#fff6d8", { nurlar: "#fff6d8" })
    gumbaz(c, 213, 470, 120, 130, "#8a3a1a")
    minora(c, 120, 470, 120, 18, "#8a3a1a"); minora(c, 306, 470, 120, 18, "#8a3a1a")
    peshtoq(c, 213, 470, 110, 90, "#a04a20", "#3a1408")
    odam(c, 160, 480, 0.8, "#3a1408", { bola: true }); odam(c, 266, 480, 0.8, "#3a1408", { bola: true, ayol: true })
    yer(c, 470, "#3a1408")
    return { t: "top", r: ["#5a2008", "#8a4a1a", "#fff0c8"] }
  },

  "hamza-sherlar"(c) {
    fon(c, ["#8a1a1a", "#3a0808"])
    nur(c, 213, 320, 200, "#ff8a6a", 0.35)
    tanbur(c, 240, 430, 1.05, "#e8b870", "#3a0808")
    gul(c, 120, 430, 1.1, "#f2c84a", "#e8b870"); gul(c, 320, 460, 0.9, "#f6d870", "#e8b870")
    c.add(`<g fill="#f2c84a" opacity=".8">${[[90, 330], [330, 300], [310, 390]].map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0 0 V-30 L14 -34 V-6 M0 0 a6 5 0 1 1 -1 -1 M14 -6 a6 5 0 1 1 -1 -1" stroke="#f2c84a" stroke-width="2.5" fill="#f2c84a"/>`).join("")}</g>`)
    return { t: "top", r: ["#fbe0b0", "#f2c84a", "#fbe0b0"], parda: "#1a0404" }
  },

  "hoji-muin-tanlangan"(c) {
    fon(c, ["#dceaf2", "#8ab8d8", "#2a5a8a"])
    quyosh(c, 213, 280, 34, "#fff8e0")
    c.add(`<g fill="#1a3a6a">`)
    peshtoq(c, 213, 480, 130, 200, "#1a3a6a", "#0a1a30")
    peshtoq(c, 90, 480, 100, 160, "#1a3a6a", "#0a1a30")
    peshtoq(c, 336, 480, 100, 160, "#1a3a6a", "#0a1a30")
    c.add(`</g>`)
    minora(c, 150, 480, 150, 12, "#122a50"); minora(c, 276, 480, 150, 12, "#122a50")
    gumbaz(c, 213, 280, 70, 60, "#3a8ab8")
    yer(c, 480, "#0a1a30")
    return { t: "top", r: ["#0a1a30", "#2a5a8a", "#dceaf2"] }
  },

  "munavvarqori-maqolalar"(c) {
    fon(c, ["#e8f4ea", "#a8d0b8"])
    quyosh(c, 320, 180, 28, "#fff8d8")
    ;[[60, 1], [100, 0.8], [140, 1.1]].forEach(([x, s]) => terak(c, x, 470, 150 * s, "#3a6a4a"))
    c.add(`<rect x="190" y="340" width="190" height="130" fill="#e8dcc0"/><path d="M180 340 L285 290 L390 340 Z" fill="#8a4a2a"/>${[210, 250, 300, 340].map((x) => `<rect x="${x}" y="370" width="22" height="34" fill="#4a6a7a"/>`).join("")}<rect x="270" y="420" width="30" height="50" fill="#5a3a20"/>`)
    yer(c, 470, "#4a7a4a")
    ;[[110, 1], [140, 0.9], [170, 0.85]].forEach(([x, s], i) => odam(c, x, 520, s * 0.9, "#1e3a2a", { bola: true, yurish: true, ayol: i === 1 }))
    return { t: "top", r: ["#1e3a2a", "#3a6a4a", "#e8f4ea"] }
  },

  "elbek-sherlar"(c) {
    fon(c, ["#e6f2d8", "#b8dca0"])
    nur(c, 213, 360, 180, "#ffffff", 0.6)
    qafas(c, 160, 480, 1.6, "#6a4a20")
    c.add(`<path d="M190 420 L230 396 L230 470 L190 470 Z" fill="none" stroke="#6a4a20" stroke-width="2"/>`)
    bulbul(c, 280, 290, 1.3, "#d84a2a"); bulbul(c, 330, 240, 0.8, "#d84a2a")
    gullaganShox(c, 400, 260, 1.1, "#5a3a1a", "#ffffff", { chapga: true })
    yer(c, 480, "#6a9a4a")
    return { t: "top", r: ["#2a4a1a", "#6a4a20", "#f0f8e8"] }
  },

  "usmon-nosir-sherlar"(c) {
    fon(c, ["#1a0608", "#3a0a10"])
    nur(c, 213, 330, 220, "#ff4a4a", 0.35)
    olov(c, 213, 300, 0.9, "#ff8a3a", "#ffd27a")
    yurak(c, 213, 340, 3.2, "#d8243a")
    c.add(`<path d="M150 340 Q180 330 213 380 Q246 330 276 340" fill="none" stroke="#ff8a8a" stroke-width="2" opacity=".6"/>`)
    yulduzlar(c, 30, [30, 60, 390, 520], "#ffb0a0")
    return { t: "bottom", r: ["#ffe0d0", "#ff8a8a", "#ffb0a0"], parda: "#0a0204" }
  },

  "hamid-olimjon-sherlar"(c) {
    fon(c, ["#fce8ea", "#f6c8d0", "#e8a8c0"])
    quyosh(c, 280, 320, 46, "#fff6f0")
    gullaganShox(c, 26, 400, 1.6, "#5a3a3a", "#ffffff")
    gullaganShox(c, 400, 300, 1.1, "#5a3a3a", "#ffd8e0", { chapga: true })
    c.add(`<g fill="#ffffff" opacity=".9">${Array.from({ length: 16 }, () => `<ellipse cx="${(40 + c.rnd() * 350).toFixed(0)}" cy="${(120 + c.rnd() * 380).toFixed(0)}" rx="4" ry="2.4" transform="rotate(${(c.rnd() * 180).toFixed(0)} 200 300)"/>`).join("")}</g>`)
    tepalik(c, 500, 10, "#a8c890")
    yer(c, 530, "#7aa86a")
    return { t: "top", r: ["#6a2a3a", "#a85a6a", "#fffaf0"] }
  },

  "ogahiy-gazallar"(c) {
    fon(c, ["#f6e2b0", "#e8b870", "#b86a3a"])
    quyosh(c, 300, 200, 30, "#fff4d8")
    c.add(`<path d="M26 480 V360 h20 v-14 h20 v14 h50 v-14 h20 v14 h50 V480 Z M260 480 V370 h20 v-12 h20 v12 h40 v-12 h20 v12 h40 V480 Z" fill="#8a4a20"/>`)
    kaltaMinor(c, 213, 480, 1.1, "#3a9aa8", "#1a6a7a", "#e8d8a0")
    gumbaz(c, 330, 370, 50, 60, "#3a9aa8")
    yer(c, 480, "#6a3418")
    return { t: "top", r: ["#4a1e08", "#1a6a7a", "#f6e2b0"] }
  },

  "furqat-sherlar"(c) {
    fon(c, ["#c8dcea", "#e8eef0", "#b8c8a0"])
    toglar(c, 360, [[60, 220], [160, 180], [260, 230], [360, 190]], "#6a8aa8", "#ffffff")
    toglar(c, 420, [[50, 340], [150, 320], [250, 350], [350, 320]], "#4a6a5a")
    daryo(c, 450, "#8ab8d0", "#ffffff")
    kiyik(c, 210, 430, 1.6, "#3a2a1a")
    yer(c, 490, "#2a4a3a")
    sarv(c, 60, 490, 110, "#1a3a2a"); sarv(c, 360, 490, 130, "#1a3a2a")
    return { t: "top", r: ["#1a2a3a", "#4a6a7a", "#e8eef0"] }
  },

  "muqimiy-sherlar"(c) {
    fon(c, ["#f6eac0", "#e0c880"])
    quyosh(c, 340, 300, 26, "#fff8e0")
    tepalik(c, 380, 10, "#a8b868")
    c.add(`<g stroke="#7a8a3a" stroke-width="2" opacity=".6">${Array.from({ length: 10 }, (_, i) => `<path d="M${26 + i * 40} 600 L${213 + (i - 4.5) * 6} 400"/>`).join("")}</g>`)
    tepalik(c, 430, 6, "#8aa050", { op: 0.6, faza: 1 })
    arava(c, 260, 470, 1.2, "#3a2a10")
    odam(c, 120, 480, 1.0, "#3a2a10", { qol: true }); odam(c, 170, 486, 0.9, "#3a2a10", {})
    c.add(`<path d="M128 440 L170 446" stroke="#3a2a10" stroke-width="1.5" stroke-dasharray="4 3"/>`)
    yer(c, 500, "#5a6a2a")
    return { t: "top", r: ["#3a2a10", "#7a6a2a", "#f6eac0"] }
  },

  "ozbek-shoiralari"(c) {
    fon(c, ["#3a1430", "#7a2a50", "#d86a7a"])
    oy(c, 213, 150, 26, "#ffe8e0", { nurRang: "#ffe8e0" })
    lola(c, 130, 360, 1.5, "#ffd0d8", "#1e3a2a"); lola(c, 213, 320, 1.9, "#ff7a8a", "#1e3a2a"); lola(c, 296, 360, 1.5, "#ffb0c0", "#1e3a2a")
    tepalik(c, 480, 8, "#2a0e22")
    return { t: "bottom", r: ["#ffe8e0", "#ffc0c8", "#ffd0d8"], parda: "#1a0614" }
  },

  "lutfiy-gazallar"(c) {
    fon(c, ["#2a0a1a", "#5a1030"])
    tolinOy(c, 213, 210, 70, "#ffe0c0", "#c06a5a40")
    gul(c, 213, 330, 2.0, "#e0284a", "#2a4a2a")
    bulbul(c, 300, 300, 1.0, "#120408", { chapga: true })
    yulduzlar(c, 30, [30, 40, 390, 300], "#ffd0c0")
    return { t: "bottom", r: ["#ffe0c0", "#ff9aa0", "#ffd0b0"], parda: "#120408" }
  },

  "boyqaro-gazallar"(c) {
    fon(c, ["#fde0b0", "#f0a070", "#a04a5a"])
    quyosh(c, 213, 340, 60, "#fff0d0")
    ;[[70, 220], [130, 260], [296, 260], [356, 220]].forEach(([x, h]) => minora(c, x, 480, h, 18, "#2a6a8a"))
    gumbaz(c, 213, 480, 110, 150, "#1a4a6a")
    yer(c, 480, "#2a1a20")
    return { t: "top", r: ["#3a1420", "#7a3a3a", "#fde0b0"] }
  },

  "sayfi-saroyi"(c) {
    fon(c, ["#1a0a1e", "#5a1a2a", "#a84a3a"])
    yulduz(c, 300, 140, 22, "#fff0c0"); nur(c, 300, 140, 80, "#fff0c0", 0.4)
    yulduzlar(c, 30, [30, 40, 390, 300], "#ffe0c0")
    toglar(c, 460, [[120, 340], [260, 380]], "#2a0e14")
    c.add(`<g fill="#14060a"><rect x="80" y="300" width="100" height="60"/>${[80, 100, 120, 140, 160].map((x) => `<rect x="${x}" y="290" width="12" height="12"/>`).join("")}<rect x="60" y="270" width="26" height="90"/><rect x="170" y="270" width="26" height="90"/><path d="M60 270 h26 l-13 -22 Z M170 270 h26 l-13 -22 Z"/></g>`)
    lola(c, 300, 450, 1.3, "#e83a4a", "#1a3a2a")
    yer(c, 500, "#0e0408")
    return { t: "bottom", r: ["#ffe8c8", "#f0a080", "#fff0c0"], parda: "#0a0206" }
  },

  "tohir-va-zuhra"(c) {
    fon(c, ["#0e1a3a", "#2a4a7a"])
    yulduzlar(c, 40, [30, 40, 390, 260])
    tolinOy(c, 280, 150, 34, "#fff6dc")
    tepalik(c, 290, 8, "#0a1428")
    daryo(c, 300, "#3a6aa0", "#fff6dc")
    tolqin(c, 340, "#24508a", { amp: 6 })
    sandiq(c, 200, 380, 1.3, "#8a4a1e", "#c9883a")
    tolqin(c, 390, "#1a3a6a", { amp: 6, qadam: 50 })
    c.add(`<path d="M280 300 L300 600 L260 600 Z" fill="#fff6dc" opacity=".1"/>`)
    return { t: "bottom", r: ["#fff6dc", "#c0d4f0", "#f0c46a"], parda: "#050c1c" }
  },

  "maqsad-ul-atvor"(c) {
    fon(c, ["#e0eee8", "#a8cfc0", "#4a8a7a"])
    peshtoq(c, 213, 330, 90, 110, "#2a5a50", "#fff8e0")
    nur(c, 213, 280, 80, "#fff8e0", 0.6)
    c.add(`<g fill="#3a6a60">${Array.from({ length: 8 }, (_, i) => `<rect x="${213 - 46 - i * 14}" y="${330 + i * 18}" width="${92 + i * 28}" height="18" opacity="${0.6 + i * 0.05}"/>`).join("")}</g>`)
    odam(c, 213, 470, 1.0, "#0e2a24", { yurish: true })
    c.add(`<path d="M226 470 L232 404" stroke="#0e2a24" stroke-width="2.5"/>`)
    return { t: "top", r: ["#0e2a24", "#2a5a50", "#e0eee8"], parda: "#0a201c" }
  },

  "vomiq-va-uzro"(c) {
    fon(c, ["#120e30", "#3a2a6a", "#8a5a8a"])
    tolinOy(c, 213, 260, 50, "#fdf0d8")
    yulduzlar(c, 30, [30, 40, 390, 360])
    tepalik(c, 430, 14, "#1a1236")
    odam(c, 90, 450, 1.2, "#0a0618", { qol: true })
    odam(c, 330, 450, 1.2, "#0a0618", { ayol: true })
    lola(c, 150, 480, 0.9, "#e86a8a", "#1a1236"); lola(c, 276, 480, 0.9, "#e86a8a", "#1a1236")
    return { t: "bottom", r: ["#fdf0d8", "#c8b0e0", "#f0c46a"], parda: "#0a0618" }
  },

  "nishotiy-qushlar-munozarasi"(c) {
    fon(c, ["#f6eed0", "#d8e0a0"])
    nur(c, 213, 300, 200, "#fffbe8", 0.7)
    c.add(`<g transform="translate(0 40)">`)
    c.add(`<g fill="none" stroke="#4a3a1a" stroke-linecap="round"><path d="M213 600 C210 480 220 420 213 330" stroke-width="16"/><path d="M213 420 C170 400 120 380 70 380" stroke-width="7"/><path d="M215 380 C260 360 300 330 350 330" stroke-width="7"/><path d="M213 340 C180 300 140 280 110 270" stroke-width="5"/><path d="M213 350 C250 300 280 270 320 250" stroke-width="5"/></g>`)
    ;[[80, 374, "#c84a2a"], [140, 386, "#2a6a8a"], [300, 342, "#3a8a4a", true], [350, 324, "#d8a020", true], [120, 266, "#8a2a6a"], [300, 254, "#2a4a8a", true], [213, 326, "#c83a3a"]].forEach(([x, y, r, ch]) => bulbul(c, x, y, 1, r, { chapga: !!ch }))
    c.add(`</g>`)
    yer(c, 520, "#7a8a3a")
    return { t: "top", r: ["#3a2a10", "#6a6a2a", "#f6eed0"] }
  },

  "feruz-sherlar"(c) {
    fon(c, ["#2a1a4a", "#6a3a7a", "#d88a6a"])
    oy(c, 320, 250, 22, "#fff0d0", { nurRang: "#fff0d0" })
    c.add(`<path d="M26 480 V380 ${Array(12).fill(`h14 v-10 h14 v10`).join(" ")} V480 Z" fill="#3a1a3a"/>`)
    minora(c, 120, 400, 150, 16, "#2a1030"); kaltaMinor(c, 290, 400, 0.6, "#3a9aa8", "#1a5a6a", "#e8d8a0")
    gumbaz(c, 200, 400, 60, 80, "#2a1030")
    peshtoq(c, 213, 480, 80, 100, "#4a2a4a", "#ffcf7a")
    yer(c, 480, "#1a0a1a")
    return { t: "top", r: ["#fff0d0", "#e8b8d0", "#fff0d0"], parda: "#0e0610" }
  },

  "avaz-otar-sherlar"(c) {
    fon(c, ["#1a0e08", "#4a2010"])
    nur(c, 213, 300, 220, "#ffb04a", 0.4)
    c.add(`<path d="M206 520 L200 340 L226 340 L220 520 Z" fill="#6a3a1a"/><path d="M190 340 h46 l-6 -14 h-34 Z" fill="#8a5a2a"/>`)
    olov(c, 213, 326, 0.9, "#ff8a2a", "#ffe08a")
    kitobOchiq(c, 213, 430, 180, "#3a1a0a", "#f8e8c8", "#b8986a")
    return { t: "top", r: ["#ffe8c0", "#ffb04a", "#ffe8c0"], parda: "#0a0402" }
  },

  "komil-xorazmiy-sherlar"(c) {
    fon(c, ["#f2e6cc", "#d8c098"])
    varraq(c, 160, 330, 170, 230, "#fbf4e2", "#c8b48a", -6)
    c.add(`<text x="160" y="320" text-anchor="middle" font-family="Georgia, serif" font-size="70" fill="#2a4a5a" transform="rotate(-6 160 330)">ك</text>`)
    tanbur(c, 300, 380, 1.2, "#7a3a1a", "#f2e6cc")
    qalam(c, 140, 470, 0.9, "#2a4a5a", "#f2e6cc")
    siyohdon(c, 90, 520, 0.9, "#2a4a5a", "#000")
    yer(c, 520, "#8a6a40")
    return { t: "top", r: ["#2a1a0a", "#7a3a1a", "#fbf4e2"] }
  },

  "huvaydo-sherlar"(c) {
    fon(c, ["#061a18", "#0e3a34"])
    yulduzlar(c, 60, [30, 40, 390, 400], "#e8f8e8")
    oy(c, 300, 170, 26, "#f0f8e0", { nurRang: "#f0f8e0" })
    tepalik(c, 440, 12, "#041210")
    chiroq(c, 120, 330, 1, "#2a4a40", "#ffd27a")
    odam(c, 213, 460, 1.4, "#020806", { qol: true })
    c.add(`<path d="M190 460 Q213 380 236 460 Z" fill="#020806"/>`)
    return { t: "bottom", r: ["#f0f8e0", "#a0d8c0", "#f0c46a"], parda: "#020806" }
  },

  "bolalar-uchun-sherlar"(c) {
    fon(c, ["#a8dcf8", "#e8f6fc"])
    quyosh(c, 330, 270, 30, "#ffd23a", { nurlar: "#ffd23a" })
    bulut(c, 110, 330, 1.2, "#ffffff", 1); bulut(c, 240, 300, 0.9, "#ffffff", 0.9)
    varrak(c, 120, 290, 0.7, "#e8403a", "#3a3a3a")
    tepalik(c, 440, 16, "#7acc5a"); tepalik(c, 480, 10, "#5ab040", { faza: 2 })
    blok(c, 230, 430, 50, 50, "#e8403a", "A", "#fff"); blok(c, 290, 446, 50, 50, "#3a8ae8", "B", "#fff"); blok(c, 260, 380, 50, 50, "#f2b81a", "D", "#fff")
    odam(c, 120, 520, 1, "#2a3a5a", { bola: true, qol: true }); odam(c, 170, 520, 0.95, "#c83a6a", { bola: true, ayol: true })
    yer(c, 520, "#3a8a2a")
    return { t: "top", r: ["#1a3a6a", "#e8403a", "#ffffff"] }
  },

  "avloniy-tarixi-anbiyo"(c) {
    fon(c, ["#f8e8c0", "#e8c080", "#c08040"])
    yulduz(c, 300, 140, 12, "#fff8e0"); oy(c, 330, 150, 14, "#fff8e0")
    toglar(c, 400, [[80, 300], [200, 260], [320, 310]], "#a86a3a")
    tepalik(c, 430, 10, "#c8904a")
    ;[[80, 120], [110, 100], [350, 130]].forEach(([x, h]) => palma(c, x, 470, h, "#3a4a1a"))
    ;[150, 220, 290].forEach((x, i) => tuya(c, x, 480 - i * 4, 0.8 - i * 0.08, "#4a2a10"))
    yer(c, 480, "#7a4a20")
    return { t: "top", r: ["#4a2a10", "#8a5a2a", "#f8e8c0"] }
  },

  "farhod-va-shirin"(c) {
    fon(c, ["#f8d8c8", "#e8a8a0", "#8a5a6a"])
    quyosh(c, 310, 270, 28, "#fff0e0")
    c.add(`<path d="M26 600 V260 L80 220 L130 280 L170 250 L200 330 L170 400 L130 450 L26 470 Z" fill="#6a4a50"/><path d="M26 600 V470 L130 450 L170 400 L200 330 L220 600 Z" fill="#4a3038"/>`)
    c.add(`<path d="M200 330 Q260 420 300 480 Q330 520 400 520 V540 Q330 540 296 500 Q256 440 196 340 Z" fill="#8ac0d8"/>`)
    odam(c, 168, 400, 1.1, "#1e1418", { qol: true })
    c.add(`<path d="M182 330 l14 -6 l2 4 l-14 6 Z" fill="#1e1418"/>`)
    gumbaz(c, 330, 420, 50, 60, "#c88a8a"); minora(c, 370, 420, 70, 10, "#c88a8a")
    yer(c, 540, "#3a2a30")
    return { t: "top", r: ["#3a1a28", "#7a4a5a", "#f8d8c8"] }
  },

  boburnoma(c) {
    fon(c, ["#e8eed8", "#c8d8a8", "#8aa870"])
    toglar(c, 360, [[50, 220], [140, 170], [230, 230], [320, 180], [390, 220]], "#7a8aa0", "#ffffff")
    toglar(c, 420, [[60, 320], [160, 300], [260, 340], [360, 300]], "#5a7a4a")
    ;[60, 90, 330, 360].forEach((x) => sarv(c, x, 480, 100, "#2a4a2a"))
    c.add(`<rect x="130" y="456" width="166" height="24" fill="#8ab8d0"/><g fill="#2a4a2a">${[140, 180, 220, 260].map((x) => `<rect x="${x}" y="450" width="26" height="6"/>`).join("")}</g>`)
    yer(c, 480, "#3a5a2a")
    otliq(c, 260, 360, 1.1, "#1e2a14")
    return { t: "top", r: ["#1e2a14", "#4a5a3a", "#e8eed8"] }
  },

  sarob(c) {
    fon(c, ["#fcefcc", "#f5c37c", "#ec9b5c"])
    quyosh(c, 213, 250, 46, "#fff7de", { halqa: "#fff4d6" })
    c.defs.push(`<filter id="tebranS" x="-10%" y="-30%" width="120%" height="160%"><feTurbulence type="turbulence" baseFrequency=".02 .22" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="8"/></filter>`)
    c.add(`<g filter="url(#tebranS)" opacity=".55">`); shahar(c, 382, "#b8673a", { balandlik: 0.6, chegara: [90, 320] }); c.add(`</g>`)
    c.add(`<g filter="url(#tebranS)" opacity=".2" transform="translate(0 764) scale(1 -1)">`); shahar(c, 382, "#b8673a", { balandlik: 0.6, chegara: [90, 320] }); c.add(`</g>`)
    c.add(`<path d="M26 392 Q110 372 190 388 Q290 406 400 382 V600 H26 Z" fill="#e2a35e"/><path d="M26 440 Q130 410 240 434 Q330 452 400 428 V600 H26 Z" fill="#c97a3e"/><path d="M26 500 Q150 468 270 492 Q340 506 400 488 V600 H26 Z" fill="#8f4a1e"/>`)
    odam(c, 150, 470, 1.15, "#2e1204", { yurish: true })
    return { t: "top", r: ["#5a2a0c", "#9a4f1c", "#fbe6c0"] }
  },

  "shum-bola"(c) {
    fon(c, ["#fff0a8", "#f8c850"])
    quyosh(c, 320, 170, 34, "#fff8d8", { nurlar: "#fff8d8" })
    c.add(`<path d="M26 470 V380 H250 V470 Z" fill="#c8884a"/><path d="M26 380 H250" stroke="#8a5020" stroke-width="6"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${40 + i * 28} 400 h16 M${50 + i * 28} 430 h16" stroke="#a06a30" stroke-width="3"/>`).join("")}`)
    daraxt(c, 330, 470, 40, "#5a8a3a", "#6a4a20")
    odam(c, 200, 380, 1.3, "#2a1a0a", { yurish: true, bola: true, qol: true })
    qalpoq(c, 270, 300, 0.4, "#2a1a0a", "#ffffff")
    c.add(`<g fill="none" stroke="#2a1a0a" stroke-width="2" stroke-linecap="round"><path d="M160 340 h-20 M164 352 h-26 M160 364 h-18"/></g>`)
    yer(c, 470, "#a06a30")
    return { t: "top", r: ["#3a1a04", "#a85a10", "#fff6d0"] }
  },

  ufq(c) {
    fon(c, ["#f8e0a8", "#f0b060", "#c86a3a"])
    quyosh(c, 213, 380, 60, "#fff2c8")
    c.add(`<rect x="0" y="380" width="400" height="220" fill="#5a6a2a"/>`)
    c.add(`<g stroke="#8a9a3a" stroke-width="2.5" opacity=".7">${Array.from({ length: 12 }, (_, i) => `<path d="M${26 + i * 34} 600 L213 380"/>`).join("")}</g>`)
    ;[50, 80, 110, 320, 350].forEach((x, i) => terak(c, x, 384, 90 - i * 6, "#2a3010"))
    yol(c, "M190 600 L210 380 L216 380 L260 600 Z", "#e8c080", 0.6)
    return { t: "top", r: ["#4a1e08", "#8a4a1a", "#f8e0a8"], parda: "#2a3010" }
  },

  "yulduzli-tunlar"(c) {
    fon(c, ["#060a24", "#1a2458", "#3a3a7a"])
    yulduzlar(c, 80, [30, 30, 390, 400])
    oy(c, 120, 140, 22, "#fff4d8", { nurRang: "#fff4d8" })
    shahar(c, 420, "#0a0e2a", { balandlik: 0.8 })
    tepalik(c, 440, 14, "#05081a")
    otliq(c, 290, 420, 1.3, "#02030c")
    c.add(`<path d="M300 365 L306 330" stroke="#02030c" stroke-width="2"/><path d="M306 330 l16 6 l-16 6 Z" fill="#c83a3a"/>`)
    return { t: "bottom", r: ["#fff4d8", "#b8c4ee", "#f0c46a"], parda: "#02030c" }
  },

  "sariq-devni-minib"(c) {
    fon(c, ["#7ac8f0", "#c8ecfc"])
    bulut(c, 90, 470, 1.6, "#ffffff", 1); bulut(c, 320, 500, 1.3, "#ffffff", 1); bulut(c, 330, 300, 0.8, "#ffffff", 0.9)
    c.add(`<g transform="translate(213 410)"><ellipse cx="0" cy="40" rx="90" ry="60" fill="#f6c21a"/><circle cx="0" cy="-40" r="50" fill="#f6c21a"/><circle cx="-18" cy="-46" r="8" fill="#fff"/><circle cx="18" cy="-46" r="8" fill="#fff"/><circle cx="-16" cy="-44" r="4" fill="#2a1a0a"/><circle cx="20" cy="-44" r="4" fill="#2a1a0a"/><path d="M-20 -18 Q0 -4 20 -18" stroke="#2a1a0a" stroke-width="4" fill="none"/><path d="M-50 -70 L-40 -100 L-28 -80 Z M50 -70 L40 -100 L28 -80 Z" fill="#e8a010"/><path d="M-86 20 Q-130 -10 -120 -60" stroke="#f6c21a" stroke-width="22" stroke-linecap="round" fill="none"/><path d="M86 20 Q130 0 140 30" stroke="#f6c21a" stroke-width="22" stroke-linecap="round" fill="none"/></g>`)
    odam(c, 213, 324, 0.8, "#2a3a6a", { bola: true, qol: true })
    qalpoq(c, 213, 280, 0.32, "#1a1a1a", "#ffffff")
    yulduzlar(c, 12, [40, 220, 390, 420], "#ffffff")
    return { t: "top", r: ["#1a3a6a", "#1a3a6a", "#1a3a6a"] }
  },

  "dunyoning-ishlari"(c) {
    fon(c, ["#2a1a2a", "#5a3a4a"])
    yulduzlar(c, 20, [30, 40, 390, 200])
    c.add(`<rect x="60" y="240" width="300" height="300" fill="#3a2430"/>`)
    c.add(`<rect x="110" y="290" width="200" height="170" fill="#ffcf7a"/><path d="M210 290 V460 M110 375 H310" stroke="#3a2430" stroke-width="8"/>`)
    nur(c, 210, 375, 170, "#ffcf7a", 0.4)
    odam(c, 160, 460, 1.4, "#3a2430", { ayol: true })
    c.add(`<path d="M250 440 q10 -14 20 0 v20 h-20 Z" fill="#3a2430"/><path d="M262 432 q4 -10 8 -16" stroke="#3a2430" stroke-width="2" fill="none" opacity=".6"/>`)
    yer(c, 540, "#1a1018")
    return { t: "top", r: ["#ffe8c8", "#e8b0a0", "#ffe8c8"], parda: "#0e080c" }
  },

  "ikki-eshik-orasi"(c) {
    fon(c, ["#d8d0c0", "#8a8478"])
    nur(c, 213, 360, 160, "#ffffff", 0.4)
    yer(c, 480, "#4a4438")
    eshik(c, 110, 480, 70, 170, "#3a3428", "#f6e8c8", { ochiq: true })
    eshik(c, 316, 480, 70, 170, "#3a3428", "#1a1812")
    odam(c, 213, 490, 1.4, "#1a1812", { yurish: true })
    c.add(`<path d="M213 490 L120 560 L170 560 Z" fill="#000" opacity=".2"/>`)
    return { t: "top", r: ["#2a2418", "#6a5a40", "#f0e8d8"] }
  },

  "bahor-qaytmaydi"(c) {
    fon(c, ["#f8d8d8", "#e8a8b8", "#8a6a8a"])
    gullaganShox(c, 26, 300, 1.5, "#4a2a3a", "#ffe8f0")
    c.add(`<g fill="#ffe8f0">${Array.from({ length: 30 }, () => `<ellipse cx="${(40 + c.rnd() * 350).toFixed(0)}" cy="${(180 + c.rnd() * 330).toFixed(0)}" rx="4" ry="2.4" transform="rotate(${(c.rnd() * 180).toFixed(0)} 200 300)"/>`).join("")}</g>`)
    yol(c, "M150 600 L208 420 L218 420 L300 600 Z", "#5a3a4a", 0.5)
    odam(c, 213, 440, 0.6, "#2a1a24", { yurish: true })
    tepalik(c, 440, 6, "#6a4a5a", { op: 0.7 })
    return { t: "top", r: ["#4a1a2a", "#5a2a3a", "#ffe8f0"], parda: "#2a1a24" }
  },

  "nur-borki-soya-bor"(c) {
    fon(c, ["#14141a", "#2a2a34"])
    c.add(`<path d="M260 0 L400 0 L400 160 L120 600 L20 600 Z" fill="#ffe8b0" opacity=".25"/><path d="M300 0 L400 0 L400 80 L180 600 L110 600 Z" fill="#ffe8b0" opacity=".3"/>`)
    nur(c, 360, 40, 140, "#fff0c0", 0.6)
    yer(c, 470, "#0a0a0e")
    odam(c, 200, 470, 1.8, "#f2e6c8", {})
    c.add(`<path d="M190 470 L60 520 L20 520 L180 470 Z" fill="#000" opacity=".7"/>`)
    qalam(c, 300, 500, 0.6, "#f2e6c8", "#6a5a3a")
    return { t: "top", r: ["#fff0c0", "#c8b88a", "#fff0c0"], parda: "#050508" }
  },

  "tushda-kechgan-umrlar"(c) {
    fon(c, ["#c8c0b0", "#9a8a78", "#4a4038"])
    tolinOy(c, 330, 330, 28, "#f6f0e0")
    bulut(c, 250, 320, 1.2, "#e8e0d0", 0.5); bulut(c, 90, 340, 1.0, "#e8e0d0", 0.4)
    toglar(c, 420, [[60, 300], [170, 260], [280, 320], [380, 280]], "#6a5a4a")
    tepalik(c, 460, 8, "#3a3028")
    odam(c, 260, 470, 1.4, "#1a1410", { yurish: true })
    c.add(`<path d="M248 420 L272 380" stroke="#1a1410" stroke-width="3"/>`)
    yer(c, 480, "#2a221c")
    return { t: "top", r: ["#2a221c", "#5a4a3a", "#f6f0e0"] }
  },

  "daftar-hoshiyasidagi-bitiklar"(c) {
    fon(c, ["#fbf6e8", "#f2e8cc"])
    c.add(`<g stroke="#a8c8e0" stroke-width="1.2">${Array.from({ length: 24 }, (_, i) => `<path d="M26 ${200 + i * 16} H400"/>`).join("")}</g><path d="M90 0 V600" stroke="#e86a6a" stroke-width="2"/>`)
    c.add(`<g fill="none" stroke="#2a4a7a" stroke-width="2" stroke-linecap="round" opacity=".85"><path d="M52 260 q10 -14 20 0 t20 0"/><circle cx="60" cy="330" r="10"/><path d="M50 400 l10 -16 l10 16 Z"/><path d="M52 460 q8 8 16 0 q8 -8 16 0"/></g>`)
    c.add(`<g fill="#2a4a7a" opacity=".55">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="110" y="${238 + i * 32}" width="${170 + ((i * 37) % 80)}" height="4" rx="2"/>`).join("")}</g>`)
    qalam(c, 320, 470, 1.1, "#2a4a7a", "#a8c8e0")
    yer(c, 520, "#2a3a5a")
    return { t: "top", r: ["#1a2a4a", "#e86a6a", "#fbf6e8"] }
  },

  shaytanat(c) {
    fon(c, ["#1a0404", "#3a0808", "#0a0202"])
    nur(c, 213, 300, 220, "#ff2a2a", 0.25)
    c.add(`<g fill="#0a0202">${[[30, 220], [70, 160], [110, 260], [150, 120], [200, 200], [250, 140], [300, 240], [340, 170], [380, 230]].map(([x, h]) => `<rect x="${x - 4}" y="${480 - h - 120}" width="44" height="${h + 120}"/>`).join("")}</g>`)
    c.add(`<g fill="#ff4a3a" opacity=".6">${Array.from({ length: 22 }, () => `<rect x="${(30 + c.rnd() * 350).toFixed(0)}" y="${(260 + c.rnd() * 200).toFixed(0)}" width="5" height="7"/>`).join("")}</g>`)
    c.add(`<g stroke="#ffffff" stroke-width="1" opacity=".25">${Array.from({ length: 40 }, () => { const x = 26 + c.rnd() * 374; const y = c.rnd() * 560; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l-6 22"/>` }).join("")}</g>`)
    yer(c, 480, "#050101")
    odam(c, 213, 500, 1.6, "#000", {})
    c.add(`<path d="M196 404 h34 l-4 -8 h-26 Z M202 396 h22 v-10 h-22 Z" fill="#000"/>`)
    return { t: "top", r: ["#ff4a3a", "#ff8a7a", "#ffd0c0"], parda: "#000" }
  },

  "alvido-bolalik"(c) {
    fon(c, ["#5a7ab8", "#e8a0a0", "#f8d090"])
    quyosh(c, 213, 430, 50, "#fff0c8")
    varrak(c, 300, 200, 0.9, "#e8403a", "#2a2a3a")
    c.add(`<path d="M300 246 Q240 360 160 440" stroke="#2a2a3a" stroke-width="1" fill="none" opacity=".6"/>`)
    tepalik(c, 470, 10, "#4a3a5a")
    odam(c, 150, 480, 1, "#1a1424", { bola: true, qol: true })
    yer(c, 490, "#2a1e34")
    return { t: "top", r: ["#fff4e0", "#ffd0b0", "#fff4e0"], parda: "#1a1424" }
  },

  jimjitlik(c) {
    fon(c, ["#1a2230", "#3a4658"])
    oy(c, 320, 210, 16, "#e8eef6")
    c.add(`<path d="M26 600 V250 H130 V600 Z M290 600 V230 H400 V600 Z" fill="#141a24"/>`)
    c.add(`<g fill="#2a3444">${[60, 100, 310, 350].flatMap((x) => [300, 360, 420].map((y) => `<rect x="${x - 12}" y="${y}" width="24" height="34"/>`)).join("")}</g>`)
    c.add(`<path d="M130 600 L190 360 L236 360 L290 600 Z" fill="#2a3444"/>`)
    chiroq(c, 250, 320, 0.9, "#0a0e14", "#ffe0a0")
    c.add(`<path d="M250 388 V600" stroke="#0a0e14" stroke-width="4"/>`)
    nur(c, 230, 520, 90, "#ffe0a0", 0.3)
    return { t: "top", r: ["#e8eef6", "#8a9ab0", "#e8eef6"], parda: "#0a0e14" }
  },

  "avlodlar-dovoni"(c) {
    fon(c, ["#f2d8b0", "#d8a070", "#8a5a5a"])
    quyosh(c, 100, 240, 28, "#fff0d0")
    toglar(c, 420, [[60, 260], [180, 220], [300, 270], [390, 240]], "#6a4a5a", "#f6eee8")
    c.add(`<path d="M150 420 Q213 330 280 420 Z" fill="#8a6070"/>`)
    ;[[190, 380, 0.7], [220, 372, 0.6], [250, 380, 0.55]].forEach(([x, y, s]) => otliq(c, x, y, s, "#1e1418"))
    gumbaz(c, 330, 500, 90, 110, "#f2e6d8"); minora(c, 270, 500, 80, 10, "#f2e6d8"); minora(c, 390, 500, 80, 10, "#f2e6d8")
    yer(c, 500, "#3a2a2e")
    return { t: "top", r: ["#3a1e24", "#7a4a50", "#f2d8b0"] }
  },

  "ona-lochin-vidosi"(c) {
    fon(c, ["#e8d0a8", "#c8885a", "#6a3a3a"])
    quyosh(c, 213, 330, 70, "#fff0d0")
    lochin(c, 213, 230, 1.5, "#1e0e0a")
    lochin(c, 320, 150, 0.5, "#1e0e0a")
    shahar(c, 470, "#3a1a18", { zich: 1.3 })
    yer(c, 470, "#2a1210")
    return { t: "bottom", r: ["#fff0d0", "#e8b888", "#f6d8a8"], parda: "#1a0a08" }
  },

  "ruhlar-isyoni"(c) {
    fon(c, ["#0a0404", "#3a0a06"])
    olov(c, 213, 480, 2.2, "#e84a1a", "#ffb040")
    odam(c, 213, 470, 1.6, "#0a0404", { qol: true })
    zanjir(c, 120, 360, 30, 420, "#c8a070"); zanjir(c, 300, 360, 390, 420, "#c8a070")
    yer(c, 480, "#050202")
    return { t: "top", r: ["#ffe0b0", "#ff8a4a", "#ffe0b0"], parda: "#000" }
  },

  "haj-daftari"(c) {
    fon(c, ["#f8f0dc", "#e8d4a8"])
    quyosh(c, 213, 220, 34, "#ffffff", { halqa: "#c8a060" })
    tepalik(c, 400, 10, "#d8b880"); tepalik(c, 440, 8, "#c8a060", { faza: 2 })
    c.add(`<rect x="190" y="360" width="46" height="46" fill="#1a1a1a"/><path d="M190 372 H236" stroke="#d8b25a" stroke-width="3"/>`)
    ;[[90, 0.8], [120, 0.85], [150, 0.9], [300, 0.85], [330, 0.8]].forEach(([x, s], i) => odam(c, x, 500, s, i % 2 ? "#f6f2e8" : "#ffffff", { yurish: true }))
    yer(c, 500, "#a88a5a")
    return { t: "top", r: ["#3a2a10", "#8a6a3a", "#f8f0dc"] }
  },

  "ulugbek-xazinasi"(c) {
    fon(c, ["#060c24", "#14204a", "#2a3a6a"])
    yulduzlar(c, 60, [30, 30, 390, 360], "#fff4d0")
    c.add(`<g stroke="#f0c46a" stroke-width="1" opacity=".7" fill="none"><path d="M80 120 L130 150 L170 130 L210 170 L260 150"/><path d="M280 220 L320 250 L360 230"/></g><g fill="#f0c46a">${[[80, 120], [130, 150], [170, 130], [210, 170], [260, 150], [280, 220], [320, 250], [360, 230]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`).join("")}</g>`)
    rasadxona(c, 213, 470, 1.5, "#1a2a5a", "#f0c46a")
    yer(c, 470, "#050a1c")
    return { t: "bottom", r: ["#fff4d0", "#c0ccf0", "#f0c46a"], parda: "#030612" }
  },

  "oybek-navoiy"(c) {
    fon(c, ["#0e1a4a", "#2a4a8a", "#e8a870"])
    nur(c, 213, 380, 200, "#ffd8a0", 0.5)
    ;[[90, 200], [140, 240], [286, 240], [336, 200]].forEach(([x, h]) => minora(c, x, 450, h, 16, "#0a1230"))
    gumbaz(c, 213, 450, 100, 140, "#1a3a7a")
    yer(c, 450, "#0a1230")
    kitobOchiq(c, 213, 440, 180, "#3a1a0a", "#f8ecd0", "#b8986a")
    qalam(c, 300, 490, 0.7, "#f8ecd0", "#6a5a3a")
    return { t: "top", r: ["#f8ecd0", "#c0d0f0", "#f8ecd0"], parda: "#050a1c" }
  },

  "otmishdan-ertaklar"(c) {
    fon(c, ["#e8d8b8", "#c8a878"])
    nur(c, 213, 330, 180, "#fff4d8", 0.6)
    daraxt(c, 290, 470, 70, "#6a5a30", "#4a3018")
    odam(c, 260, 470, 1.3, "#3a2a14", {})
    c.add(`<path d="M248 470 h40 v-24 h-40 Z" fill="#3a2a14"/>`)
    odam(c, 150, 470, 1, "#3a2a14", { bola: true })
    odam(c, 110, 470, 0.9, "#3a2a14", { bola: true, ayol: true })
    chiroq(c, 200, 300, 0.7, "#3a2a14", "#ffcf7a")
    yer(c, 470, "#6a4a24")
    return { t: "top", r: ["#3a2410", "#7a5a2a", "#f6ead0"] }
  },

  "sehrgarlar-jangi"(c) {
    fon(c, ["#1a0a3a", "#4a1a6a"])
    yulduzlar(c, 50, [30, 30, 390, 480], "#f0e0ff")
    c.add(`<path d="M120 300 Q213 260 306 300" stroke="#a0e0ff" stroke-width="4" fill="none" opacity=".8"/>`)
    chaqmoq(c, 213, 290, 1, "#ffe84a")
    nur(c, 213, 290, 100, "#ffe84a", 0.5)
    ;[[100, 1], [326, -1]].forEach(([x, k]) => {
      odam(c, x, 470, 1.4, "#0a0418", { qol: true })
      c.add(`<path d="M${x - 14} ${470 - 92} L${x} ${470 - 130} L${x + 14} ${470 - 92} Z" fill="#0a0418"/><circle cx="${x + k * 34}" cy="${470 - 100}" r="8" fill="${k > 0 ? "#a0e0ff" : "#ff8ae0"}"/>`)
    })
    yer(c, 470, "#0a0418")
    return { t: "top", r: ["#fff0a8", "#d0a0ff", "#fff0a8"], parda: "#05020c" }
  },

  "besh-bolali-yigitcha"(c) {
    fon(c, ["#d8f2c8", "#a8dc90"])
    quyosh(c, 320, 170, 28, "#fff8c8", { nurlar: "#fff8c8" })
    tepalik(c, 430, 12, "#7ac060")
    odam(c, 90, 500, 1.2, "#2a4a8a", { yurish: true, bola: true, qol: true })
    ;[[150, "#e8503a"], [195, "#f2b81a"], [240, "#3a8ae8"], [285, "#c83a8a"], [330, "#2a9a6a"]].forEach(([x, r], i) => odam(c, x, 500, 0.6, r, { yurish: true, bola: true, ayol: i % 2 === 1 }))
    yer(c, 500, "#5aa040")
    return { t: "top", r: ["#1e3a14", "#3a7a2a", "#f0ffe8"] }
  },

  alamazon(c) {
    fon(c, ["#ffb84a", "#ff7a3a"])
    c.add(`<g fill="#ffd27a" opacity=".6">${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<path d="M213 330 L${213 + Math.cos(a) * 400} ${330 + Math.sin(a) * 400} L${213 + Math.cos(a + 0.2) * 400} ${330 + Math.sin(a + 0.2) * 400} Z"/>` }).join("")}</g>`)
    ;[[90, 240, "#3a8ae8"], [320, 220, "#e83a6a"], [280, 300, "#3ae88a"]].forEach(([x, y, r]) => c.add(`<ellipse cx="${x}" cy="${y}" rx="22" ry="28" fill="${r}"/><path d="M${x} ${y + 28} q-6 40 4 80" stroke="#2a1a0a" fill="none"/>`))
    odam(c, 213, 480, 1.6, "#2a1a0a", { bola: true, qol: true })
    qalpoq(c, 213, 360, 0.36, "#2a1a0a", "#ffffff")
    yulduz(c, 120, 380, 14, "#fff"); yulduz(c, 320, 400, 10, "#fff")
    yer(c, 480, "#c84a1a")
    return { t: "top", r: ["#3a1004", "#ffffff", "#fff0d0"] }
  },

  "birinchi-muallim"(c) {
    fon(c, ["#e8dcc0", "#c8b088"])
    doska(c, 213, 215, 280, 160, "#1e3a2e", "#6a4a20")
    c.add(`<g fill="#f6f0e0" font-family="Georgia, serif" font-size="44" text-anchor="middle"><text x="140" y="275">ا</text><text x="213" y="275">ب</text><text x="286" y="275">ت</text><text x="140" y="350" font-size="34">A</text><text x="213" y="350" font-size="34">B</text><text x="286" y="350" font-size="34">D</text></g>`)
    odam(c, 330, 500, 1.4, "#3a2a14", { qol: true })
    ;[[110, 1], [170, 0.9], [230, 0.95]].forEach(([x, s], i) => odam(c, x, 520, s, "#5a3a1a", { bola: true, ayol: i === 1 }))
    yer(c, 520, "#6a4a20")
    return { t: "top", r: ["#3a2410", "#6a4a20", "#fff6e0"] }
  },

  "ustodi-avval"(c) {
    fon(c, ["#f2e8d0", "#d8c090"])
    harflar(c, [["ا", 90, 280, 1.4], ["ب", 160, 300, 1.2], ["ج", 240, 280, 1.3], ["د", 320, 300, 1.1], ["ه", 120, 360, 1], ["و", 300, 360, 1.1]], "#6a2a1a", { olcham: 54, op: 0.8 })
    kitobOchiq(c, 213, 390, 220, "#2a4a5a", "#fffaf0", "#b8a07a")
    qalam(c, 330, 470, 0.8, "#6a2a1a", "#f2e8d0")
    yer(c, 520, "#2a4a5a")
    return { t: "top", r: ["#3a1a0a", "#6a2a1a", "#fffaf0"] }
  },

  "lugati-sitta-alsina"(c) {
    fon(c, ["#14304a", "#0a1828"])
    nur(c, 213, 360, 160, "#f0c46a", 0.4)
    c.add(`<g transform="translate(0 30)">`)
    const h = [["ع", "#f0c46a"], ["ف", "#8ac8e0"], ["ह", "#e8a0a0"], ["T", "#a0e0a0"], ["S", "#f0e0a0"], ["Я", "#c0b0f0"]]
    harflar(c, h.map(([t], i) => { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; return [t, Math.round(213 + Math.cos(a) * 120), Math.round(370 + Math.sin(a) * 110 + 16)] }), "#f0c46a", { olcham: 44 })
    c.add(`<circle cx="213" cy="370" r="150" fill="none" stroke="#f0c46a" stroke-width="1" opacity=".4" stroke-dasharray="4 6"/>`)
    kitobOchiq(c, 213, 340, 120, "#6a2a1a", "#fffaf0", "#b8a07a")
    c.add(`</g>`)
    return { t: "top", r: ["#f6ecd0", "#8ac8e0", "#f6ecd0"], parda: "#050c14" }
  },

  "fitrat-sarf"(c) {
    fon(c, ["#f6f0e2", "#e2d6b8"])
    blok(c, 50, 250, 130, 64, "#2a5a6a", "kitob", "#fff", 30)
    blok(c, 190, 250, 80, 64, "#c8503a", "lar", "#fff", 30)
    blok(c, 280, 250, 70, 64, "#d8a02a", "im", "#fff", 30)
    c.add(`<g stroke="#5a4a2a" stroke-width="2" fill="none"><path d="M115 330 V370 H315 V330 M185 370 V330 M275 370 V330"/><path d="M213 370 V400"/></g>`)
    blok(c, 113, 400, 200, 64, "#3a2a14", "kitoblarim", "#f6f0e2", 30)
    yer(c, 520, "#2a5a6a")
    return { t: "top", r: ["#2a1a0a", "#c8503a", "#f6f0e2"] }
  },

  "fitrat-nahv"(c) {
    fon(c, ["#e8f0f0", "#c0d6d8"])
    const t = [[213, 230, "gap"], [120, 330, "ega"], [306, 330, "kesim"], [70, 430, "aniqlovchi"], [170, 430, "ot"], [260, 430, "to'ldiruvchi"], [350, 430, "fe'l"]]
    c.add(`<g stroke="#2a4a5a" stroke-width="2.5"><path d="M213 250 L120 312 M213 250 L306 312 M120 350 L70 410 M120 350 L170 410 M306 350 L260 410 M306 350 L350 410"/></g>`)
    t.forEach(([x, y, m], i) => c.add(`<rect x="${x - 44}" y="${y - 22}" width="88" height="36" rx="18" fill="${i === 0 ? "#2a4a5a" : i < 3 ? "#3a8a9a" : "#ffffff"}" stroke="#2a4a5a" stroke-width="2"/><text x="${x}" y="${y + 2}" text-anchor="middle" font-family="Verdana, sans-serif" font-size="${m.length > 8 ? 10 : 13}" fill="${i < 3 ? "#fff" : "#2a4a5a"}">${m.replace("'", "ʼ")}</text>`))
    yer(c, 520, "#2a4a5a")
    return { t: "top", r: ["#14303a", "#3a8a9a", "#e8f0f0"] }
  },
}
