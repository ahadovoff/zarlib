"use client"

import { createContext, use, useMemo } from "react"

import { STANDART_TIL, tarjimon, TIL_COOKIE, type T, type Til } from "@/lib/til"

const TilContext = createContext<Til>(STANDART_TIL)

/** Joriy til (root layout serverdan beradi) */
export function TilProvider({ til, children }: { til: Til; children: React.ReactNode }) {
  return <TilContext value={til}>{children}</TilContext>
}

/** React hook: saytning joriy tili (uz, kr yoki ru) */
export function useTil(): Til {
  return use(TilContext)
}

/** Brauzer komponentlari uchun t() */
export function useT(): T {
  const til = use(TilContext)
  return useMemo(() => tarjimon(til), [til])
}

/** Tilni almashtiradi: cookie yoziladi va sahifa yangi tilda qayta yuklanadi */
export function tilniAlmashtir(til: Til) {
  document.cookie = `${TIL_COOKIE}=${til}; path=/; max-age=31536000; samesite=lax`
  try {
    localStorage.setItem(TIL_COOKIE, til)
  } catch {
    /* */
  }
  location.reload()
}
