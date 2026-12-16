// AI sozlamalari (faqat serverda, SDK'larsiz — sessiya va sahifalar ham yengil ishlatishi uchun).
// ANTHROPIC_API_KEY bo'lsa — Anthropic (ustun), aks holda OPENAI_API_KEY bo'lsa — OpenAI, ikkalasi ham bo'lmasa — o'chiq.

export type AiProvider = "anthropic" | "openai"

const STANDART_MODEL: Record<AiProvider, string> = {
  anthropic: "claude-haiku-5-5", // tez va arzon
  openai: "gpt-5.4-mini", // arzon kichik model
}

/** Qaysi AI xizmati ishlatiladi: Anthropic (ustun), OpenAI yoki hech biri (kalit bo'lmasa) */
export function aiProvider(): AiProvider | null {
  if (process.env.ANTHROPIC_API_KEY?.trim()) return "anthropic"
  if (process.env.OPENAI_API_KEY?.trim()) return "openai"
  return null
}

/** AI yoqilganmi (kamida bitta kalit bor) */
export function aiYoqilgan(): boolean {
  return aiProvider() !== null
}

/** AI_MODEL bilan almashtirsa bo'ladi */
export function aiModel(provider: AiProvider): string {
  return process.env.AI_MODEL?.trim() || STANDART_MODEL[provider]
}

/** Bir foydalanuvchiga kunlik so'rovlar soni (AI_DAILY_LIMIT, standart 30) */
export function kunlikLimit(): number {
  const n = Number.parseInt(process.env.AI_DAILY_LIMIT ?? "", 10)
  return Number.isFinite(n) && n > 0 ? n : 30
}
