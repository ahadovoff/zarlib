/** Ro'yxatdan o'tish qoidalari. Ham brauzerda, ham serverda bir xil ishlatiladi. */

export type RegisterField = "name" | "email" | "password" | "confirm"
export type RegisterValues = Record<RegisterField, string>
export type RegisterProblem = { field: RegisterField; text: string }

/** Ro'yxatdan o'tish ma'lumotlarini tekshiradi: ism, email formati, parol uzunligi va mosligi */
export function checkRegister(values: RegisterValues): RegisterProblem | null {
  const name = values.name.trim()
  const email = values.email.trim()
  if (!name) return { field: "name", text: "Ismingizni kiriting." }
  if (name.length > 80) return { field: "name", text: "Ism juda uzun." }
  if (!email) return { field: "email", text: "Elektron pochtani kiriting." }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { field: "email", text: "Elektron pochta manzili noto'g'ri." }
  if (values.password.length < 8) return { field: "password", text: "Parol kamida 8 ta belgidan iborat bo'lsin." }
  // bcrypt faqat birinchi 72 baytni hisobga oladi, shuning uchun uzunroq parolni qabul qilmaymiz.
  if (new TextEncoder().encode(values.password).length > 72) return { field: "password", text: "Parol juda uzun (ko'pi bilan 72 bayt)." }
  if (values.password !== values.confirm) return { field: "confirm", text: "Parollar mos kelmadi." }
  return null
}

export type RegisterErrors = Partial<Record<RegisterField, string>>

/** Barcha maydonlarni tekshiradi — har bir maydon uchun alohida xato (forma ostida ko'rsatish uchun). */
export function checkRegisterAll(values: RegisterValues): RegisterErrors {
  const errors: RegisterErrors = {}
  const name = values.name.trim()
  const email = values.email.trim()

  if (!name) errors.name = "Ismingizni kiriting."
  else if (name.length > 80) errors.name = "Ism juda uzun (ko'pi bilan 80 belgi)."

  if (!email) errors.email = "Elektron pochtani kiriting."
  else if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.email = "Elektron pochta manzili noto'g'ri."

  return { ...errors, ...checkNewPassword(values.password, values.confirm) }
}

export type PasswordErrors = { password?: string; confirm?: string }

/** Yangi parol qoidalari (ro'yxatdan o'tish va parolni tiklash uchun bir xil) */
export function checkNewPassword(password: string, confirm: string): PasswordErrors {
  const errors: PasswordErrors = {}
  if (!password) errors.password = "Parolni kiriting."
  else if (password.length < 8) errors.password = "Parol kamida 8 ta belgidan iborat bo'lsin."
  // bcrypt faqat birinchi 72 baytni hisobga oladi, shuning uchun uzunroq parolni qabul qilmaymiz.
  else if (new TextEncoder().encode(password).length > 72) errors.password = "Parol juda uzun (ko'pi bilan 72 bayt)."

  if (!confirm) errors.confirm = "Parolni qayta kiriting."
  else if (password !== confirm) errors.confirm = "Parollar mos kelmadi."
  return errors
}

/** Pochta manzili formati (ro'yxatdagi bilan bir xil) */
export function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}
