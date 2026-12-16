import type { Metadata } from "next"
import { Suspense } from "react"

import { AuthShell } from "@/components/auth-shell"
import { tOl } from "@/lib/til/server"

import { ResetForm } from "./reset-form"

/** Sahifa sarlavhasi va tavsifi (brauzer oynasi va qidiruv tizimlari uchun) */
export async function generateMetadata(): Promise<Metadata> {
  const t = await tOl()
  return { title: t("Parolni tiklash"), description: t("ZARLIB hisobingiz parolini tiklang."), robots: { index: false, follow: false } }
}

/** Parolni tiklash sahifasi */
export default function ParolniTiklashPage() {
  return (
    <AuthShell>
      {/* Forma manzildagi ?email= ni o'qiydi, shuning uchun Suspense ichida turadi. */}
      <Suspense fallback={<div className="h-[420px] w-full max-w-sm rounded-3xl border bg-card/40" />}>
        <ResetForm />
      </Suspense>
    </AuthShell>
  )
}
