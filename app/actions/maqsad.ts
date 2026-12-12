"use server"

import { revalidatePath } from "next/cache"

import { joriyYil, setMaqsad } from "@/lib/maqsad"
import { getCurrentUser } from "@/lib/session"

export type MaqsadResult = { ok: true; maqsad: number | null } | { ok: false; error: "login" | "invalid" }

/** Joriy yil uchun o'qish maqsadini saqlaydi (null — maqsadni olib tashlaydi) */
export async function saveMaqsad(maqsad: number | null): Promise<MaqsadResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "login" }
  if (maqsad !== null && (!Number.isInteger(maqsad) || maqsad < 1 || maqsad > 500)) return { ok: false, error: "invalid" }
  await setMaqsad(user.id, joriyYil().yil, maqsad)
  revalidatePath("/mening-kutubxonam")
  return { ok: true, maqsad }
}
