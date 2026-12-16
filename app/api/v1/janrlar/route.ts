import { apiJson, apiOptions } from "@/lib/api-v1"
import { getJanrSonlari } from "@/lib/kitoblar"

/** GET /api/v1/janrlar — janrlar va har biridagi kitoblar soni (ko'pidan ozga) */
export async function GET() {
  const janrlar = Object.entries(await getJanrSonlari())
    .map(([nomi, kitoblar]) => ({ nomi, kitoblar }))
    .sort((a, b) => b.kitoblar - a.kitoblar)
  return apiJson({ jami: janrlar.length, janrlar })
}

/** Brauzerning oldindan so'rovi (CORS) */
export const OPTIONS = apiOptions
