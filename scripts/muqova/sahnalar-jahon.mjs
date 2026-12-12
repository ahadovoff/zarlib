// Jahon adabiyoti kitoblari uchun manzaralar (sahnalar.mjs bilan bir xil format)
import * as d from "./chizgich.mjs"

const { fon, nur, quyosh, oy, tolinOy, yulduzlar, bulut, tepalik, toglar, yer, yol, daryo, daraxt } = d
const { gul, shahar, uylar, odam, otliq, qalam, sham, chiroq } = d
const { parda, tolqin, kema, yurak, zanjir, sandiq, maska, olov, arava } = d

// --- qo'shimcha shakllar ---
const bosh = (c, x, y, s, rang) =>
  c.add(`<g fill="${rang}" transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="26" ry="32"/><path d="M-22 18 Q-26 40 -12 52 L12 52 Q26 40 22 18 Z"/><circle cx="-9" cy="-4" r="6" fill="#00000080"/><circle cx="9" cy="-4" r="6" fill="#00000080"/><path d="M-3 10 L0 4 L3 10 Z" fill="#00000060"/>${[-12, -4, 4, 12].map((x2) => `<rect x="${x2 - 2.5}" y="40" width="5" height="10" fill="#00000050"/>`).join("")}</g>`)

const qasr = (c, x, base, s, rang) =>
  c.add(`<g fill="${rang}" transform="translate(${x} ${base}) scale(${s})"><rect x="-90" y="-90" width="180" height="90"/><rect x="-110" y="-150" width="40" height="150"/><rect x="70" y="-150" width="40" height="150"/><rect x="-30" y="-130" width="60" height="40"/>${[-110, -100, -90, 70, 80, 90, 100].map((x2) => `<rect x="${x2}" y="-160" width="8" height="10"/>`).join("")}${[-90, -70, -50, -30, -10, 10, 30, 50, 70].map((x2) => `<rect x="${x2}" y="-100" width="10" height="10"/>`).join("")}<path d="M-14 0 V-30 Q0 -44 14 -30 V0 Z" fill="#00000070"/></g>`)

const balkon = (c, x, y, rang, gulRang) => {
  c.add(`<g fill="${rang}"><rect x="${x - 70}" y="${y}" width="140" height="14"/><rect x="${x - 70}" y="${y + 14}" width="140" height="6" opacity=".7"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${x - 64 + i * 16}" y="${y - 40}" width="5" height="40"/>`).join("")}<rect x="${x - 72}" y="${y - 46}" width="144" height="8"/></g>`)
  for (let i = 0; i < 6; i++) gul(c, x - 60 + i * 24, y - 52, 0.5, gulRang)
}

const archa = (c, x, base, h, rang, qor) => {
  c.add(`<g fill="${rang}">${[0, 1, 2, 3].map((i) => `<path d="M${x} ${base - h + i * h * 0.2} L${x - (14 + i * 12) * h / 100} ${base - h * 0.55 + i * h * 0.17} L${x + (14 + i * 12) * h / 100} ${base - h * 0.55 + i * h * 0.17} Z"/>`).join("")}<rect x="${x - 3}" y="${base - h * 0.12}" width="6" height="${h * 0.12}"/></g>`)
  if (qor) c.add(`<g fill="${qor}" opacity=".85">${[0, 1, 2, 3].map((i) => `<path d="M${x - (8 + i * 9) * h / 100} ${base - h * 0.58 + i * h * 0.17} L${x + (8 + i * 9) * h / 100} ${base - h * 0.58 + i * h * 0.17} L${x} ${base - h * 0.64 + i * h * 0.17} Z"/>`).join("")}</g>`)
}

const qorParchalari = (c, n, rang) => {
  for (let i = 0; i < n; i++) c.add(`<circle cx="${Math.round(c.rnd() * 400)}" cy="${Math.round(c.rnd() * 600)}" r="${(1 + c.rnd() * 2.4).toFixed(1)}" fill="${rang}" opacity="${(0.4 + c.rnd() * 0.5).toFixed(2)}"/>`)
}

const it = (c, x, base, s, rang, { boshKotarib = false, kichik = false } = {}) => {
  const k = kichik ? 0.7 : 1
  c.add(`<g fill="${rang}" transform="translate(${x} ${base}) scale(${s * k})"><path d="M-40 -34 Q-10 -44 26 -38 L32 -40 Q40 ${boshKotarib ? -78 : -58} ${boshKotarib ? 46 : 52} ${boshKotarib ? -84 : -62} L50 ${boshKotarib ? -96 : -74} L58 ${boshKotarib ? -82 : -60} L64 ${boshKotarib ? -84 : -60} Q66 ${boshKotarib ? -72 : -50} 56 ${boshKotarib ? -66 : -46} L44 -40 Q42 -24 34 -18 L36 0 L30 0 L26 -16 L-24 -16 L-28 0 L-34 0 L-34 -20 Q-46 -26 -40 -34 Z"/><path d="M-40 -34 Q-60 -40 -66 -56 Q-56 -44 -40 -40 Z"/></g>`)
}

const mushukTabassum = (c, x, y, s, rang) =>
  c.add(`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${rang}" stroke-linecap="round"><path d="M-60 0 Q0 46 60 0" stroke-width="7"/><path d="M-50 4 Q0 34 50 4" stroke-width="2.5" opacity=".7"/>${[-36, -18, 0, 18, 36].map((x2) => `<path d="M${x2} ${10 + Math.abs(x2) * -0.18 + 8} v12" stroke-width="3"/>`).join("")}<ellipse cx="-28" cy="-40" rx="12" ry="18" stroke-width="3"/><ellipse cx="28" cy="-40" rx="12" ry="18" stroke-width="3"/><path d="M-28 -52 v24 M28 -52 v24" stroke-width="5"/></g>`)

const qarta = (c, x, y, rot, rang, belgi, bRang) =>
  c.add(`<g transform="rotate(${rot} ${x} ${y})"><rect x="${x - 30}" y="${y - 44}" width="60" height="88" rx="6" fill="${rang}" stroke="#00000030"/><text x="${x}" y="${y + 14}" text-anchor="middle" font-family="Georgia, serif" font-size="42" fill="${bRang}">${belgi}</text></g>`)


const shlyapa = (c, x, y, s, rang, lenta) =>
  c.add(`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="70" ry="14" fill="${rang}"/><path d="M-40 -2 L-46 -96 Q0 -110 46 -96 L40 -2 Z" fill="${rang}"/><rect x="-43" y="-28" width="86" height="14" fill="${lenta}"/></g>`)

const xarita = (c, x, y, w, h, rang, chiziq) => {
  c.add(`<g transform="rotate(-6 ${x} ${y})"><path d="M${x - w / 2} ${y - h / 2} L${x + w / 2} ${y - h / 2 + 6} L${x + w / 2 - 6} ${y + h / 2} L${x - w / 2 + 4} ${y + h / 2 - 4} Z" fill="${rang}"/><path d="M${x - w / 3} ${y - h / 4} Q${x - w / 6} ${y - h / 2.6} ${x} ${y - h / 5} Q${x + w / 4} ${y - h / 3.4} ${x + w / 3} ${y} Q${x + w / 5} ${y + h / 3} ${x - w / 8} ${y + h / 3.6} Q${x - w / 2.6} ${y + h / 6} ${x - w / 3} ${y - h / 4} Z" fill="none" stroke="${chiziq}" stroke-width="2.5"/><path d="M${x - w / 4} ${y + h / 10} q14 -18 30 -6 t32 -12 t26 10" fill="none" stroke="${chiziq}" stroke-width="2" stroke-dasharray="5 5"/><path d="M${x + w / 6 - 8} ${y - 8} l16 16 m0 -16 l-16 16" stroke="#b3261e" stroke-width="4"/></g>`)
}

const palma = (c, x, base, h, rang) =>
  c.add(`<g fill="${rang}"><path d="M${x - 4} ${base} Q${x - 10} ${base - h * 0.5} ${x} ${base - h} L${x + 4} ${base - h} Q${x - 2} ${base - h * 0.5} ${x + 4} ${base} Z"/>${[
    [-46, 12], [-38, -8], [-18, -20], [18, -20], [38, -8], [46, 12],
  ].map(([dx, dy]) => `<path d="M${x} ${base - h} Q${x + dx * 0.5} ${base - h + dy - 16} ${x + dx} ${base - h + dy + 8} Q${x + dx * 0.5} ${base - h + dy - 6} ${x} ${base - h + 4} Z"/>`).join("")}</g>`)

const kichikOdamcha = (c, x, base, s, rang) => odam(c, x, base, s * 0.32, rang)

const ramka = (c, x, y, w, h, ram, ich) =>
  c.add(`<rect x="${x - w / 2 - 14}" y="${y - h / 2 - 14}" width="${w + 28}" height="${h + 28}" fill="${ram}"/><rect x="${x - w / 2 - 6}" y="${y - h / 2 - 6}" width="${w + 12}" height="${h + 12}" fill="none" stroke="#00000040" stroke-width="2"/><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" fill="${ich}"/>`)

const qilich = (c, x, y, rot, rang, dasta) =>
  c.add(`<g transform="rotate(${rot} ${x} ${y})"><path d="M${x - 4} ${y - 150} L${x} ${y - 166} L${x + 4} ${y - 150} L${x + 4} ${y} L${x - 4} ${y} Z" fill="${rang}"/><rect x="${x - 26}" y="${y}" width="52" height="7" fill="${dasta}"/><rect x="${x - 4}" y="${y + 7}" width="8" height="34" fill="${dasta}"/><circle cx="${x}" cy="${y + 46}" r="7" fill="${dasta}"/></g>`)

const shinelShakl = (c, x, y, s, rang, tugma) =>
  c.add(`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 -120 L30 -120 L44 -100 L60 0 L70 110 L-70 110 L-60 0 L-44 -100 Z" fill="${rang}"/><path d="M-30 -120 L0 -70 L30 -120 L18 -128 L0 -96 L-18 -128 Z" fill="#00000040"/><path d="M-50 -100 L-90 30 L-74 34 L-46 -60 Z M50 -100 L90 30 L74 34 L46 -60 Z" fill="${rang}"/><rect x="-4" y="-118" width="8" height="18" rx="4" fill="#00000050"/><path d="M-4 -80 V108" stroke="#00000040" stroke-width="2"/>${[-60, -30, 0, 30, 60].map((yy) => `<circle cx="-12" cy="${yy}" r="5" fill="${tugma}"/>`).join("")}<path d="M-8 -150 Q0 -160 8 -150 L6 -124 L-6 -124 Z" fill="#6b5a44"/><circle cx="0" cy="-158" r="4" fill="#6b5a44"/></g>`)

const shamdon = (c, x, base, s, rang, olovRang) => {
  c.add(`<g transform="translate(${x} ${base}) scale(${s})" fill="${rang}"><rect x="-30" y="-8" width="60" height="8" rx="3"/><rect x="-5" y="-70" width="10" height="62"/><path d="M-60 -70 Q-60 -40 0 -40 Q60 -40 60 -70" fill="none" stroke="${rang}" stroke-width="7"/>${[-60, 0, 60].map((x2) => `<rect x="${x2 - 7}" y="-112" width="14" height="40" fill="#f3ead6"/><path d="M${x2} -134 Q${x2 - 8} -120 ${x2} -114 Q${x2 + 8} -120 ${x2} -134 Z" fill="${olovRang}"/>`).join("")}</g>`)
  nur(c, x, base - 120 * s, 70 * s, olovRang, 0.45)
}

const sirkGumbaz = (c, x, base, w, h, a, b) => {
  const n = 8
  for (let i = 0; i < n; i++) {
    const x0 = x - w / 2 + (w / n) * i
    c.add(`<path d="M${x0} ${base} L${x0} ${base - h * 0.45} L${x} ${base - h} L${x0 + w / n} ${base - h * 0.45} L${x0 + w / n} ${base} Z" fill="${i % 2 ? a : b}"/>`)
  }
  c.add(`<path d="M${x} ${base - h} v-30" stroke="${b}" stroke-width="3"/><path d="M${x} ${base - h - 30} l24 8 l-24 8 Z" fill="${a}"/><path d="M${x - 22} ${base} V${base - 60} Q${x} ${base - 80} ${x + 22} ${base - 60} V${base} Z" fill="#00000070"/>`)
}

const soyabon = (c, x, y, s, rang) =>
  c.add(`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-70 0 Q-70 -60 0 -64 Q70 -60 70 0 Q58 -12 46 0 Q34 -12 22 0 Q10 -12 0 0 Q-12 -12 -24 0 Q-36 -12 -48 0 Q-60 -12 -70 0 Z" fill="${rang}"/><path d="M0 -64 V70 Q0 86 -14 86" fill="none" stroke="${rang}" stroke-width="5"/></g>`)

const gilof = (c, x, y, w, h, rang, ich) =>
  c.add(`<g><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${w / 2}" fill="${rang}"/><rect x="${x - w / 2 + 10}" y="${y - h / 2 + 10}" width="${w - 20}" height="${h - 20}" rx="${w / 2 - 10}" fill="${ich}"/></g>`)

const jarlik = (c, rang) => c.add(`<path d="M0 470 L60 446 L110 462 L170 430 L230 452 L300 424 L350 446 L400 432 V600 H0 Z" fill="${rang}"/>`)

const kopirik = (c, x, y, w, rang) =>
  c.add(`<g fill="none" stroke="${rang}" stroke-width="5"><path d="M${x - w / 2} ${y} Q${x} ${y - 70} ${x + w / 2} ${y}"/><path d="M${x - w / 2} ${y + 8} H${x + w / 2}" stroke-width="7"/>${Array.from({ length: 9 }, (_, i) => { const xx = x - w / 2 + (w / 8) * i; const t = (xx - x) / (w / 2); return `<path d="M${xx} ${y + 6} V${y - 70 * (1 - t * t) + 6}" stroke-width="2.5"/>` }).join("")}</g>`)

const panjara = (c, x, y, w, h, rang) =>
  c.add(`<g stroke="${rang}" stroke-width="7"><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" fill="none"/>${Array.from({ length: 5 }, (_, i) => `<path d="M${x - w / 2 + (w / 6) * (i + 1)} ${y - h / 2} V${y + h / 2}"/>`).join("")}<path d="M${x - w / 2} ${y} H${x + w / 2}"/></g>`)

const tog_ovul = (c, base, rang) => c.add(`<path fill="${rang}" d="M40 ${base} v-26 l18 -12 l18 12 v26 Z M96 ${base} v-34 l22 -14 l22 14 v34 Z M152 ${base} v-22 l16 -10 l16 10 v22 Z"/>`)


export const jahonSahnalari = {
  // ---------------- Ingliz tilida ----------------
  hamlet(c) {
    fon(c, ["#0c0f1c", "#1d2440", "#2c2a3a"])
    tolinOy(c, 310, 220, 40, "#e8e4d4")
    nur(c, 310, 220, 110, "#c8cce0", 0.35)
    yulduzlar(c, 30, [20, 40, 380, 300])
    qasr(c, 120, 440, 1, "#080a14")
    yer(c, 440, "#05060c")
    bosh(c, 270, 400, 1.6, "#e9e2cc")
    odam(c, 300, 600, 1.15, "#000", {})
    return { t: "top", r: ["#e9e2cc", "#a9a6c4", "#e9e2cc"], parda: "#05060c" }
  },

  "romeo-va-julyetta"(c) {
    fon(c, ["#1a0f3a", "#4a2060", "#8a3a5a"])
    yulduzlar(c, 40, [20, 40, 380, 320])
    oy(c, 90, 140, 30, "#fde9c9")
    c.add(`<rect x="160" y="190" width="240" height="410" fill="#2a1430"/><rect x="230" y="230" width="100" height="130" rx="50" fill="#f4c27a" opacity=".85"/>`)
    balkon(c, 280, 360, "#1a0a20", "#d43a5a")
    odam(c, 280, 352, 0.55, "#1a0a20", { ayol: true })
    c.add(`<path d="M0 600 V500 Q60 470 120 500 Q150 520 170 600 Z" fill="#10061a"/>`)
    odam(c, 100, 520, 0.7, "#05020a", {})
    yurak(c, 190, 300, 0.7, "#e2486a")
    return { t: "top", r: ["#fde9c9", "#f0a0b8", "#fde9c9"], parda: "#10061a" }
  },

  "rojdestvo-qoshigi"(c) {
    fon(c, ["#0e1d36", "#21436a", "#4a6a8e"])
    qorParchalari(c, 120, "#ffffff")
    uylar(c, 470, "#152238", "#ffcf6e", { soni: 5, bal: 1.2 })
    yer(c, 470, "#e8eef5")
    archa(c, 70, 474, 150, "#0e3a2a", "#ffffff")
    archa(c, 340, 474, 120, "#0e3a2a", "#ffffff")
    chiroq(c, 213, 300, 1.2, "#2a2a2a", "#ffcf6e")
    nur(c, 213, 300, 80, "#ffcf6e", 0.5)
    odam(c, 200, 470, 0.6, "#0b1424", { qol: true })
    return { t: "top", r: ["#fbf3e0", "#b8d0ea", "#fbf3e0"], parda: "#0b1424" }
  },

  "katta-umidlar"(c) {
    fon(c, ["#cfc6b4", "#9a9484", "#5a564c"])
    bulut(c, 90, 140, 1.4, "#e8e2d4", 0.6)
    bulut(c, 300, 200, 1.2, "#e8e2d4", 0.5)
    tepalik(c, 470, 10, "#4a463e")
    c.add(`<path d="M40 470 L40 330 L150 280 L260 330 L260 470 Z" fill="#2c2a26"/><rect x="70" y="350" width="30" height="40" fill="#cfc6b4" opacity=".4"/><rect x="200" y="350" width="30" height="40" fill="#cfc6b4" opacity=".4"/><path d="M130 470 V400 Q150 380 170 400 V470 Z" fill="#14130f"/>`)
    sham(c, 320, 470, 1.4, "#e6dcc4", "#f6b04a")
    yer(c, 470, "#24221e")
    odam(c, 330, 600, 0.9, "#0e0d0a", { bola: true })
    return { t: "top", r: ["#2a2620", "#5a5040", "#f3ead6"], parda: "#14130f" }
  },

  "tom-soyer-sarguzashtlari"(c) {
    fon(c, ["#ffe7a8", "#f6b25a", "#e07a3a"])
    quyosh(c, 300, 210, 50, "#fff3c4")
    daryo(c, 420, "#3a7a9a", "#a8d8ea")
    tepalik(c, 430, 8, "#4a7a3a")
    c.add(`<g fill="#7a4a24">${Array.from({ length: 11 }, (_, i) => `<path d="M${30 + i * 30} 560 V${470 - (i % 2) * 6} l12 -12 l12 12 V560 Z"/>`).join("")}<rect x="20" y="490" width="340" height="10"/><rect x="20" y="530" width="340" height="10"/></g>`)
    c.add(`<path d="M0 560 H400 V600 H0 Z" fill="#5a3a1c"/>`)
    odam(c, 200, 560, 0.9, "#2a1a0a", { bola: true })
    c.add(`<path d="M228 470 L250 520" stroke="#2a1a0a" stroke-width="5"/><rect x="242" y="512" width="18" height="12" fill="#f4f0e4"/>`)
    return { t: "top", r: ["#5a2a10", "#8a4a1c", "#fff3d4"], parda: "#2a1a0a" }
  },

  "ajdodlar-chaqirigi"(c) {
    fon(c, ["#0a1a3a", "#1a3a6a", "#3a6a9a"])
    yulduzlar(c, 50, [10, 30, 390, 300])
    c.add(`<g opacity=".55">${[0, 1, 2].map((i) => `<path d="M0 ${230 + i * 22} Q100 ${190 + i * 26} 200 ${230 + i * 18} T400 ${210 + i * 22}" fill="none" stroke="${["#6af0b0", "#4ad0e0", "#a080ff"][i]}" stroke-width="${16 - i * 4}"/>`).join("")}</g>`)
    tolinOy(c, 320, 200, 26, "#f4f4ff")
    toglar(c, 470, [[60, 330], [150, 370], [240, 310], [330, 360], [390, 330]], "#1a2a4a", "#e8f0ff")
    yer(c, 470, "#dfe8f4")
    archa(c, 50, 480, 140, "#0a1424", "#ffffff")
    archa(c, 360, 480, 110, "#0a1424", "#ffffff")
    it(c, 210, 470, 1.6, "#0a0f1c", { boshKotarib: true })
    return { t: "top", r: ["#f4f6ff", "#a8c8f0", "#f4f6ff"], parda: "#0a1424" }
  },

  "oq-soyloq"(c) {
    fon(c, ["#a8c0d8", "#d8e4ee", "#f4f6f8"])
    bulut(c, 90, 120, 1.2, "#ffffff", 0.7)
    archa(c, 40, 460, 230, "#2a3a44", "#ffffff")
    archa(c, 110, 460, 170, "#3a4a54", "#ffffff")
    archa(c, 330, 460, 200, "#2a3a44", "#ffffff")
    archa(c, 380, 460, 150, "#3a4a54", "#ffffff")
    yer(c, 460, "#eef2f6")
    it(c, 210, 520, 1.9, "#f8f8f4")
    c.add(`<g transform="translate(210 520) scale(1.9)"><path d="M-40 -34 Q-10 -44 26 -38 L32 -40 Q40 -58 52 -62 L50 -74 L58 -60 L64 -60 Q66 -50 56 -46 L44 -40 Q42 -24 34 -18 L36 0 L30 0 L26 -16 L-24 -16 L-28 0 L-34 0 L-34 -20 Q-46 -26 -40 -34 Z" fill="none" stroke="#5a6a74" stroke-width="1.6"/><circle cx="55" cy="-55" r="1.8" fill="#2a3a44"/></g>`)
    return { t: "top", r: ["#1e2c36", "#4a5a66", "#1e2c36"] }
  },

  "sherlok-xolms-sarguzashtlari"(c) {
    fon(c, ["#2a2a2e", "#4a4a48", "#6a665a"])
    c.add(`<g opacity=".35">${Array.from({ length: 6 }, (_, i) => `<rect x="0" y="${180 + i * 50}" width="400" height="30" fill="#a8a490" opacity="${0.2 + i * 0.05}"/>`).join("")}</g>`)
    shahar(c, 470, "#1a1a1c", { zich: 1.4, balandlik: 1.2 })
    chiroq(c, 70, 330, 1.4, "#0a0a0c", "#ffd88a")
    nur(c, 70, 330, 110, "#ffd88a", 0.4)
    yer(c, 470, "#121214")
    c.add(`<g fill="#0a0a0c"><path d="M250 600 L262 440 Q262 410 290 404 L310 404 Q338 410 338 440 L350 600 Z"/><circle cx="300" cy="380" r="26"/><path d="M262 372 Q300 330 338 372 L350 378 Q300 362 250 378 Z"/><path d="M276 364 Q300 340 324 364"/><path d="M318 392 L352 392 Q362 392 362 400 L352 404 Q340 402 330 406 Z"/></g>`)
    c.add(`<g fill="none" stroke="#c8b88a" stroke-width="5"><circle cx="150" cy="420" r="34"/><path d="M174 444 L214 486" stroke-width="9" stroke-linecap="round"/></g>`)
    return { t: "top", r: ["#f0e6c8", "#c8b88a", "#f0e6c8"], parda: "#0a0a0c" }
  },

  "dorian-grey-portreti"(c) {
    fon(c, ["#1e1a14", "#3a2e20"])
    c.add(`<g opacity=".25">${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 54} 0 V600" stroke="#c8a060" stroke-width="12"/>`).join("")}</g>`)
    ramka(c, 213, 330, 200, 270, "#b8902e", "#2a2430")
    c.add(`<defs><clipPath id="drg"><rect x="113" y="195" width="200" height="270"/></clipPath></defs><g clip-path="url(#drg)"><ellipse cx="213" cy="300" rx="52" ry="64" fill="#d8c8a8"/><path d="M161 290 Q160 220 213 220 Q266 220 265 290 Q250 250 213 248 Q176 250 161 290 Z" fill="#3a2a1a"/><path d="M130 470 Q140 380 213 372 Q286 380 296 470 Z" fill="#1a1a24"/><path d="M213 236 L200 300 M226 250 L214 330 M190 260 L182 320" stroke="#5a2a2a" stroke-width="2" opacity=".7"/><ellipse cx="193" cy="300" rx="7" ry="5" fill="#2a1a1a"/><ellipse cx="233" cy="300" rx="7" ry="5" fill="#2a1a1a"/><path d="M200 334 Q213 342 226 334" stroke="#5a2a2a" stroke-width="3" fill="none"/></g>`)
    c.add(`<path d="M213 195 L232 280 L208 330 L226 400 L213 465" stroke="#0a0806" stroke-width="2.4" fill="none" opacity=".8"/>`)
    gul(c, 330, 520, 1.1, "#c8a060", "#3a4a2a")
    return { t: "top", r: ["#f0d898", "#c8a060", "#f0d898"] }
  },

  "gurur-va-xurofot"(c) {
    fon(c, ["#f6eadc", "#e8cfc0", "#c8a8a0"])
    c.add(`<circle cx="213" cy="330" r="150" fill="#fff8f0" opacity=".7"/><circle cx="213" cy="330" r="150" fill="none" stroke="#a87060" stroke-width="2"/><circle cx="213" cy="330" r="140" fill="none" stroke="#a87060" stroke-width="1"/>`)
    c.add(`<g fill="#6a3a3a"><path d="M150 460 Q140 380 160 340 Q170 300 180 290 Q194 280 200 300 Q210 330 206 380 L214 460 Z"/><circle cx="186" cy="268" r="20"/><path d="M166 262 Q186 236 206 262 Q200 252 186 250 Q172 252 166 262 Z"/></g>`)
    c.add(`<g fill="#2a1a24"><path d="M232 460 L238 340 Q240 300 262 296 Q284 300 286 340 L292 460 Z"/><circle cx="262" cy="270" r="20"/><path d="M244 262 Q262 244 280 262 L280 254 Q262 238 244 254 Z"/><path d="M262 300 L254 320 L262 330 L270 320 Z" fill="#f6eadc"/></g>`)
    gul(c, 213, 470, 1, "#c84a5a", "#4a6a3a")
    gul(c, 160, 480, 0.7, "#e88a8a", "#4a6a3a")
    gul(c, 266, 480, 0.7, "#e88a8a", "#4a6a3a")
    return { t: "top", r: ["#5a2a2a", "#a87060", "#5a2a2a"] }
  },

  "robinzon-kruzo"(c) {
    fon(c, ["#a8e0f0", "#f0e8c0", "#f8c890"])
    quyosh(c, 90, 250, 36, "#fff4c0")
    tolqin(c, 400, "#3a9ac8", { amp: 6, qadam: 50 })
    c.add(`<rect x="0" y="406" width="400" height="80" fill="#2a8ab8"/>`)
    tolqin(c, 440, "#5ab0d8", { amp: 5, qadam: 34, op: 0.7 })
    c.add(`<path d="M0 600 V500 Q120 470 240 488 Q330 500 400 470 V600 Z" fill="#f0d8a0"/>`)
    palma(c, 320, 500, 190, "#2a4a2a")
    palma(c, 360, 500, 140, "#3a5a32")
    kema(c, 120, 400, 0.6, "#3a2a1a", "#f4ecd8")
    odam(c, 200, 520, 0.85, "#3a2412", { qol: true })
    c.add(`<path d="M150 560 l6 -4 l6 4 M175 570 l6 -4 l6 4 M200 560 l6 -4 l6 4" stroke="#b89a60" stroke-width="2.5" fill="none"/>`)
    return { t: "top", r: ["#1a4a6a", "#3a7a9a", "#fff8e0"], parda: "#3a2412" }
  },

  "xazina-oroli"(c) {
    fon(c, ["#123048", "#1e5070", "#3a7a8a"])
    yulduzlar(c, 20, [20, 30, 380, 200])
    xarita(c, 213, 330, 260, 200, "#e8d4a0", "#7a4a1c")
    sandiq(c, 300, 500, 1.4, "#6a3a14", "#b88a30")
    c.add(`<g fill="#f4c84a">${[[278, 452], [292, 446], [306, 452], [320, 448]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join("")}</g>`)
    c.add(`<g fill="#0a1824"><path d="M60 600 L80 470 Q90 440 120 440 L140 440 Q160 446 164 470 L180 600 Z"/><circle cx="125" cy="420" r="22"/><path d="M96 410 Q125 380 154 410 L160 404 Q125 368 90 404 Z"/></g>`)
    c.add(`<path d="M150 520 L176 600" stroke="#3a2a1a" stroke-width="8" stroke-linecap="round"/>`)
    return { t: "top", r: ["#f4e8c8", "#c8b070", "#f4e8c8"], parda: "#0a1824" }
  },

  "alisa-mojizalar-mamlakatida"(c) {
    fon(c, ["#cdeffa", "#e8f6d8", "#f8e0f0"])
    mushukTabassum(c, 290, 270, 0.85, "#9a3aa0")
    qarta(c, 90, 380, -18, "#ffffff", "♥", "#d22a3a")
    qarta(c, 140, 360, 6, "#ffffff", "♠", "#1a1a1a")
    qarta(c, 330, 420, 14, "#ffffff", "♦", "#d22a3a")
    c.add(`<g fill="#ffffff" stroke="#c8c8c8"><ellipse cx="250" cy="500" rx="40" ry="30"/><circle cx="230" cy="462" r="18"/><path d="M220 446 Q214 400 222 390 Q230 400 230 446 Z M234 446 Q236 396 246 388 Q250 400 240 448 Z"/></g><circle cx="224" cy="460" r="3" fill="#d22a3a"/><circle cx="268" cy="510" r="12" fill="#f4f0e4" stroke="#b89a30" stroke-width="2"/><path d="M268 504 V510 L274 512" stroke="#3a3a3a" stroke-width="1.6" fill="none"/>`)
    shlyapa(c, 100, 505, 0.6, "#5a3a7a", "#e8c84a")
    odam(c, 175, 525, 0.5, "#3a7ac8", { ayol: true, bola: true })
    return { t: "top", r: ["#5a2a7a", "#9a3aa0", "#5a2a7a"] }
  },

  "gulliverning-sayohatlari"(c) {
    fon(c, ["#cfe8f0", "#f0ecd0", "#d8c890"])
    tolqin(c, 330, "#6aa8c8", { amp: 4, qadam: 40, op: 0.7 })
    c.add(`<path d="M0 600 V350 Q200 330 400 350 V600 Z" fill="#a8b870"/>`)
    c.add(`<g fill="#5a4a3a"><ellipse cx="213" cy="460" rx="150" ry="50"/><circle cx="56" cy="440" r="34"/></g><path d="M40 420 Q56 400 74 420" stroke="#3a2a1a" stroke-width="4" fill="none"/>`)
    zanjir(c, 60, 400, 360, 420, "#2a2a2a", 12)
    zanjir(c, 70, 480, 350, 500, "#2a2a2a", 12)
    for (let i = 0; i < 14; i++) kichikOdamcha(c, 30 + c.rnd() * 340, 380 + c.rnd() * 160, 0.6 + c.rnd() * 0.3, "#3a1a0a")
    kema(c, 300, 330, 0.35, "#3a2a1a", "#f4ecd8")
    return { t: "top", r: ["#2a3a4a", "#5a6a6a", "#2a3a4a"] }
  },

  // ---------------- Rus tilida ----------------
  "kapitan-qizi"(c) {
    fon(c, ["#c8d8e8", "#e8e8ec", "#f4f4f6"])
    qorParchalari(c, 70, "#9ab0c8")
    c.add(`<g fill="#5a4a3a"><rect x="40" y="380" width="320" height="16"/>${Array.from({ length: 20 }, (_, i) => `<path d="M${40 + i * 16} 380 V${340 + (i % 3) * 6} l8 -10 l8 10 V380 Z"/>`).join("")}</g>`)
    uylar(c, 430, "#3a3028", "#f4c86a", { soni: 3, bal: 0.8 })
    yer(c, 430, "#f4f4f6")
    otliq(c, 140, 520, 1.3, "#1a1a24", { yugur: true })
    odam(c, 300, 520, 0.8, "#6a1a24", { ayol: true })
    return { t: "top", r: ["#2a2a3a", "#6a1a24", "#2a2a3a"] }
  },

  "yevgeniy-onegin"(c) {
    fon(c, ["#2a3a5a", "#5a6a8a", "#c8b0a0"])
    tolinOy(c, 320, 230, 26, "#f4ecd8")
    yulduzlar(c, 26, [20, 30, 380, 240])
    c.add(`<path d="M0 470 Q100 440 200 460 Q300 480 400 450 V600 H0 Z" fill="#e8ecf4"/>`)
    daraxt(c, 70, 470, 60, "#1a2238", "#1a2238")
    daraxt(c, 350, 460, 46, "#1a2238", "#1a2238")
    c.add(`<g fill="#0a0e1a"><path d="M120 470 L126 380 Q128 360 142 358 Q156 360 158 380 L164 470 Z"/><circle cx="142" cy="342" r="14"/><path d="M164 380 L220 372" stroke="#0a0e1a" stroke-width="4"/></g><g fill="#0a0e1a"><path d="M262 470 L268 380 Q270 360 284 358 Q298 360 300 380 L306 470 Z"/><circle cx="284" cy="342" r="14"/><path d="M262 380 L210 374" stroke="#0a0e1a" stroke-width="4"/></g>`)
    c.add(`<path d="M214 374 l6 -3 l-2 6 Z" fill="#f4c86a"/><circle cx="216" cy="373" r="10" fill="#f4c86a" opacity=".5"/>`)
    qalam(c, 330, 540, 1, "#f4ecd8", "#5a4a3a")
    return { t: "top", r: ["#f4ecd8", "#c8c0d8", "#2a2a3a"] }
  },

  dubrovskiy(c) {
    fon(c, ["#1a1208", "#4a2a10", "#a84a1a"])
    olov(c, 213, 470, 2.4, "#e8641a", "#f8c84a")
    nur(c, 213, 380, 180, "#f89a3a", 0.5)
    c.add(`<path d="M80 470 L80 330 L213 260 L346 330 L346 470 Z" fill="#1a0e06"/><rect x="120" y="360" width="34" height="40" fill="#f8a03a"/><rect x="272" y="360" width="34" height="40" fill="#f8a03a"/><path d="M196 470 V410 Q213 396 230 410 V470 Z" fill="#f8c84a"/>`)
    yer(c, 470, "#0e0804")
    daraxt(c, 40, 480, 54, "#0a0602", "#0a0602")
    otliq(c, 330, 560, 1.1, "#050302")
    return { t: "top", r: ["#fbe0b0", "#f8a03a", "#fbe0b0"], parda: "#0e0804" }
  },

  "zamonamiz-qahramoni"(c) {
    fon(c, ["#e8d8c0", "#c8a888", "#8a6a5a"])
    toglar(c, 430, [[50, 250], [140, 300], [230, 230], [320, 290], [390, 260]], "#5a4a5a", "#f4f0f4")
    c.add(`<path d="M0 430 L120 470 L180 440 L260 480 L400 440 V600 H0 Z" fill="#3a2a2a"/>`)
    jarlik(c, "#2a1e1e")
    otliq(c, 280, 470, 1.1, "#140c0c")
    c.add(`<g fill="#140c0c"><path d="M90 600 L100 470 Q102 440 124 436 Q146 440 148 470 L158 600 Z"/><circle cx="124" cy="416" r="20"/><rect x="104" y="390" width="40" height="18" rx="3"/><path d="M100 404 H148" stroke="#140c0c" stroke-width="5"/></g>`)
    qilich(c, 160, 520, 18, "#c8c0b0", "#6a4a2a")
    return { t: "top", r: ["#3a1a1a", "#7a4a3a", "#f4ecd8"], parda: "#140c0c" }
  },

  shinel(c) {
    fon(c, ["#1a2028", "#3a4048", "#5a6068"])
    qorParchalari(c, 110, "#e8eef4")
    shahar(c, 470, "#0e1218", { zich: 1, balandlik: 1.3 })
    chiroq(c, 330, 320, 1.2, "#08090c", "#f4d88a")
    nur(c, 330, 320, 90, "#f4d88a", 0.35)
    yer(c, 470, "#d8dee6")
    shinelShakl(c, 190, 360, 1.15, "#4a5a3a", "#c8b070")
    return { t: "top", r: ["#f4f0e4", "#a8b0b8", "#f4f0e4"], parda: "#0e1218" }
  },

  revizor(c) {
    fon(c, ["#5a0e14", "#8a1a24", "#5a0e14"], { yon: "h" })
    parda(c, "#7a121c", "#3a0608")
    c.add(`<rect x="0" y="520" width="400" height="80" fill="#3a2010"/><path d="M0 520 H400" stroke="#c8902e" stroke-width="4"/>`)
    maska(c, 213, 300, 1.6, "#f4e8c8", "#3a0608")
    c.add(`<g fill="#e8c060"><circle cx="150" cy="430" r="7"/><circle cx="276" cy="430" r="7"/></g>`)
    c.add(`<rect x="160" y="410" width="106" height="70" rx="4" fill="#f4ecd8"/><path d="M160 410 L213 448 L266 410" fill="none" stroke="#8a1a24" stroke-width="3"/><circle cx="213" cy="452" r="9" fill="#8a1a24"/>`)
    return { t: "top", r: ["#f8e0a0", "#e8c060", "#f8e0a0"] }
  },

  "taras-bulba"(c) {
    fon(c, ["#f8e4a8", "#e8b860", "#c8783a"])
    quyosh(c, 300, 220, 56, "#fff0c0")
    c.add(`<path d="M0 470 Q100 430 200 450 Q300 470 400 440 V600 H0 Z" fill="#a8783a"/><path d="M0 500 Q120 470 240 490 Q330 504 400 486 V600 H0 Z" fill="#7a5420"/>`)
    for (let i = 0; i < 40; i++) c.add(`<path d="M${c.rnd() * 400} ${480 + c.rnd() * 110} l-3 -18 M${c.rnd() * 400} ${480 + c.rnd() * 110} l3 -16" stroke="#5a3a14" stroke-width="1.5"/>`)
    otliq(c, 150, 470, 1.5, "#2a1408", { yugur: true })
    c.add(`<path d="M150 360 Q130 330 120 300" stroke="#2a1408" stroke-width="4" fill="none"/><path d="M150 380 L196 300" stroke="#c8c0b0" stroke-width="3"/>`)
    otliq(c, 300, 480, 0.9, "#3a1e0c")
    return { t: "top", r: ["#4a1e0a", "#7a3a14", "#fff4d8"], parda: "#2a1408" }
  },

  "olik-jonlar"(c) {
    fon(c, ["#cfd0c0", "#a8a898", "#6a6a5e"])
    bulut(c, 100, 150, 1.3, "#e8e8dc", 0.6)
    yol(c, "M150 600 Q190 520 213 470 Q230 440 260 430 L270 432 Q244 444 232 476 Q214 524 230 600 Z", "#e8e0c8", 0.6)
    tepalik(c, 440, 12, "#5a5a48")
    yer(c, 470, "#4a4a3a")
    arava(c, 220, 470, 1.4, "#1e1a14")
    c.add(`<g fill="#e8e4d8" opacity=".55">${[[70, 300], [110, 260], [330, 280], [360, 330], [80, 360]].map(([x, y]) => `<path d="M${x} ${y} q0 -26 18 -26 q18 0 18 26 v20 l-6 -6 l-6 6 l-6 -6 l-6 6 l-6 -6 l-6 6 Z"/><circle cx="${x + 12}" cy="${y - 10}" r="2.4" fill="#2a2a24"/><circle cx="${x + 24}" cy="${y - 10}" r="2.4" fill="#2a2a24"/>`).join("")}</g>`)
    return { t: "top", r: ["#2a2a24", "#5a5a48", "#f4f0e4"], parda: "#1e1a14" }
  },

  "otalar-va-bolalar"(c) {
    fon(c, ["#e8f0d0", "#c8d8a0", "#8aa860"])
    quyosh(c, 90, 150, 34, "#fff8d8")
    c.add(`<path d="M220 470 L220 330 L310 280 L400 330 L400 470 Z" fill="#f4ecd8"/><path d="M210 336 L310 276 L410 336" fill="none" stroke="#8a4a2a" stroke-width="10"/><g fill="#5a7a9a">${[240, 290, 340].map((x) => `<rect x="${x}" y="360" width="26" height="36"/>`).join("")}</g>`)
    daraxt(c, 160, 470, 70, "#3a5a2a", "#4a3a22")
    yer(c, 470, "#6a8a40")
    c.add(`<g fill="#2a3a1a"><path d="M60 600 L66 470 Q68 446 88 444 Q108 446 110 470 L116 600 Z"/><circle cx="88" cy="426" r="18"/><path d="M110 470 L130 520" stroke="#2a3a1a" stroke-width="4"/></g>`)
    c.add(`<g fill="#14200c"><path d="M150 600 L158 460 Q160 432 184 428 Q208 432 210 460 L218 600 Z"/><circle cx="184" cy="408" r="20"/><path d="M164 404 Q184 380 204 404 L204 396 Q184 376 164 396 Z"/></g>`)
    return { t: "top", r: ["#2a3a1a", "#5a6a3a", "#f8f4e4"], parda: "#14200c" }
  },

  mumu(c) {
    fon(c, ["#f4d8a8", "#e8a87a", "#a86a6a"])
    quyosh(c, 213, 380, 70, "#fff0c8")
    daryo(c, 400, "#5a6a8a", "#f4d8b8")
    c.add(`<rect x="0" y="400" width="400" height="200" fill="#4a5a7a"/>`)
    tolqin(c, 430, "#6a7a9a", { amp: 4, qadam: 40, op: 0.8 })
    tolqin(c, 480, "#3a4a6a", { amp: 5, qadam: 50, op: 0.8 })
    c.add(`<path d="M120 470 Q213 500 306 470 L290 500 Q213 520 136 500 Z" fill="#2a1e1a"/>`)
    odam(c, 200, 476, 0.85, "#1a1210", {})
    it(c, 250, 474, 0.5, "#f4ecd8", { kichik: true })
    return { t: "top", r: ["#4a1e1e", "#8a4a3a", "#fff4e0"], parda: "#2a1e1a" }
  },

  "oq-tunlar"(c) {
    fon(c, ["#c8d8f0", "#e8e0f0", "#f8e8e0"])
    shahar(c, 380, "#8a90b0", { zich: 1, balandlik: 0.9 })
    c.add(`<rect x="0" y="380" width="400" height="220" fill="#a8b0d0"/>`)
    tolqin(c, 420, "#c8d0e8", { amp: 3, qadam: 30, op: 0.8 })
    tolqin(c, 470, "#8a90b8", { amp: 4, qadam: 40, op: 0.6 })
    kopirik(c, 213, 380, 300, "#4a4a6a")
    c.add(`<rect x="0" y="520" width="400" height="80" fill="#5a5a7a"/><path d="M0 520 H400" stroke="#2a2a44" stroke-width="5"/>${Array.from({ length: 14 }, (_, i) => `<rect x="${i * 30 + 4}" y="490" width="4" height="30" fill="#2a2a44"/>`).join("")}<rect x="0" y="488" width="400" height="5" fill="#2a2a44"/>`)
    odam(c, 170, 520, 0.75, "#2a2a44", {})
    odam(c, 230, 520, 0.7, "#2a2a44", { ayol: true })
    return { t: "top", r: ["#2a2a4a", "#6a6a9a", "#f8f4f8"], parda: "#2a2a44" }
  },

  "jinoyat-va-jazo"(c) {
    fon(c, ["#d8c890", "#a89a5a", "#5a4e2a"])
    c.add(`<g fill="#3a3218"><path d="M0 0 H70 V600 H0 Z"/><path d="M330 0 H400 V600 H330 Z"/></g>`)
    c.add(`<g fill="#5a5030">${Array.from({ length: 10 }, (_, i) => `<path d="M${110 + i * 6} ${560 - i * 40} h${180 - i * 12} v14 h-${180 - i * 12} Z" opacity="${0.5 + i * 0.05}"/>`).join("")}</g>`)
    c.add(`<path d="M150 600 L170 420 Q174 390 200 386 Q226 390 230 420 L250 600 Z" fill="#14120a"/><circle cx="200" cy="364" r="22" fill="#14120a"/><path d="M174 360 Q200 330 226 360 L230 352 Q200 320 170 352 Z" fill="#14120a"/>`)
    c.add(`<g transform="rotate(-30 280 470)"><rect x="276" y="400" width="8" height="120" fill="#5a3a1a"/><path d="M270 400 Q260 384 284 380 L310 384 L304 404 Z" fill="#8a8a8a"/></g>`)
    nur(c, 213, 120, 120, "#fff4c8", 0.5)
    return { t: "top", r: ["#1e1a0a", "#5a4e2a", "#f4ecd0"], parda: "#14120a" }
  },

  "kavkaz-asiri"(c) {
    fon(c, ["#a8d0f0", "#e8f0f4", "#f4e8d0"])
    toglar(c, 400, [[60, 240], [150, 280], [240, 210], [330, 270], [390, 240]], "#6a7a9a", "#ffffff")
    tepalik(c, 440, 14, "#8a7a4a")
    tog_ovul(c, 440, "#5a4a2a")
    yer(c, 460, "#6a5a30")
    c.add(`<path d="M150 600 V500 Q213 470 276 500 V600 Z" fill="#2a2014"/><path d="M160 498 Q213 474 266 498" stroke="#4a3a24" stroke-width="5" fill="none"/>`)
    panjara(c, 213, 540, 90, 60, "#1a140a")
    odam(c, 320, 560, 0.6, "#b8323a", { ayol: true, bola: true })
    return { t: "top", r: ["#1e2a3a", "#4a5a7a", "#1e2a3a"] }
  },

  "hoji-murod"(c) {
    fon(c, ["#f0d8b0", "#d8a070", "#8a4a3a"])
    toglar(c, 420, [[70, 270], [160, 300], [250, 250], [340, 290]], "#6a3a3a", "#f4e8e0")
    c.add(`<g fill="#d83a3a">${Array.from({ length: 12 }, (_, i) => `<g transform="translate(${30 + i * 32 + (i % 2) * 8} ${520 + (i % 3) * 20})"><circle r="9"/><circle r="3" fill="#1a0a0a"/></g>`).join("")}</g>`)
    c.add(`<path d="M0 470 Q200 440 400 470 V600 H0 Z" fill="#5a3a24" opacity=".85"/>`)
    otliq(c, 213, 480, 1.6, "#1a0c08")
    c.add(`<path d="M250 340 Q256 300 244 286" stroke="#1a0c08" stroke-width="6" fill="none"/>`)
    return { t: "top", r: ["#3a1410", "#7a3a2a", "#f8ecd8"], parda: "#1a0c08" }
  },

  "aqldan-balo"(c) {
    fon(c, ["#1a2a4a", "#2a3e6a"])
    c.add(`<g fill="#3a4e7a" opacity=".6">${Array.from({ length: 5 }, (_, i) => `<rect x="${20 + i * 80}" y="80" width="40" height="400" rx="20"/>`).join("")}</g>`)
    shamdon(c, 213, 230, 1.1, "#c8a04a", "#f8d880")
    c.add(`<rect x="0" y="470" width="400" height="130" fill="#14203a"/><path d="M0 470 H400" stroke="#c8a04a" stroke-width="3"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 50} 470 L${i * 50 + 25} 600" stroke="#2a3a5a" stroke-width="2"/>`).join("")}`)
    odam(c, 120, 480, 0.7, "#0a1020", {})
    odam(c, 160, 480, 0.66, "#0a1020", { ayol: true })
    odam(c, 290, 480, 0.78, "#0a1020", {})
    c.add(`<path d="M290 360 L330 330" stroke="#0a1020" stroke-width="5"/>`)
    return { t: "bottom", r: ["#f8e0a0", "#c8a04a", "#f8e0a0"], parda: "#0a1020" }
  },

  kashtanka(c) {
    fon(c, ["#f8d8c8", "#f0b8a0", "#c87a6a"])
    sirkGumbaz(c, 213, 450, 340, 280, "#c83a3a", "#f4ecd8")
    c.add(`<g fill="#f4c84a">${Array.from({ length: 9 }, (_, i) => `<circle cx="${60 + i * 36}" cy="${170 + Math.sin(i) * 14}" r="4"/>`).join("")}</g>`)
    yer(c, 450, "#8a3a2a")
    c.add(`<ellipse cx="213" cy="520" rx="150" ry="34" fill="#c8a060"/><ellipse cx="213" cy="516" rx="130" ry="26" fill="#e8c880"/>`)
    it(c, 213, 520, 1.1, "#a85a24")
    shlyapa(c, 290, 448, 0.35, "#2a1a3a", "#c83a3a")
    return { t: "top", r: ["#5a1414", "#a83a2a", "#fff4e0"] }
  },

  "gilofdagi-odam"(c) {
    fon(c, ["#5a6070", "#8a8a90", "#b8b0a0"])
    c.add(`<g opacity=".4">${Array.from({ length: 60 }, () => `<path d="M${c.rnd() * 400} ${c.rnd() * 600} l-6 18" stroke="#e8eef4" stroke-width="1.5"/>`).join("")}</g>`)
    gilof(c, 213, 340, 220, 360, "#3a3228", "#5a4e3e")
    c.add(`<g fill="#14100c"><path d="M170 500 L176 340 Q178 310 213 306 Q248 310 250 340 L256 500 Z"/><circle cx="213" cy="282" r="24"/><rect x="186" y="244" width="54" height="18" rx="3"/><rect x="178" y="258" width="70" height="7"/><circle cx="203" cy="284" r="6" fill="none" stroke="#c8c0b0" stroke-width="2"/><circle cx="223" cy="284" r="6" fill="none" stroke="#c8c0b0" stroke-width="2"/><path d="M196 300 H230 V316 H196 Z" fill="#3a3228"/></g>`)
    soyabon(c, 300, 300, 0.9, "#14100c")
    yer(c, 520, "#2a2620")
    return { t: "top", r: ["#f4f0e4", "#c8c0b0", "#f4f0e4"], parda: "#14100c" }
  },
}
