import type { Metadata } from "next"
import { Suspense } from "react"

import { AuthShell } from "@/components/auth-shell"
import { Intro } from "@/components/intro"

import { LoginForm } from "./login-form"

export const metadata: Metadata = {
  title: "Kirish",
  description: "ZARLIB hisobingizga kiring.",
}

export default function KirishPage() {
  return (
    <AuthShell>
      {/* Kirish videosi: kirmagan foydalanuvchi bosh sahifa o'rniga shu yerga keladi (varaqda bir marta) */}
      <Intro />
      {/* Forma manzildagi ?email= va ?keyin= ni o'qiydi, shuning uchun Suspense ichida turadi. */}
      <Suspense fallback={<div className="h-[560px] w-full max-w-sm rounded-3xl border bg-card/40" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  )
}
