import type { Metadata } from "next"
import { Suspense } from "react"

import { AuthShell } from "@/components/auth-shell"
import { Intro } from "@/components/intro"
import { tOl } from "@/lib/til/server"

import { LoginForm } from "./login-form"

/** Sahifa sarlavhasi va tavsifi (brauzer oynasi va qidiruv tizimlari uchun) */
export async function generateMetadata(): Promise<Metadata> {
  const t = await tOl()
  return { title: t("Kirish"), description: t("ZARLIB hisobingizga kiring.") }
}

/** Kirish sahifasi (kirish videosi va kirish formasi) */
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
