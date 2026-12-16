// Adminlar ro'yxati: .env.local dagi ADMIN_EMAILS (vergul bilan ajratilgan pochtalar).
// Faqat serverda o'qiladi (NEXT_PUBLIC_ emas) — brauzerga hech qachon yuborilmaydi.

/** Adminlar emaillari ro'yxati (ADMIN_EMAILS sozlamasidan) */
export function adminEmails(): Set<string> {
  return new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.includes("@"))
  )
}

/** Email admin ekanini tekshiradi */
export function isAdminEmail(email: string | null | undefined): boolean {
  return Boolean(email) && adminEmails().has(email!.trim().toLowerCase())
}
