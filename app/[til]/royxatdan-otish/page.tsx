import type { Metadata } from "next"

import { AuthShell } from "@/components/auth-shell"
import { tOl } from "@/lib/til/server"

import { RegisterForm } from "./register-form"

export async function generateMetadata(): Promise<Metadata> {
  const t = await tOl()
  return { title: t("Ro'yxatdan o'tish"), description: t("ZARLIB da bepul hisob oching va sevimli kitoblaringizni saqlang.") }
}

export default function RoyxatdanOtishPage() {
  return (
    <AuthShell>
      <RegisterForm />
    </AuthShell>
  )
}
