// Kichik ZIP yozuvchi (faqat serverda) — EPUB yaratish uchun.
// Qo'shimcha paket kerak emas: siqish node:zlib (deflate-raw) bilan.

import { deflateRawSync } from "node:zlib"

const CRC_JADVAL = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

/** Fayl tekshiruv summasi (CRC-32) — ZIP/EPUB fayl formati talab qiladi */
function crc32(b: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < b.length; i++) c = CRC_JADVAL[(c ^ b[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export type ZipFayl = { nom: string; data: Uint8Array | string; siqilmasin?: boolean }

/** Fayllarni ZIP arxivga yig'adi. `siqilmasin` — masalan, EPUB dagi "mimetype" (birinchi va siqilmagan bo'lishi shart). */
export function zipYarat(fayllar: ZipFayl[]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder()
  const qismlar: Uint8Array[] = []
  const markaziy: Uint8Array[] = []
  let siljish = 0

  for (const f of fayllar) {
    const nom = enc.encode(f.nom)
    const xom = typeof f.data === "string" ? enc.encode(f.data) : f.data
    const crc = crc32(xom)
    const siqilgan = f.siqilmasin ? xom : new Uint8Array(deflateRawSync(xom, { level: 9 }))
    const usul = f.siqilmasin ? 0 : 8

    const lh = new DataView(new ArrayBuffer(30))
    lh.setUint32(0, 0x04034b50, true)
    lh.setUint16(4, 20, true)
    lh.setUint16(6, 0x0800, true) // UTF-8 nomlar
    lh.setUint16(8, usul, true)
    lh.setUint16(10, 0, true)
    lh.setUint16(12, 0x21, true) // 1980-01-01
    lh.setUint32(14, crc, true)
    lh.setUint32(18, siqilgan.length, true)
    lh.setUint32(22, xom.length, true)
    lh.setUint16(26, nom.length, true)
    lh.setUint16(28, 0, true)
    qismlar.push(new Uint8Array(lh.buffer), nom, siqilgan)

    const ch = new DataView(new ArrayBuffer(46))
    ch.setUint32(0, 0x02014b50, true)
    ch.setUint16(4, 20, true)
    ch.setUint16(6, 20, true)
    ch.setUint16(8, 0x0800, true)
    ch.setUint16(10, usul, true)
    ch.setUint16(12, 0, true)
    ch.setUint16(14, 0x21, true)
    ch.setUint32(16, crc, true)
    ch.setUint32(20, siqilgan.length, true)
    ch.setUint32(24, xom.length, true)
    ch.setUint16(28, nom.length, true)
    ch.setUint32(42, siljish, true)
    markaziy.push(new Uint8Array(ch.buffer), nom)

    siljish += 30 + nom.length + siqilgan.length
  }

  const mHajm = markaziy.reduce((n, b) => n + b.length, 0)
  const oxiri = new DataView(new ArrayBuffer(22))
  oxiri.setUint32(0, 0x06054b50, true)
  oxiri.setUint16(8, fayllar.length, true)
  oxiri.setUint16(10, fayllar.length, true)
  oxiri.setUint32(12, mHajm, true)
  oxiri.setUint32(16, siljish, true)

  const hammasi = [...qismlar, ...markaziy, new Uint8Array(oxiri.buffer)]
  const out = new Uint8Array(hammasi.reduce((n, b) => n + b.length, 0))
  let p = 0
  for (const b of hammasi) {
    out.set(b, p)
    p += b.length
  }
  return out
}
