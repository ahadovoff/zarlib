// Kitob matni turlari (content/kitoblar/{id}.json formati). Mijoz ham, server ham ishlatadi.

export type BlokTuri = "p" | "s" | "c"
export type Blok = { t: BlokTuri; x: string }
export type Bob = { sarlavha: string; bloklar: Blok[]; izohlar?: string[] }
export type KitobMatni = { id: string; manbaSahifalar?: number; boblar: Bob[] }
