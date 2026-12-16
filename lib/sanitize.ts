// Kitob matnidagi HTML ni xavfsiz qilish — oq ro'yxat (whitelist) usuli.
// Faqat ruxsat etilgan teglar qoladi; boshqa barcha teglar (<script>, <img>, <iframe> ...)
// olib tashlanadi, atributlardan esa faqat xavfsizlari (class, http(s)/# havolalar) o'tadi.
// `on...=` hodisa atributlari, style, javascript: havolalari hech qachon o'tmaydi.

const ALLOWED_TAGS = new Set(["b", "i", "em", "strong", "br", "sup", "sub", "a", "span"])
const VOID_TAGS = new Set(["br"])

const TAG_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g

const escapeText = (s: string) => s.replace(/</g, "&lt;").replace(/>/g, "&gt;")
const escapeAttr = (s: string) =>
  s.replace(/&(?!(?:[a-z]+|#\d+|#x[0-9a-f]+);)/gi, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** HTML teg ichidan atribut qiymatini o'qiydi */
function readAttr(attrs: string, name: string): string | undefined {
  const m = attrs.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i"))
  return m ? (m[1] ?? m[2] ?? m[3]) : undefined
}

/** Faqat ruxsat etilgan HTML teglarni qoldiradi (xavfli kod kirib qolmasin) */
function safeTag(closing: boolean, rawTag: string, attrs: string): string {
  const tag = rawTag.toLowerCase()
  if (!ALLOWED_TAGS.has(tag)) return ""
  if (closing) return VOID_TAGS.has(tag) ? "" : `</${tag}>`
  if (tag === "br") return "<br>"

  let out = `<${tag}`
  const cls = readAttr(attrs, "class")
  if (cls && /^[a-z0-9 _-]{1,60}$/i.test(cls)) out += ` class="${cls}"`

  if (tag === "a") {
    const href = readAttr(attrs, "href")?.trim()
    if (href && /^#[\w-]{1,80}$/.test(href)) out += ` href="${escapeAttr(href)}"`
    else if (href && /^https?:\/\//i.test(href)) out += ` href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer nofollow"`
  }
  return out + ">"
}

/** HTML qatorini xavfsiz qiladi. Teglar orasidagi matndagi `<` `>` belgilar ekranlanadi. */
export function sanitizeHtml(html: string): string {
  let out = ""
  let last = 0
  for (const m of html.matchAll(TAG_RE)) {
    out += escapeText(html.slice(last, m.index))
    out += safeTag(m[1] === "/", m[2], m[3] ?? "")
    last = m.index + m[0].length
  }
  return out + escapeText(html.slice(last))
}

/** HTML ni oddiy matnga aylantiradi (TXT yuklab olish va meta tavsiflar uchun) */
export function htmlToText(html: string): string {
  return String(html)
    .replace(/<sup class="fn">(\d+)<\/sup>/g, "[$1]")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
}
