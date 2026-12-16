// O'qish oynasi sozlamalari: localStorage da saqlanadi va o'qish oynasi elementiga
// data-atributlar / CSS o'zgaruvchilar sifatida qo'yiladi (faqat o'qish sahifasiga ta'sir qiladi).

export type Tema = "kun" | "sepiya" | "tun"
export type Shrift = "serif" | "sans"
export type Qator = "1.5" | "1.8" | "2.1"
export type Kenglik = "tor" | "orta" | "keng"

export type ReaderSettings = { size: number; font: Shrift; line: Qator; width: Kenglik; tema: Tema }

export const SETTINGS_KEY = "zarlib-oqish-sozlama"
export const READER_ROOT_ID = "oqish-ildiz"
export const MIN_SIZE = 16
export const MAX_SIZE = 28

export const DEFAULT_SETTINGS: ReaderSettings = { size: 20, font: "serif", line: "1.8", width: "orta", tema: "tun" }

export const WIDTH_VALUE: Record<Kenglik, string> = { tor: "34rem", orta: "42rem", keng: "52rem" }

export const TEMA_LABEL: Record<Tema, string> = { kun: "Kunduzgi", sepiya: "Sepiya", tun: "Tungi" }
export const SHRIFT_LABEL: Record<Shrift, string> = { serif: "Serif", sans: "Sans" }
export const QATOR_LABEL: Record<Qator, string> = { "1.5": "Zich", "1.8": "O'rtacha", "2.1": "Keng" }
export const KENGLIK_LABEL: Record<Kenglik, string> = { tor: "Tor", orta: "O'rta", keng: "Keng" }

/** Qiymat ruxsat etilganlar ichida bo'lsa — o'zi, aks holda standart qiymat */
function pick<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback
}

/** Xotiradagi o'qish sozlamalarini tekshirib, to'g'ri ko'rinishga keltiradi */
export function normalizeSettings(raw: unknown): ReaderSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>
  const size = Number(r.size)
  return {
    size: Number.isFinite(size) ? Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(size))) : DEFAULT_SETTINGS.size,
    font: pick(r.font, ["serif", "sans"] as const, DEFAULT_SETTINGS.font),
    line: pick(r.line, ["1.5", "1.8", "2.1"] as const, DEFAULT_SETTINGS.line),
    width: pick(r.width, ["tor", "orta", "keng"] as const, DEFAULT_SETTINGS.width),
    tema: pick(r.tema, ["kun", "sepiya", "tun"] as const, DEFAULT_SETTINGS.tema),
  }
}

/* ---------- useSyncExternalStore uchun ombor ---------- */

const listeners = new Set<() => void>()
let cachedRaw: string | null | undefined
let cached: ReaderSettings = DEFAULT_SETTINGS

/** Joriy o'qish sozlamalari (brauzer xotirasidan) */
export function getSettings(): ReaderSettings {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(SETTINGS_KEY)
  } catch {}
  if (raw !== cachedRaw) {
    cachedRaw = raw
    try {
      cached = normalizeSettings(raw ? JSON.parse(raw) : null)
    } catch {
      cached = DEFAULT_SETTINGS
    }
  }
  return cached
}

/** Serverda chizishda ishlatiladigan standart sozlamalar */
export const getServerSettings = () => DEFAULT_SETTINGS

/** Sozlamalar o'zgarishiga obuna bo'lish (boshqa oynada o'zgarsa ham) */
export function subscribeSettings(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => e.key === SETTINGS_KEY && listener()
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

/** Sozlamalarni o'zgartiradi, saqlaydi va o'qish oynasiga darhol qo'llaydi */
export function updateSettings(patch: Partial<ReaderSettings>) {
  const next = normalizeSettings({ ...getSettings(), ...patch })
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
  } catch {
    // localStorage yo'q — sozlama faqat shu sahifada qoladi
    cachedRaw = JSON.stringify(next)
    cached = next
  }
  for (const l of listeners) l()
}

/** Sozlamalarni o'qish oynasi elementiga qo'yadi */
export function applySettings(el: HTMLElement, s: ReaderSettings) {
  el.dataset.tema = s.tema
  el.dataset.shrift = s.font
  el.style.setProperty("--r-size", `${s.size}px`)
  el.style.setProperty("--r-line", s.line)
  el.style.setProperty("--r-width", WIDTH_VALUE[s.width])
}

/**
 * Sahifa chizilishidan OLDIN bajariladigan skript (miltillash bo'lmasligi uchun).
 * applySettings + normalizeSettings mantig'ining qisqa nusxasi.
 */
export const SETTINGS_INLINE_SCRIPT = `(function(){var e=document.getElementById(${JSON.stringify(READER_ROOT_ID)});if(!e)return;var s={};try{s=JSON.parse(localStorage.getItem(${JSON.stringify(SETTINGS_KEY)})||"{}")||{}}catch(x){}
function p(v,a,d){return a.indexOf(v)>=0?v:d}var z=Math.round(+s.size);if(!(z>=${MIN_SIZE}&&z<=${MAX_SIZE}))z=${DEFAULT_SETTINGS.size};
var w=${JSON.stringify(WIDTH_VALUE)};e.dataset.tema=p(s.tema,["kun","sepiya","tun"],${JSON.stringify(DEFAULT_SETTINGS.tema)});e.dataset.shrift=p(s.font,["serif","sans"],${JSON.stringify(DEFAULT_SETTINGS.font)});
e.style.setProperty("--r-size",z+"px");e.style.setProperty("--r-line",p(s.line,["1.5","1.8","2.1"],${JSON.stringify(DEFAULT_SETTINGS.line)}));e.style.setProperty("--r-width",w[p(s.width,["tor","orta","keng"],${JSON.stringify(DEFAULT_SETTINGS.width)})])})()`
