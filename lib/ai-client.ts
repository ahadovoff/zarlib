// AI oqimini brauzerda o'qish (kalitlar yo'q — faqat o'z serverimizga so'rov).

import { AI_XATO_BELGI } from "@/lib/ai-shared"

export type AiNatija =
  { ok: true; text: string; headers: Headers } | { ok: false; error: string; reason?: string; status: number; text: string }

/**
 * POST so'rov yuboradi va javobni bo'laklab o'qiydi. `onText` — har safar hozirgacha kelgan to'liq matn.
 * Xato (JSON javob yoki oqim o'rtasidagi xato belgisi) — ok: false va o'zbekcha xabar.
 */
export async function aiOqim(url: string, body: unknown, onText: (text: string) => void, signal?: AbortSignal): Promise<AiNatija> {
  let res: Response
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return { ok: false, error: "", reason: "toxtatildi", status: 0, text: "" }
    return { ok: false, error: "Server bilan aloqa yo'q. Internetni tekshiring.", status: 0, text: "" }
  }

  if (!res.ok || !res.body) {
    const data = (await res.json().catch(() => null)) as { error?: string; reason?: string } | null
    return {
      ok: false,
      error: data?.error ?? "Xatolik yuz berdi. Birozdan keyin qayta urinib ko'ring.",
      reason: data?.reason,
      status: res.status,
      text: "",
    }
  }

  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let text = ""
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      text += dec.decode(value, { stream: true })
      const i = text.indexOf(AI_XATO_BELGI)
      onText(i >= 0 ? text.slice(0, i) : text)
    }
    text += dec.decode()
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return { ok: false, error: "", reason: "toxtatildi", status: 0, text }
    return { ok: false, error: "Aloqa uzilib qoldi. Qayta urinib ko'ring.", status: 0, text }
  }

  const i = text.indexOf(AI_XATO_BELGI)
  if (i >= 0) {
    return { ok: false, error: text.slice(i + AI_XATO_BELGI.length), status: 200, text: text.slice(0, i) }
  }
  return { ok: true, text, headers: res.headers }
}

export type AiHolat = { ai: boolean; user: boolean; qolgan: number | null }
let holatVada: Promise<AiHolat> | null = null

/** /api/ai/holat — sahifa ochilganda bir marta so'raladi (bir nechta komponent baham ko'radi) */
export function aiHolati(): Promise<AiHolat> {
  holatVada ??= fetch("/api/ai/holat")
    .then((r) => (r.ok ? r.json() : null))
    .then((h: AiHolat | null) => h ?? { ai: false, user: false, qolgan: null })
    .catch(() => ({ ai: false, user: false, qolgan: null }))
  return holatVada
}
