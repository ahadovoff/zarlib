// AI: brauzer va server uchun umumiy narsalar (kalitlar yoki server kodi YO'Q).

/** Foydalanuvchi yozgan matn chegarasi (belgi) */
export const AI_MATN_MAX = 2000

/** Suhbat tarixidan modelga yuboriladigan oxirgi xabarlar soni */
export const AI_TARIX_MAX = 10

/**
 * Oqim o'rtasida xato bo'lsa, server matn oxiriga shu belgidan keyin o'zbekcha xabar yozadi.
 * (Oddiy matnda uchramaydigan belgi.)
 */
export const AI_XATO_BELGI = "\u0000XATO:"

export type AiXabar = { role: "user" | "assistant"; content: string }

/** Javobdagi kitob belgisi: [[kitob-id]] */
export const KITOB_BELGI_RE = /\[\[([a-z0-9]+(?:-[a-z0-9]+)*)\]\]/g

/** "Kitob haqida so'rang" javobi oxiridagi manba belgisi: [[boblar: 1, 3]] */
export const BOBLAR_BELGI_RE = /\[\[\s*boblar\s*:\s*([0-9,\s]*)\]\]\s*$/i
