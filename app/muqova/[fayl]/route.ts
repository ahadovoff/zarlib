import { MUQOVA_MIME, muqovaniOqi } from "@/lib/muqova-fayl"

/**
 * Admin yuklagan muqovalarni berish: /muqova/{kitob-id}-{tasodifiy}.{jpg|png|webp|svg}
 * Fayl nomi har yuklashda yangi bo'lgani uchun uzoq keshlash xavfsiz.
 */
export async function GET(_request: Request, ctx: RouteContext<"/muqova/[fayl]">) {
  const { fayl } = await ctx.params
  const f = await muqovaniOqi(fayl)
  if (!f) return new Response("Topilmadi", { status: 404 })

  const headers = new Headers({
    "Content-Type": MUQOVA_MIME[f.tur],
    "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  })
  // SVG to'g'ridan-to'g'ri ochilsa ham ichida hech narsa ishga tushmasin
  if (f.tur === "svg") headers.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox")
  return new Response(new Uint8Array(f.bytes), { headers })
}
