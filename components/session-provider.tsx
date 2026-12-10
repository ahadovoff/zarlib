"use client"

import { createContext, use, useCallback, useMemo, useState } from "react"

import { EMPTY_SESSION, type SavedStatus, type SessionInfo } from "@/lib/library-shared"

type Ctx = {
  promise: Promise<SessionInfo>
  /** Server Action'dan keyin mahalliy o'zgarishlar (kitob id -> holat yoki null = olib tashlangan) */
  overrides: Record<string, SavedStatus | null>
  setLocalStatus: (bookId: string, status: SavedStatus | null) => void
}

const SessionContext = createContext<Ctx | null>(null)
const EMPTY_PROMISE = Promise.resolve(EMPTY_SESSION)

/**
 * Server sessiya ma'lumotini kutmasdan Promise sifatida beradi — sahifa statik qoladi,
 * foydalanuvchi ma'lumoti esa <Suspense> ichidagi komponentlarga keyinroq oqib keladi.
 */
export function SessionProvider({
  sessionPromise,
  children,
}: {
  sessionPromise: Promise<SessionInfo>
  children: React.ReactNode
}) {
  const [overrides, setOverrides] = useState<Record<string, SavedStatus | null>>({})
  const setLocalStatus = useCallback((bookId: string, status: SavedStatus | null) => {
    setOverrides((prev) => ({ ...prev, [bookId]: status }))
  }, [])
  const value = useMemo(
    () => ({ promise: sessionPromise, overrides, setLocalStatus }),
    [sessionPromise, overrides, setLocalStatus]
  )
  return <SessionContext value={value}>{children}</SessionContext>
}

/** Joriy foydalanuvchi va saqlangan kitoblar. Suspense ichida chaqiring. */
export function useSession() {
  const ctx = use(SessionContext)
  const info = use(ctx?.promise ?? EMPTY_PROMISE)
  const overrides = ctx?.overrides
  const saved = useMemo(() => {
    if (!overrides || Object.keys(overrides).length === 0) return info.saved
    const merged = { ...info.saved }
    for (const [id, status] of Object.entries(overrides)) {
      if (status) merged[id] = status
      else delete merged[id]
    }
    return merged
  }, [info.saved, overrides])

  return {
    user: info.user,
    saved,
    progress: info.progress ?? {},
    ai: info.ai ?? false,
    setLocalStatus: ctx?.setLocalStatus ?? (() => {}),
  }
}
