import type { Metadata } from "next"

import { AuthShell } from "@/components/auth-shell"

import { RegisterForm } from "./register-form"

export const metadata: Metadata = {
  title: "Ro'yxatdan o'tish",
  description: "ZARLIB da bepul hisob oching va sevimli kitoblaringizni saqlang.",
}

export default function RoyxatdanOtishPage() {
  return (
    <AuthShell>
      <RegisterForm />
    </AuthShell>
  )
}
