// Server komponentlari uchun joriy til. Til manzilning ildiz segmentidan ([til]) olinadi:
// proxy.ts har bir sahifa so'rovini cookie'dagi tilga qarab /uz/..., /kr/... yoki /ru/... ga ichkaridan
// yo'naltiradi (brauzerdagi manzil o'zgarmaydi). Route Handler'larda root-params ishlamaydi —
// u yerda tilCookie() dan foydalaning.

import { til as tilParam } from "next/root-params"

import { STANDART_TIL, tarjimon, tilmi, type T, type Til } from "@/lib/til"

/** Joriy sahifaning tili (manzildagi [til] qismidan) */
export async function tilOl(): Promise<Til> {
  const t = await tilParam()
  return tilmi(t) ? t : STANDART_TIL
}

/** Joriy tilga mos tarjima funksiyasi t("...") */
export async function tOl(): Promise<T> {
  return tarjimon(await tilOl())
}
