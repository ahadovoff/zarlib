"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"
import { Info } from "lucide-react"

import { Logo as BrandLogo } from "@/components/logo"
import { useT } from "@/components/til-provider"
import { SplitField } from "@/components/ui/split-field"
import { safeNextPath } from "@/lib/library-shared"

const COPY = {
  title: "ZARLIB ga kirish",
  description: "Zar kabi qimmatli kitoblar, bir joyda.",
  email: "Elektron pochta",
  password: "Parol",
  forgot: "Parolni unutdingizmi?",
  submit: "Kirish",
  checking: "Tekshirilmoqda",
  missingEmail: "Elektron pochtani kiriting.",
  missingPassword: "Parolni kiriting.",
  wrongPassword: "Pochta yoki parol noto'g'ri.",
  codeTitle: "Ikki bosqichli tasdiqlash",
  codeDescription: "Pochtangizga yuborilgan 6 xonali kodni kiriting.",
  code: "Tasdiqlash kodi",
  resend: "Kodni qayta yuborish",
  resent: "Kod yuborildi",
  verify: "Tasdiqlash",
  verifying: "Tekshirilmoqda",
  incomplete: "Kodni to'liq kiriting.",
  wrongCode: "Kod mos kelmadi. Qayta urinib ko'ring.",
  accepted: "Kod qabul qilindi.",
  verified: "Tasdiqlandi",
  opening: "Kirilmoqda",
  back: "Parolga qaytish",
}

type ApiResult = { ok: boolean; status: number; data: { error?: string; reason?: string; retryAfter?: number } | null }

/** API'ga JSON yuboradi. Tarmoq xatosi ham "ok: false" deb hisoblanadi. */
async function post(url: string, body?: unknown): Promise<ApiResult> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    return { ok: res.ok, status: res.status, data: await res.json().catch(() => null) }
  } catch {
    return { ok: false, status: 0, data: { error: "Server bilan aloqa yo'q. Internetni tekshiring." } }
  }
}

/** Kirish formasi: email va parol; xatolar va bloklangan holat uchun xabarlar */
export function LoginForm() {
  const params = useSearchParams()
  const router = useRouter()
  const email = params.get("email") ?? ""
  const keyin = safeNextPath(params.get("keyin"))
  // Karta ostidagi qo'shimcha xabar (SplitField faqat "to'g'ri/noto'g'ri" ni biladi)
  const [notice, setNotice] = useState("")
  const t = useT()
  const copy = useMemo(
    () => Object.fromEntries(Object.entries(COPY).map(([k, v]) => [k, t(v)])) as typeof COPY,
    [t]
  )

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4">
      <SplitField
        key={email}
        glass
        length={6}
        defaultEmail={email}
        logo={<BrandLogo />}
        copy={copy}
        className="w-full"
        // 1-qadam: parol serverda bcrypt bilan tekshiriladi, to'g'ri bo'lsa pochtaga kod ketadi.
        onPassword={async (login) => {
          setNotice("")
          const res = await post("/api/auth/login", login)
          if (!res.ok && res.status !== 401) setNotice(t(res.data?.error ?? "Xatolik yuz berdi. Keyinroq urinib ko'ring."))
          return res.ok
        }}
        // 2-qadam: kod serverda tekshiriladi, to'g'ri bo'lsa sessiya cookie'si beriladi.
        onCode={async (code) => {
          setNotice("")
          const res = await post("/api/auth/verify", { code })
          if (!res.ok && res.data?.reason && res.data.reason !== "wrong") {
            setNotice(`${t(res.data.error ?? "Kod bekor qilindi.")} ${t("“Parolga qaytish” tugmasini bosing.")}`)
          }
          return res.ok
        }}
        onResend={() => {
          setNotice("")
          void post("/api/auth/resend").then((res) => {
            if (!res.ok) setNotice(t(res.data?.error ?? "Kodni qayta yuborib bo'lmadi."))
          })
        }}
        onForgot={() => router.push(email ? `/parolni-tiklash?email=${encodeURIComponent(email)}` : "/parolni-tiklash")}
        // To'liq yangilash bilan o'tamiz — menyu va saqlangan kitoblar yangi sessiya bilan chiziladi.
        onDone={() => window.location.assign(keyin)}
        footer={
          <span>
            {t("Hisobingiz yo'qmi?")}{" "}
            <Link href="/royxatdan-otish" className="font-medium text-zar underline-offset-4 hover:underline">
              {t("Ro'yxatdan o'ting")}
            </Link>
          </span>
        }
      />
      <p
        role="status"
        aria-live="polite"
        className={`flex min-h-10 items-start gap-2 rounded-xl px-3 py-2 text-sm transition-opacity ${notice ? "border bg-card/80 opacity-100 backdrop-blur" : "opacity-0"}`}
      >
        {notice && <Info className="mt-0.5 size-4 shrink-0 text-zar" aria-hidden="true" />}
        {notice}
      </p>
    </div>
  )
}
