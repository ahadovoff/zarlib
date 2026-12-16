"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { CheckCircle2, Loader2 } from "lucide-react"

import { Logo as BrandLogo } from "@/components/logo"
import { useT } from "@/components/til-provider"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ParolInput } from "@/components/ui/parol-input"
import { checkNewPassword, isValidEmail, type PasswordErrors } from "@/lib/register-rules"

type Step = "email" | "code" | "password" | "done"
type ApiData = { ok?: boolean; error?: string; reason?: string; retryAfter?: number; email?: string; errors?: Record<string, string> }
type ApiResult = { ok: boolean; status: number; data: ApiData | null }

const RESEND_SECONDS = 60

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

const HEADINGS: Record<Step, { title: string; description: string }> = {
  email: {
    title: "Parolni tiklash",
    description: "Hisobingiz pochtasini kiriting — unga 6 xonali tasdiqlash kodi yuboramiz.",
  },
  code: {
    title: "Kodni kiriting",
    description: "", // pochtaga qarab quyida yoziladi
  },
  password: {
    title: "Yangi parol",
    description: "Yangi parolni o'ylab toping va ikki marta kiriting.",
  },
  done: {
    title: "Parol yangilandi",
    description: "Endi yangi parolingiz bilan kirishingiz mumkin.",
  },
}

const inputClass = "h-12 rounded-xl border-foreground/20 bg-foreground/5 px-4 text-[15px] dark:bg-foreground/5"

/** Parolni tiklash: 1) email kiritish, 2) emailga kelgan kodni kiritish, 3) yangi parol */
export function ResetForm() {
  const params = useSearchParams()
  const [step, setStep] = useState<Step>("email")
  const [email, setEmail] = useState(params.get("email") ?? "")
  const [code, setCode] = useState("")
  const [errors, setErrors] = useState<{ email?: string; code?: string } & PasswordErrors>({})
  const [formError, setFormError] = useState("")
  const [info, setInfo] = useState("")
  const [pending, setPending] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [doneEmail, setDoneEmail] = useState("")
  const t = useT()

  // "Kodni qayta yuborish" uchun teskari sanoq
  useEffect(() => {
    if (cooldown <= 0) return
    const tm = setTimeout(() => setCooldown((s) => s - 1), 1000)
    return () => clearTimeout(tm)
  }, [cooldown])

  const reset = (message: string) => {
    setStep("email")
    setCode("")
    setErrors({})
    setInfo("")
    setFormError(message)
  }

  /** 1-qadam: emailga tasdiqlash kodini yuborishni so'raydi */
  async function requestCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const value = email.trim().toLowerCase()
    if (!value) return setErrors({ email: "Elektron pochtani kiriting." })
    if (!isValidEmail(value)) return setErrors({ email: "Elektron pochta manzili noto'g'ri." })
    setErrors({})
    setFormError("")
    setPending(true)
    const res = await post("/api/auth/reset/request", { email: value })
    setPending(false)
    if (!res.ok) {
      if (res.data?.errors) setErrors(res.data.errors)
      else setFormError(res.data?.error ?? "Xatolik yuz berdi. Keyinroq urinib ko'ring.")
      return
    }
    setEmail(value)
    setCode("")
    setCooldown(RESEND_SECONDS)
    setInfo("")
    setStep("code")
  }

  /** 2-qadam: kiritilgan kodni tekshiradi */
  async function verifyCode(value: string) {
    if (!/^\d{6}$/.test(value)) return setErrors({ code: "Kodni to'liq kiriting (6 ta raqam)." })
    setErrors({})
    setFormError("")
    setPending(true)
    const res = await post("/api/auth/reset/verify", { code: value })
    setPending(false)
    if (res.ok) {
      setInfo("")
      setStep("password")
      return
    }
    if (res.data?.reason && res.data.reason !== "wrong") return reset(res.data.error ?? "Kod bekor qilindi.")
    setCode("")
    setErrors({ code: res.data?.error ?? "Kod mos kelmadi. Qayta urinib ko'ring." })
  }

  /** Kodni qayta yuboradi (kutish vaqti tugagach) */
  async function resendCode() {
    setErrors({})
    setFormError("")
    setInfo("")
    const res = await post("/api/auth/reset/resend")
    if (res.ok) {
      setCooldown(RESEND_SECONDS)
      setCode("")
      setInfo("Yangi kod yuborildi. Eski kod endi ishlamaydi.")
      return
    }
    if (res.data?.reason === "expired") return reset(res.data.error ?? "Kod muddati o'tgan.")
    if (res.data?.retryAfter) setCooldown(res.data.retryAfter)
    setFormError(res.data?.error ?? "Kodni qayta yuborib bo'lmadi.")
  }

  /** 3-qadam: yangi parolni saqlaydi va foydalanuvchini kiritadi */
  async function savePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const password = String(data.get("password") ?? "")
    const confirm = String(data.get("confirm") ?? "")
    const clientErrors = checkNewPassword(password, confirm)
    setErrors(clientErrors)
    setFormError("")
    if (Object.keys(clientErrors).length > 0) {
      e.currentTarget.querySelector<HTMLInputElement>(`[name="${clientErrors.password ? "password" : "confirm"}"]`)?.focus()
      return
    }
    setPending(true)
    const res = await post("/api/auth/reset/complete", { password, confirm })
    setPending(false)
    if (res.ok) {
      setDoneEmail(res.data?.email ?? email)
      setStep("done")
      return
    }
    if (res.data?.errors) return setErrors(res.data.errors)
    if (res.data?.reason === "expired") return reset(res.data.error ?? "Tiklash muddati o'tgan.")
    setFormError(res.data?.error ?? "Parolni saqlab bo'lmadi. Keyinroq urinib ko'ring.")
  }

  const heading = HEADINGS[step]

  return (
    <Card className="w-full max-w-sm gap-0 rounded-3xl border-foreground/15 bg-card/60 py-7 shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--color-foreground)_15%,transparent),0_2px_6px_0_rgb(0_0_0/0.18),0_36px_80px_-28px_rgb(0_0_0/0.55)] backdrop-blur-[28px] backdrop-saturate-[1.6] max-[380px]:py-5">
      <CardHeader className="px-7 max-[380px]:px-5">
        <div className="mb-5">
          <BrandLogo />
        </div>
        <CardTitle className="flex items-center gap-2 font-heading text-2xl leading-8 font-bold">
          {step === "done" && <CheckCircle2 className="size-6 text-zar" aria-hidden="true" />}
          {t(heading.title)}
        </CardTitle>
        <CardDescription className="text-[15px] text-foreground/75">
          {step === "code" ? (
            <>
              {t("Agar")} <span className="font-medium break-all text-foreground">{email}</span>{" "}
              {t("ro'yxatda bo'lsa, unga 6 xonali kod yubordik. Kod 10 daqiqa amal qiladi.")}
            </>
          ) : (
            t(heading.description)
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-4 px-7 pt-5 max-[380px]:px-5">
        {step === "email" && (
          <form noValidate onSubmit={requestCode} className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="reset-email">{t("Elektron pochta")}</Label>
              <Input
                id="reset-email"
                name="email"
                type="email"
                autoComplete="email"
                autoFocus
                value={email}
                disabled={pending}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (errors.email) setErrors({})
                }}
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? "reset-email-error" : undefined}
                className={inputClass}
              />
              {errors.email && (
                <p id="reset-email-error" className="text-[13px] leading-5 text-destructive">
                  {t(errors.email)}
                </p>
              )}
            </div>
            <FormError text={formError} />
            <Button type="submit" disabled={pending} className="mt-1 h-12 rounded-xl text-[15px] font-semibold">
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {pending ? t("Yuborilmoqda") : t("Kod yuborish")}
            </Button>
          </form>
        )}

        {step === "code" && (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              void verifyCode(code)
            }}
            className="grid gap-4"
          >
            <div className="grid gap-1.5">
              <Label htmlFor="reset-code">{t("Tasdiqlash kodi")}</Label>
              <Input
                id="reset-code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                placeholder="••••••"
                value={code}
                disabled={pending}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 6)
                  setCode(digits)
                  if (errors.code) setErrors({})
                  if (digits.length === 6) void verifyCode(digits) // 6-raqam kiritilishi bilan tekshiramiz
                }}
                aria-invalid={errors.code ? true : undefined}
                aria-describedby={errors.code ? "reset-code-error" : undefined}
                className={`${inputClass} text-center font-mono text-2xl tracking-[0.5em] placeholder:tracking-[0.5em]`}
              />
              {errors.code && (
                <p id="reset-code-error" className="text-[13px] leading-5 text-destructive">
                  {t(errors.code)}
                </p>
              )}
            </div>
            <FormError text={formError} />
            {info && (
              <p role="status" className="text-[13px] leading-5 text-muted-foreground">
                {t(info)}
              </p>
            )}
            <Button type="submit" disabled={pending} className="mt-1 h-12 rounded-xl text-[15px] font-semibold">
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {pending ? t("Tekshirilmoqda") : t("Tasdiqlash")}
            </Button>
            <div className="flex items-center justify-between gap-2 text-sm">
              <button
                type="button"
                onClick={() => reset("")}
                className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {t("Boshqa pochta")}
              </button>
              <button
                type="button"
                onClick={() => void resendCode()}
                disabled={cooldown > 0 || pending}
                className="font-medium text-zar underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
              >
                {cooldown > 0 ? t("Qayta yuborish ({n})", { n: cooldown }) : t("Kodni qayta yuborish")}
              </button>
            </div>
          </form>
        )}

        {step === "password" && (
          <form noValidate onSubmit={savePassword} className="grid gap-4">
            {(
              [
                { name: "password", label: "Yangi parol", hint: "Kamida 8 ta belgi." },
                { name: "confirm", label: "Yangi parolni takrorlang" },
              ] as const
            ).map((f, i) => {
              const error = errors[f.name]
              const hint = "hint" in f ? f.hint : undefined
              return (
                <div key={f.name} className="grid gap-1.5">
                  <Label htmlFor={`reset-${f.name}`}>{t(f.label)}</Label>
                  <ParolInput
                    id={`reset-${f.name}`}
                    name={f.name}
                    autoComplete="new-password"
                    autoFocus={i === 0}
                    disabled={pending}
                    onChange={() => {
                      if (error) setErrors((prev) => ({ ...prev, [f.name]: undefined }))
                    }}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `reset-${f.name}-error` : hint ? `reset-${f.name}-hint` : undefined}
                    className={inputClass}
                  />
                  {error ? (
                    <p id={`reset-${f.name}-error`} className="text-[13px] leading-5 text-destructive">
                      {t(error)}
                    </p>
                  ) : (
                    hint && (
                      <p id={`reset-${f.name}-hint`} className="text-[13px] leading-5 text-muted-foreground">
                        {t(hint)}
                      </p>
                    )
                  )}
                </div>
              )
            })}
            <FormError text={formError} />
            <Button type="submit" disabled={pending} className="mt-1 h-12 rounded-xl text-[15px] font-semibold">
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {pending ? t("Saqlanmoqda") : t("Parolni saqlash")}
            </Button>
          </form>
        )}

        {step === "done" && (
          <div className="grid gap-4">
            <p className="text-[13px] leading-5 text-muted-foreground">{t("Xavfsizlik uchun barcha qurilmalardagi kirishlar yopildi.")}</p>
            <Link
              href={`/kirish?email=${encodeURIComponent(doneEmail)}`}
              className="inline-flex h-12 items-center justify-center rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {t("Kirish")}
            </Link>
          </div>
        )}
      </CardContent>

      {step !== "done" && (
        <CardFooter className="mt-5 justify-center border-0 bg-transparent px-7 py-0 text-sm text-foreground/75">
          <span>
            {t("Parolingiz esingizga tushdimi?")}{" "}
            <Link href="/kirish" className="font-medium text-zar underline-offset-4 hover:underline">
              {t("Kirish")}
            </Link>
          </span>
        </CardFooter>
      )}
    </Card>
  )
}

/** Forma ostidagi qizil xato xabari */
function FormError({ text }: { text: string }) {
  const t = useT()
  if (!text) return null
  return (
    <p role="alert" className="text-[13px] leading-5 text-destructive">
      {t(text)}
    </p>
  )
}
