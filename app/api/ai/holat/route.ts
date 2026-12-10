import { connection } from "next/server"

import { aiYoqilgan, kunlikLimit } from "@/lib/ai-config"
import { bugungiSoni } from "@/lib/ai"
import { getCurrentUser } from "@/lib/session"

/** GET /api/ai/holat — AI yoqilganmi va foydalanuvchi kirganmi (o'qish oynasi uchun). Kalit haqida hech narsa qaytarmaydi. */
export async function GET() {
  await connection() // har so'rovda hisoblansin (build paytida statik bo'lib qolmasin)
  const ai = aiYoqilgan()
  const user = ai ? await getCurrentUser() : null
  return Response.json(
    { ai, user: Boolean(user), qolgan: user ? Math.max(0, kunlikLimit() - (await bugungiSoni(user.id))) : null },
    { headers: { "Cache-Control": "no-store" } }
  )
}
