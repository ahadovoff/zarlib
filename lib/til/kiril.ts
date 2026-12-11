// O'zbek lotin yozuvini kirill yozuviga o'giradi (serverda ham, brauzerda ham ishlaydi).
// Qoidalar: oʻ → ў, gʻ → ғ, sh → ш, ch → ч, yo/yu/ya/ye → ё/ю/я/е, so'z boshida va unlidan keyin e → э,
// tutuq belgisi (ʼ) → ъ. Havolalar, pochta manzillari, {o'rinbosarlar} va brend nomlari o'zgarmaydi.

const APOSTROF = "'ʻʼ‘’`"

/** Shu so'zlar lotinda qoladi (brend, fayl turlari, klaviatura tugmalari) */
const SAQLANADI = new Set([
  "ZARLIB", "ZAR", "LIB", "EPUB", "PDF", "TXT", "Gmail", "Google", "Esc", "Enter", "Tab", "Ctrl", "Shift",
  "AI", "ID", "Unsplash", "OpenAI", "Claude", "Turso", "Vercel", "GitHub", "Next.js", "SMTP", "URL", "Wikipedia",
])

const BIR: Record<string, string> = {
  a: "а", b: "б", d: "д", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к", l: "л", m: "м", n: "н",
  o: "о", p: "п", q: "қ", r: "р", s: "с", t: "т", u: "у", v: "в", x: "х", y: "й", z: "з", c: "с", w: "в",
}

const IKKI: Record<string, string> = { sh: "ш", ch: "ч", yo: "ё", yu: "ю", ya: "я", ye: "е" }

const UNLI = new Set("aeiouAEIOU")
const harfmi = (c: string | undefined) => !!c && /[A-Za-z]/.test(c)

const katta = (asl: string, natija: string) => (asl !== asl.toLowerCase() ? natija.toUpperCase() : natija)

/** Bitta so'z (yoki matn bo'lagi) — himoyalanmagan qism */
function ogirQism(s: string): string {
  let out = ""
  let i = 0
  while (i < s.length) {
    const c = s[i]
    const kichik = c.toLowerCase()
    const keyingi = s[i + 1]

    // oʻ, gʻ
    if ((kichik === "o" || kichik === "g") && keyingi && APOSTROF.includes(keyingi)) {
      out += katta(c, kichik === "o" ? "ў" : "ғ")
      i += 2
      continue
    }
    // sh, ch, yo, yu, ya, ye (lekin "yo'" — й + ў)
    const juft = (kichik + (keyingi ?? "")).toLowerCase()
    if (IKKI[juft] && !(juft === "yo" && s[i + 2] && APOSTROF.includes(s[i + 2]))) {
      out += katta(c, IKKI[juft])
      i += 2
      continue
    }
    if (kichik === "e") {
      // So'z boshida yoki unlidan keyin — э, aks holda е
      const oldingi = s[i - 1]
      const boshi = !harfmi(oldingi) || UNLI.has(oldingi)
      out += katta(c, boshi ? "э" : "е")
      i += 1
      continue
    }
    if (APOSTROF.includes(c) && harfmi(s[i - 1]) && harfmi(keyingi)) {
      out += "ъ" // tutuq belgisi: ma'no → маъно
      i += 1
      continue
    }
    const b = BIR[kichik]
    out += b ? katta(c, b) : c
    i += 1
  }
  return out
}

// Himoyalanadigan bo'laklar: {o'rinbosar}, havola, pochta, HTML teg va belgi (&amp;), alohida so'zlar
const HIMOYA = /(\{[a-zA-Z0-9_]+\}|https?:\/\/\S+|[\w.+-]+@[\w-]+\.[\w.]+|<[^>]*>|&[a-z#0-9]+;)/g

/** Lotin matnni kirillga o'giradi */
export function kiril(matn: string): string {
  if (!matn) return matn
  return matn
    .split(HIMOYA)
    .map((q, i) => {
      if (i % 2 === 1) return q // himoyalangan bo'lak
      return q.replace(/[A-Za-z][A-Za-z'ʻʼ‘’`]*/g, (soz) => {
        // Oxirida qolgan apostrof (masalan qo'shtirnoq) so'zga tegishli emas
        const m = soz.match(/^(.*?)(['ʻʼ‘’`]*)$/)!
        const tana = m[1]
        // o'/g' oxirida bo'lishi mumkin: "bo'", "tog'"
        const oxiri = m[2]
        if (SAQLANADI.has(tana)) return soz
        if (oxiri && /[oOgG]$/.test(tana)) return ogirQism(tana + oxiri[0]) + oxiri.slice(1)
        return ogirQism(tana) + oxiri
      })
    })
    .join("")
}
