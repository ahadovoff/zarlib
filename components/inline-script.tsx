"use client"

/**
 * Sahifa HTML'i o'qilayotganda darhol bajariladigan skript (chizishdan oldin).
 * Serverda type="text/javascript", brauzerda "text/plain" — React dev rejimidagi
 * "<script> teg" ogohlantirishi chiqmasligi uchun (Next.js "Preventing Flash" qo'llanmasi).
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
