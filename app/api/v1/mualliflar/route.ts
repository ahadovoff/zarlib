import { apiJson, apiOptions } from "@/lib/api-v1"
import { getAllBooks } from "@/lib/kitoblar"

/** GET /api/v1/mualliflar — barcha mualliflar va har birining kitoblari soni (alifbo tartibida) */
export async function GET() {
  const sonlar = new Map<string, number>()
  for (const b of await getAllBooks()) sonlar.set(b.muallif, (sonlar.get(b.muallif) ?? 0) + 1)
  const mualliflar = [...sonlar].map(([ism, kitoblar]) => ({ ism, kitoblar })).sort((a, b) => a.ism.localeCompare(b.ism, "uz"))
  return apiJson({ jami: mualliflar.length, mualliflar })
}

/** Brauzerning oldindan so'rovi (CORS) */
export const OPTIONS = apiOptions
