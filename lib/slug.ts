// Kitob nomidan manzil uchun id yasash (mijozda ham, serverda ham ishlaydi).
// "Oʻtkan kunlar" -> "otkan-kunlar", "Gʻazallar" -> "gazallar", "Qurʼon" -> "quron".

/** O'zbek kirill harflari -> lotin */
const KIRILL: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y",
  к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f",
  х: "x", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya",
  ў: "o", қ: "q", ғ: "g", ҳ: "h",
}

export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const ID_MAX = 80

/** Matnni manzilga yaroqli id ga aylantiradi: "O'tkan kunlar" → "otkan-kunlar" */
export function slugify(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[а-яёўқғҳ]/g, (ch) => KIRILL[ch] ?? "")
    // oʻ, gʻ va tutuq belgisi (ʼ) — barcha ko'rinishlari olib tashlanadi: o' -> o, g' -> g
    .replace(/['ʻʼ‘’`´]/g, "")
    // qolgan lotin diakritikalari (é -> e)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, ID_MAX)
    .replace(/-+$/g, "")
}

/** Band bo'lsa oxiriga -2, -3 ... qo'shadi */
export function uniqueId(base: string, taken: (id: string) => boolean): string {
  const root = base || "kitob"
  if (!taken(root)) return root
  for (let n = 2; ; n++) {
    const suffix = `-${n}`
    const candidate = root.slice(0, ID_MAX - suffix.length).replace(/-+$/, "") + suffix
    if (!taken(candidate)) return candidate
  }
}
