"use client"

// O'qish oynasidagi xatcho'p va iqtiboslar uchun umumiy holat: panel va "Iqtibos" tugmasi bir-biridan xabardor bo'ladi.

import { useEffect, useSyncExternalStore } from "react"

import type { Belgi, BelgiTur } from "@/lib/belgilar-shared"

export type BelgiHolat = { yuklandi: boolean; user: boolean; belgilar: Belgi[] }

const BOSH: BelgiHolat = { yuklandi: false, user: false, belgilar: [] }
const holatlar = new Map<string, BelgiHolat>()
const yuklanmoqda = new Map<string, Promise<void>>()
const tinglovchilar = new Set<() => void>()

/** Kitob belgilarini yangilaydi va barcha tinglovchi komponentlarga xabar beradi */
function ozgartir(bookId: string, h: BelgiHolat) {
  holatlar.set(bookId, h)
  tinglovchilar.forEach((f) => f())
}

const tartibla = (a: Belgi, b: Belgi) => a.bob - b.bob || a.blok - b.blok || a.t - b.t

/** Kitob belgilarini serverdan bir marta yuklaydi (keyingi chaqiruvlar shu so'rovni kutadi) */
function yukla(bookId: string): Promise<void> {
  let p = yuklanmoqda.get(bookId)
  if (!p) {
    p = fetch(`/api/belgilar?kitob=${encodeURIComponent(bookId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { user?: boolean; belgilar?: Belgi[] } | null) =>
        ozgartir(bookId, { yuklandi: true, user: Boolean(d?.user), belgilar: (d?.belgilar ?? []).sort(tartibla) })
      )
      .catch(() => ozgartir(bookId, { ...BOSH, yuklandi: true }))
    yuklanmoqda.set(bookId, p)
  }
  return p
}

/** React hook: kitobning xatcho'p va iqtiboslari (o'zgarsa komponent qayta chiziladi) */
export function useBelgilar(bookId: string): BelgiHolat {
  useEffect(() => {
    void yukla(bookId)
  }, [bookId])
  return useSyncExternalStore(
    (f) => {
      tinglovchilar.add(f)
      return () => tinglovchilar.delete(f)
    },
    () => holatlar.get(bookId) ?? BOSH,
    () => BOSH
  )
}

export type SaqlashNatijasi = { ok: true; belgi: Belgi } | { ok: false; error: string; kirish?: boolean }

/** Yangi xatcho'p yoki iqtibosni serverga saqlaydi va ro'yxatga qo'shadi */
export async function belgiSaqla(bookId: string, b: { tur: BelgiTur; bob: number; blok: number; matn: string }): Promise<SaqlashNatijasi> {
  try {
    const r = await fetch("/api/belgilar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookId, ...b }),
    })
    const d = (await r.json().catch(() => null)) as { belgi?: Belgi; error?: string; reason?: string } | null
    if (!r.ok || !d?.belgi) return { ok: false, error: d?.error ?? "Saqlab bo'lmadi.", kirish: d?.reason === "kirish" }
    const h = holatlar.get(bookId) ?? { ...BOSH, yuklandi: true, user: true }
    const belgi = d.belgi
    if (!h.belgilar.some((x) => x.id === belgi.id)) ozgartir(bookId, { ...h, user: true, belgilar: [...h.belgilar, belgi].sort(tartibla) })
    return { ok: true, belgi }
  } catch {
    return { ok: false, error: "Server bilan aloqa yo'q. Internetni tekshiring." }
  }
}

/** Belgini o'chiradi: ro'yxatdan darhol olib tashlanadi, server xato bersa — qaytariladi */
export async function belgiOchir(bookId: string, id: number): Promise<boolean> {
  const h = holatlar.get(bookId)
  if (h) ozgartir(bookId, { ...h, belgilar: h.belgilar.filter((x) => x.id !== id) }) // darhol yo'qolsin
  try {
    const r = await fetch(`/api/belgilar/${id}`, { method: "DELETE" })
    if (r.ok) return true
  } catch {
    /* pastda qaytariladi */
  }
  if (h) ozgartir(bookId, h) // o'chmadi — qaytaramiz
  return false
}

/* ---------- Matndagi xatboshilar ---------- */

const XATBOSHI = "article.oqish-matn p[data-blok]"

/** Ekranning yuqorisidagi birinchi ko'rinib turgan xatboshi */
export function korinibTurganXatboshi(): { blok: number; matn: string } | null {
  const tepa = (document.querySelector("#oqish-ildiz > header")?.getBoundingClientRect().bottom ?? 56) + 8
  for (const p of document.querySelectorAll<HTMLElement>(XATBOSHI)) {
    if (p.getBoundingClientRect().bottom > tepa) return { blok: Number(p.dataset.blok), matn: p.textContent ?? "" }
  }
  return null
}

/** Xatboshiga aylantirib, bir lahza yoritib ko'rsatadi */
export function xatboshigaOt(blok: number) {
  const p = document.querySelector<HTMLElement>(`article.oqish-matn p[data-blok="${blok}"]`)
  if (!p) return
  p.scrollIntoView({ block: "start", behavior: "instant" })
  p.classList.remove("belgi-yonish")
  void p.offsetWidth // animatsiyani qayta boshlash
  p.classList.add("belgi-yonish")
  setTimeout(() => p.classList.remove("belgi-yonish"), 2600)
}
