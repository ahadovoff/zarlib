// Route Handler va Server Action'lar uchun til (root-params u yerda ishlamaydi): "zarlib-til" cookie'dan.

import { cookies } from "next/headers"

import { STANDART_TIL, TIL_COOKIE, tarjimon, tilmi, type T, type Til } from "@/lib/til"

/** Cookie dagi tanlangan til */
export async function tilCookie(): Promise<Til> {
  const v = (await cookies()).get(TIL_COOKIE)?.value
  return tilmi(v) ? v : STANDART_TIL
}

/** Cookie dagi tilga mos tarjima funksiyasi */
export async function tCookie(): Promise<T> {
  return tarjimon(await tilCookie())
}
