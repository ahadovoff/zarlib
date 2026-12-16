// Saytning to'liq manzili (metadata, xatlardagi havolalar uchun).
// NEXT_PUBLIC_SITE_URL > Vercel bergan asosiy manzil > mahalliy manzil.

/** Saytning to'liq manzili: sozlamadan, Vercel'dan yoki mahalliy */
export function saytManzili(): string {
  const aniq = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (aniq) return aniq.replace(/\/+$/, "")
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  if (vercel) return `https://${vercel}`
  return "http://localhost:3000"
}
