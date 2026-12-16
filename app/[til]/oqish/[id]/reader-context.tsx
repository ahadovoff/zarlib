"use client"

import { createContext, use, useMemo, useState } from "react"

type ReaderState = {
  /** Joriy bob (1 dan), bob yuklanmaguncha 0 */
  bob: number
  jami: number
  /** Butun kitob bo'yicha o'qilgan foiz (0..100) */
  umumiy: number
}

type Ctx = ReaderState & {
  setChapter: (bob: number, jami: number) => void
  setUmumiy: (n: number) => void
}

const ReaderContext = createContext<Ctx | null>(null)

/** O'qish oynasining umumiy holati (joriy bob va o'qilgan foiz) — ichidagi barcha komponentlarga beriladi */
export function ReaderProvider({ jami, children }: { jami: number; children: React.ReactNode }) {
  const [state, setState] = useState<ReaderState>({ bob: 0, jami, umumiy: 0 })
  const value = useMemo<Ctx>(
    () => ({
      ...state,
      setChapter: (bob, jami) => setState((s) => (s.bob === bob && s.jami === jami ? s : { ...s, bob, jami })),
      setUmumiy: (n) => setState((s) => (Math.round(s.umumiy * 10) === Math.round(n * 10) ? s : { ...s, umumiy: n })),
    }),
    [state]
  )
  return <ReaderContext value={value}>{children}</ReaderContext>
}

/** React hook: o'qish oynasining umumiy holatini olish */
export function useReader() {
  const ctx = use(ReaderContext)
  if (!ctx) throw new Error("useReader ReaderProvider ichida ishlatilishi kerak")
  return ctx
}
