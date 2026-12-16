// Barcha AI chaqiruvlari shu yerda (faqat serverda!): provayderni tanlash, oqim (streaming),
// xatolarni ushlash, kunlik limit va xarajat hisobi.
//
// Provayder: ANTHROPIC_API_KEY bo'lsa — Anthropic (ustun), aks holda OPENAI_API_KEY bo'lsa — OpenAI.
// Ikkalasi ham bo'lmasa AI o'chiq: tugmalar ko'rinmaydi, API yo'llari 503 qaytaradi.
// Kalitlar faqat process.env dan o'qiladi va hech qachon javobga, logga yoki brauzerga chiqmaydi.

import Anthropic from "@anthropic-ai/sdk"
import OpenAI from "openai"

import { AI_XATO_BELGI, type AiXabar } from "@/lib/ai-shared"
import { aiModel, aiProvider, kunlikLimit, type AiProvider } from "@/lib/ai-config"
import { bajar, qator, qatorlar, tranzaksiya } from "@/lib/db"

export { aiModel, aiProvider, aiYoqilgan, kunlikLimit, type AiProvider } from "@/lib/ai-config"

export type AiTur = "yordamchi" | "kitob" | "mazmun" | "tushuntir" | "bob" | "admin-tavsif"

/* ---------- Kunlik limit va hisob ---------- */

/** Toshkent vaqti bo'yicha bugungi sana (YYYY-MM-DD) */
export function bugungiKun(now = Date.now()) {
  return new Date(now + 5 * 3600_000).toISOString().slice(0, 10)
}

/** Bugun ishlatilgan so'rovlar (xato bilan tugaganlari hisobga olinmaydi) */
export async function bugungiSoni(userId: number): Promise<number> {
  const r = await qator<{ n: number }>(
    "SELECT COUNT(*) AS n FROM ai_usage WHERE user_id = ? AND kun = ? AND holat != 'xato'",
    [userId, bugungiKun()]
  )
  return r?.n ?? 0
}

/**
 * Limitni tekshiradi va so'rovni darhol yozib qo'yadi — bitta yozish tranzaksiyasida (bir vaqtda
 * yuborilgan so'rovlar limitni aylanib o'ta olmasin). Limit tugagan bo'lsa — null.
 */
export async function sorovniBoshla(userId: number, tur: AiTur, provider: AiProvider): Promise<number | null> {
  return tranzaksiya(async (tx) => {
    const r = await qator<{ n: number }>(
      "SELECT COUNT(*) AS n FROM ai_usage WHERE user_id = ? AND kun = ? AND holat != 'xato'",
      [userId, bugungiKun()],
      tx
    )
    if ((r?.n ?? 0) >= kunlikLimit()) return null
    const ins = await bajar(
      "INSERT INTO ai_usage (user_id, tur, kun, created_at, provider, model) VALUES (?, ?, ?, ?, ?, ?)",
      [userId, tur, bugungiKun(), Date.now(), provider, aiModel(provider)],
      tx
    )
    return ins.lastId
  })
}

/** So'rov tugagach holati va sarflangan tokenlarni bazaga yozadi */
async function sorovniYakunla(id: number, holat: "ok" | "xato", usage: Usage) {
  try {
    await bajar("UPDATE ai_usage SET holat = ?, input_tokens = ?, output_tokens = ? WHERE id = ?", [
      holat,
      usage.input,
      usage.output,
      id,
    ])
  } catch (err) {
    console.error("[zarlib] AI hisobini yozib bo'lmadi:", err)
  }
}

/* ---------- Xatolar ---------- */

/** Foydalanuvchiga ko'rsatiladigan xabar bilan xato. Tafsilot faqat server logida. */
export class AiXato extends Error {
  constructor(
    public readonly foydalanuvchiga: string,
    public readonly status = 502
  ) {
    super(foydalanuvchiga)
  }
}

/** Kalitlar tasodifan xabarga tushib qolsa ham logga chiqmasin */
function kalitsiz(text: string) {
  return text.replace(/sk-[A-Za-z0-9_\-*]{4,}/g, "sk-***")
}

/** AI xizmati xatosini foydalanuvchi tushunadigan o'zbekcha xabarga aylantiradi (tafsilot faqat logga) */
function xatoniOgir(err: unknown, provider: AiProvider): AiXato {
  if (err instanceof AiXato) return err
  const status =
    err instanceof Anthropic.APIError || err instanceof OpenAI.APIError ? (err.status as number | undefined) : undefined
  const nom = err instanceof Error ? err.name : "Xato"
  const xabar = err instanceof Error ? err.message : String(err)
  console.error(`[zarlib] AI xatosi (${provider}, ${aiModel(provider)}): ${nom}${status ? ` ${status}` : ""} — ${kalitsiz(xabar).slice(0, 500)}`)

  if (err instanceof Anthropic.APIConnectionError || err instanceof OpenAI.APIConnectionError) {
    return new AiXato("AI xizmatiga ulanib bo'lmadi. Internet aloqasini tekshirib, birozdan keyin qayta urinib ko'ring.", 503)
  }
  if (status === 401 || status === 403) {
    return new AiXato("AI xizmati sozlanmagan yoki kalit noto'g'ri. Sayt egasiga xabar bering.", 503)
  }
  if (status === 404) return new AiXato("AI modeli topilmadi. Sayt egasiga xabar bering.", 503)
  if (status === 429) {
    return new AiXato("AI xizmati hozir band yoki hisobdagi limit tugagan. Birozdan keyin qayta urinib ko'ring.", 503)
  }
  if (status === 400) return new AiXato("So'rovni AI qabul qilmadi. Savolni qisqartirib, qayta urinib ko'ring.", 400)
  if (err instanceof Error && err.name === "AbortError") return new AiXato("So'rov to'xtatildi.", 499)
  return new AiXato("AI javob bera olmadi. Birozdan keyin qayta urinib ko'ring.", 502)
}

/* ---------- Model chaqiruvi ---------- */

type Usage = { input: number; output: number }
type ChaqiruvOpts = { system: string; messages: AiXabar[]; maxTokens: number; signal?: AbortSignal }

let anthropic: Anthropic | undefined
let openai: OpenAI | undefined

/** Matn bo'laklarini birma-bir qaytaradi; tugagach `usage` to'ldiriladi. */
async function* oqim(provider: AiProvider, o: ChaqiruvOpts, usage: Usage): AsyncGenerator<string> {
  const model = aiModel(provider)
  if (provider === "anthropic") {
    anthropic ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 60_000 })
    const stream = await anthropic.messages.create(
      { model, max_tokens: o.maxTokens, system: o.system, messages: o.messages, stream: true },
      { signal: o.signal }
    )
    for await (const e of stream) {
      if (e.type === "message_start") usage.input = e.message.usage.input_tokens ?? 0
      else if (e.type === "message_delta") {
        usage.output = e.usage.output_tokens ?? usage.output
        if (e.usage.input_tokens) usage.input = e.usage.input_tokens
      } else if (e.type === "content_block_delta" && e.delta.type === "text_delta") yield e.delta.text
    }
    return
  }

  openai ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY, maxRetries: 1, timeout: 60_000 })
  // gpt-5 va o-seriya modellari "o'ylash" tokenlarini ham shu chegaradan sarflaydi — ularga qisqa o'ylash va zaxira beramiz
  const reasoning = /^(gpt-5|gpt-6|o\d)/.test(model)
  const stream = await openai.responses.create(
    {
      model,
      instructions: o.system,
      input: o.messages.map((m) => ({ role: m.role, content: m.content })),
      max_output_tokens: reasoning ? o.maxTokens + 1500 : o.maxTokens,
      ...(reasoning ? { reasoning: { effort: "low" as const } } : {}),
      store: false, // suhbatlar OpenAI tomonida saqlanmasin
      stream: true,
    },
    { signal: o.signal }
  )
  for await (const e of stream) {
    if (e.type === "response.output_text.delta") yield e.delta
    else if (e.type === "response.completed" || e.type === "response.incomplete") {
      usage.input = e.response.usage?.input_tokens ?? 0
      usage.output = e.response.usage?.output_tokens ?? 0
    } else if (e.type === "response.failed") {
      throw new Error(`response.failed: ${e.response.error?.message ?? "noma'lum"}`)
    } else if (e.type === "error") {
      throw new Error(`stream error: ${e.message}`)
    }
  }
}

type SorovOpts = ChaqiruvOpts & {
  userId: number
  tur: AiTur
  /** Javob to'liq tugagach chaqiriladi (masalan, keshga yozish uchun) */
  onDone?: (text: string) => void | Promise<void>
  headers?: Record<string, string>
}

/** Limitni tekshirib, so'rovni ro'yxatga oladi. Limit tugagan bo'lsa — tayyor 429 javobi. */
async function boshla(userId: number, tur: AiTur): Promise<{ provider: AiProvider; id: number } | Response> {
  const provider = aiProvider()
  if (!provider) return aiOchiqEmas()
  const id = await sorovniBoshla(userId, tur, provider)
  if (id === null) {
    return Response.json({ error: "Bugungi limit tugadi, ertaga qaytib keling.", reason: "limit" }, { status: 429 })
  }
  return { provider, id }
}

/**
 * AI javobini so'z-so'z oqim qilib qaytaradi (text/plain). Limit tekshiriladi va hisob yuritiladi.
 * Oqim boshlanishidan oldingi xato — JSON javob (status bilan); o'rtadagi xato — matn oxirida
 * AI_XATO_BELGI + o'zbekcha xabar.
 */
export async function aiOqimJavobi(o: SorovOpts): Promise<Response> {
  const b = await boshla(o.userId, o.tur)
  if (b instanceof Response) return b
  const { provider, id } = b
  const usage: Usage = { input: 0, output: 0 }
  const gen = oqim(provider, o, usage)

  // Birinchi bo'lakni kutamiz: kalit noto'g'ri bo'lsa, oqim boshlanmasdan oddiy xato javobi qaytadi
  let birinchi: IteratorResult<string>
  try {
    birinchi = await gen.next()
  } catch (err) {
    const x = xatoniOgir(err, provider)
    await sorovniYakunla(id, "xato", usage)
    return Response.json({ error: x.foydalanuvchiga }, { status: x.status })
  }

  const enc = new TextEncoder()
  let text = ""
  let yopildi = false
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      // Foydalanuvchi oqim o'rtasida chiqib ketsa, yozish xato bermasin
      const yoz = (s: string) => {
        if (yopildi) return
        try {
          controller.enqueue(enc.encode(s))
        } catch {
          yopildi = true
        }
      }
      try {
        if (!birinchi.done) {
          text += birinchi.value
          yoz(birinchi.value)
          for await (const chunk of gen) {
            text += chunk
            yoz(chunk)
          }
        }
        await sorovniYakunla(id, "ok", usage)
        try {
          await o.onDone?.(text)
        } catch (err) {
          console.error("[zarlib] AI javobini saqlab bo'lmadi:", err)
        }
      } catch (err) {
        const x = xatoniOgir(err, provider)
        await sorovniYakunla(id, text ? "ok" : "xato", usage)
        yoz(AI_XATO_BELGI + x.foydalanuvchiga)
      }
      if (!yopildi) {
        try {
          controller.close()
        } catch {
          /* allaqachon yopilgan */
        }
      }
    },
    async cancel() {
      yopildi = true
      // Foydalanuvchi sahifani yopdi — modeldan oqimni ham to'xtatamiz
      await gen.return(undefined).catch(() => {})
      await sorovniYakunla(id, text ? "ok" : "xato", usage)
    },
  })

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
      ...o.headers,
    },
  })
}

/** Oqimsiz chaqiruv: to'liq matnni qaytaradi (masalan, admin uchun tavsif qoralamasi). */
export async function aiMatn(o: Omit<SorovOpts, "onDone" | "headers">): Promise<{ ok: true; text: string } | { ok: false; response: Response }> {
  const b = await boshla(o.userId, o.tur)
  if (b instanceof Response) return { ok: false, response: b }
  const usage: Usage = { input: 0, output: 0 }
  let text = ""
  try {
    for await (const chunk of oqim(b.provider, o, usage)) text += chunk
    await sorovniYakunla(b.id, "ok", usage)
    return { ok: true, text }
  } catch (err) {
    const x = xatoniOgir(err, b.provider)
    await sorovniYakunla(b.id, "xato", usage)
    return { ok: false, response: Response.json({ error: x.foydalanuvchiga }, { status: x.status }) }
  }
}

/* ---------- API yo'llari uchun tayyor javoblar ---------- */

/** AI o'chiq bo'lganda qaytariladigan javob (503) */
export function aiOchiqEmas() {
  return Response.json({ error: "AI yordamchi hozircha ishlamayapti.", reason: "ochiq-emas" }, { status: 503 })
}

/** Foydalanuvchi kirmagan bo'lsa qaytariladigan javob (401) */
export function kirishKerak() {
  return Response.json({ error: "Yordamchidan foydalanish uchun kiring.", reason: "kirish" }, { status: 401 })
}

/* ---------- Admin statistikasi ---------- */

/** Admin uchun AI statistikasi: bugungi va oylik so'rovlar, tokenlar va xatolar */
export async function aiStatistika() {
  const kun = bugungiKun()
  const oy = kun.slice(0, 7)
  const q = async (where: string, arg: string) =>
    (await qator<{ n: number; inp: number; outp: number }>(
      `SELECT COUNT(*) AS n, COALESCE(SUM(input_tokens), 0) AS inp, COALESCE(SUM(output_tokens), 0) AS outp
       FROM ai_usage WHERE ${where} AND holat != 'xato'`,
      [arg]
    ))!
  const [b, o, x] = await Promise.all([
    q("kun = ?", kun),
    q("substr(kun, 1, 7) = ?", oy),
    qatorlar<{ n: number }>("SELECT COUNT(*) AS n FROM ai_usage WHERE kun = ? AND holat = 'xato'", [kun]),
  ])
  const provider = aiProvider()
  return {
    yoqilgan: provider !== null,
    provider,
    model: provider ? aiModel(provider) : null,
    limit: kunlikLimit(),
    bugun: { sorovlar: b.n, tokenlar: b.inp + b.outp, kirish: b.inp, chiqish: b.outp },
    oy: { sorovlar: o.n, tokenlar: o.inp + o.outp, kirish: o.inp, chiqish: o.outp },
    bugunXato: x[0]?.n ?? 0,
  }
}
