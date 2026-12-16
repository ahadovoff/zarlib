// Kitob matnini EPUB 3 fayliga aylantirish (telefon, planshet va elektron kitob o'qigichlar uchun).
// EPUB — ichida XHTML sahifalar bo'lgan ZIP arxiv. Eski o'qigichlar uchun toc.ncx ham qo'shiladi.

import type { KitobMatni } from "@/lib/matn-turlari"
import { htmlToText, sanitizeHtml } from "@/lib/sanitize"
import { zipYarat, type ZipFayl } from "@/lib/zip"

export type EpubKitob = {
  id: string
  nomi: string
  muallif: string
  til?: string
  tavsif?: string
  /** Kitob oxiridagi "Manba va litsenziya" qatorlari */
  manba?: string[]
}

const xmlEsc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/** Yopilmagan / noto'g'ri tartibda yopilgan teglarni tuzatadi (XHTML qat'iy bo'lishi kerak) */
function muvozanatla(html: string): string {
  const stek: string[] = []
  const out = html.replace(/<(\/?)([a-z]+)\b[^>]*>/g, (teg, yopuvchi: string, nom: string) => {
    if (nom === "br") return teg
    if (!yopuvchi) {
      stek.push(nom)
      return teg
    }
    const i = stek.lastIndexOf(nom)
    if (i < 0) return "" // ochilmagan tegning yopilishi — tashlanadi
    // Oradagi ochiq qolgan teglarni avval yopamiz
    const yopiladi = stek.splice(i)
    return yopiladi.reverse().map((t) => `</${t}>`).join("")
  })
  return out + stek.reverse().map((t) => `</${t}>`).join("")
}

/** Tozalangan HTML (b, i, em, strong, br, sup, sub, a, span) -> to'g'ri XHTML */
function xhtml(html: string): string {
  return muvozanatla(sanitizeHtml(html))
    .replace(/<br>/g, "<br/>")
    .replace(/&nbsp;/g, "&#160;")
    .replace(/&(?!(?:#\d+|#x[0-9a-f]+|amp|lt|gt|quot|apos);)/gi, "&amp;")
    .replace(/ target="_blank" rel="[^"]*"/g, "")
}

const sahifa = (sarlavha: string, body: string) => `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="uz" xml:lang="uz">
<head><meta charset="utf-8"/><title>${xmlEsc(sarlavha)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body>
${body}
</body>
</html>`

const CSS = `body { font-family: serif; line-height: 1.6; margin: 0 4%; }
h1 { text-align: center; font-size: 1.5em; margin: 2em 0 1.4em; page-break-after: avoid; }
p { text-indent: 1.4em; margin: 0 0 0.35em; text-align: justify; }
p.s { text-indent: 0; margin: 0.9em 0 0.9em 2em; text-align: left; font-style: italic; }
p.c { text-indent: 0; text-align: center; margin: 1em 0; }
.muqova { text-align: center; margin-top: 30%; }
.muqova .nom { font-size: 2em; font-weight: bold; text-indent: 0; text-align: center; margin-bottom: 0.6em; }
.muqova .muallif { font-size: 1.2em; text-indent: 0; text-align: center; }
.muqova .zarlib { margin-top: 4em; font-size: 0.85em; letter-spacing: 0.2em; text-indent: 0; text-align: center; color: #9c7a3a; }
.izohlar { margin-top: 2.5em; border-top: 1px solid #999; padding-top: 0.8em; font-size: 0.85em; }
.izohlar p { text-indent: 0; }
.manba p { text-indent: 0; text-align: left; }
nav ol { list-style: none; padding-left: 0; }
nav li { margin: 0.4em 0; }`

/** Kitobni EPUB elektron kitob fayliga aylantiradi (telefon va e-reader'lar uchun) */
export function toEpub(kitob: EpubKitob, matn: KitobMatni): Uint8Array<ArrayBuffer> {
  const bobNomi = (i: number) => `bob-${String(i + 1).padStart(3, "0")}.xhtml`
  const sarlavhalar = matn.boblar.map((b, i) => htmlToText(b.sarlavha).trim() || `${i + 1}-bob`)
  const uid = `urn:zarlib:${kitob.id}`
  const vaqt = new Date().toISOString().replace(/\.\d+Z$/, "Z")
  const til = kitob.til?.toLowerCase().startsWith("rus") ? "ru" : "uz"

  const fayllar: ZipFayl[] = [
    { nom: "mimetype", data: "application/epub+zip", siqilmasin: true },
    {
      nom: "META-INF/container.xml",
      data: `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`,
    },
    { nom: "OEBPS/style.css", data: CSS },
    {
      nom: "OEBPS/muqova.xhtml",
      data: sahifa(
        kitob.nomi,
        `<section class="muqova" epub:type="titlepage">
<p class="nom">${xmlEsc(kitob.nomi)}</p>
<p class="muallif">${xmlEsc(kitob.muallif)}</p>
<p class="zarlib">ZARLIB</p>
</section>`
      ),
    },
  ]

  matn.boblar.forEach((bob, i) => {
    const bloklar = bob.bloklar
      .map((b) => {
        const cls = b.t === "s" ? ' class="s"' : b.t === "c" ? ' class="c"' : ""
        const ichki = b.t === "s" ? xhtml(b.x).replace(/\n/g, "<br/>") : xhtml(b.x)
        return `<p${cls}>${ichki}</p>`
      })
      .join("\n")
    const izohlar = bob.izohlar?.length
      ? `<section class="izohlar" epub:type="footnotes">\n${bob.izohlar.map((z, k) => `<p>${k + 1}. ${xhtml(z)}</p>`).join("\n")}\n</section>`
      : ""
    fayllar.push({
      nom: `OEBPS/${bobNomi(i)}`,
      data: sahifa(sarlavhalar[i], `<section epub:type="chapter">\n<h1>${xhtml(bob.sarlavha)}</h1>\n${bloklar}\n${izohlar}\n</section>`),
    })
  })

  const manbaBor = Boolean(kitob.manba?.length)
  if (manbaBor) {
    fayllar.push({
      nom: "OEBPS/manba.xhtml",
      data: sahifa(
        "Manba va litsenziya",
        `<section class="manba"><h1>Manba va litsenziya</h1>\n${kitob.manba!.map((q) => `<p>${xmlEsc(q)}</p>`).join("\n")}\n<p>Ushbu nusxa ZARLIB elektron kutubxonasi tomonidan tayyorlandi.</p></section>`
      ),
    })
  }

  const navBandlar = sarlavhalar.map((s, i) => `<li><a href="${bobNomi(i)}">${xmlEsc(s)}</a></li>`).join("\n")
  fayllar.push({
    nom: "OEBPS/nav.xhtml",
    data: sahifa("Mundarija", `<nav epub:type="toc" id="toc"><h1>Mundarija</h1><ol>\n${navBandlar}\n</ol></nav>`),
  })

  const ncxBandlar = sarlavhalar
    .map(
      (s, i) =>
        `<navPoint id="n${i + 1}" playOrder="${i + 1}"><navLabel><text>${xmlEsc(s)}</text></navLabel><content src="${bobNomi(i)}"/></navPoint>`
    )
    .join("\n")
  fayllar.push({
    nom: "OEBPS/toc.ncx",
    data: `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
<head><meta name="dtb:uid" content="${uid}"/></head>
<docTitle><text>${xmlEsc(kitob.nomi)}</text></docTitle>
<navMap>
${ncxBandlar}
</navMap>
</ncx>`,
  })

  const manifest = [
    `<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`,
    `<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`,
    `<item id="css" href="style.css" media-type="text/css"/>`,
    `<item id="muqova" href="muqova.xhtml" media-type="application/xhtml+xml"/>`,
    ...matn.boblar.map((_, i) => `<item id="b${i + 1}" href="${bobNomi(i)}" media-type="application/xhtml+xml"/>`),
    ...(manbaBor ? [`<item id="manba" href="manba.xhtml" media-type="application/xhtml+xml"/>`] : []),
  ].join("\n    ")
  const spine = [
    `<itemref idref="muqova"/>`,
    `<itemref idref="nav"/>`,
    ...matn.boblar.map((_, i) => `<itemref idref="b${i + 1}"/>`),
    ...(manbaBor ? [`<itemref idref="manba"/>`] : []),
  ].join("\n    ")

  fayllar.push({
    nom: "OEBPS/content.opf",
    data: `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="${til}">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">${uid}</dc:identifier>
    <dc:title>${xmlEsc(kitob.nomi)}</dc:title>
    <dc:creator>${xmlEsc(kitob.muallif)}</dc:creator>
    <dc:language>${til}</dc:language>
    <dc:publisher>ZARLIB</dc:publisher>
    ${kitob.tavsif ? `<dc:description>${xmlEsc(kitob.tavsif)}</dc:description>` : ""}
    <meta property="dcterms:modified">${vaqt}</meta>
  </metadata>
  <manifest>
    ${manifest}
  </manifest>
  <spine toc="ncx">
    ${spine}
  </spine>
</package>`,
  })

  return zipYarat(fayllar)
}
