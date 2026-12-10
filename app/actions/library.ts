"use server"

import { revalidatePath } from "next/cache"

import { getBook } from "@/lib/kitoblar"
import { removeSaved, setSavedStatus } from "@/lib/library"
import { isSavedStatus, type SavedStatus } from "@/lib/library-shared"
import { getCurrentUser } from "@/lib/session"

export type SaveResult = { ok: true; status: SavedStatus | null } | { ok: false; error: "login" | "invalid" }

/**
 * Kitob holatini saqlaydi (`status` = null bo'lsa — kutubxonadan olib tashlaydi).
 * Sessiya shu yerning o'zida qayta tekshiriladi — mijozga ishonilmaydi.
 */
export async function saveBookStatus(bookId: string, status: SavedStatus | null): Promise<SaveResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "login" }
  if (typeof bookId !== "string" || !(await getBook(bookId))) return { ok: false, error: "invalid" }
  if (status !== null && !isSavedStatus(status)) return { ok: false, error: "invalid" }

  if (status === null) await removeSaved(user.id, bookId)
  else await setSavedStatus(user.id, bookId, status)

  // "Mening kutubxonam" sahifasining eski nusxasi brauzer keshida qolmasin
  revalidatePath("/mening-kutubxonam")
  return { ok: true, status }
}
