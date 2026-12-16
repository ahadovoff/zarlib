"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Loader2 } from "lucide-react"

import { Logo as BrandLogo } from "@/components/logo"
import { useT } from "@/components/til-provider"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ParolInput } from "@/components/ui/parol-input"
import { checkRegisterAll, type RegisterErrors, type RegisterField } from "@/lib/register-rules"

const FIELDS: { name: RegisterField; label: string; type: string; autoComplete: string; hint?: string }[] = [
  { name: "name", label: "Ism", type: "text", autoComplete: "name" },
  { name: "email", label: "Elektron pochta", type: "email", autoComplete: "email" },
  { name: "password", label: "Parol", type: "password", autoComplete: "new-password", hint: "Kamida 8 ta belgi." },
  { name: "confirm", label: "Parolni takrorlang", type: "password", autoComplete: "new-password" },
]

/** Ro'yxatdan o'tish formasi: ism, email, parol (ko'z tugmasi bilan) va tekshiruvlar */
export function RegisterForm() {
  const router = useRouter()
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [formError, setFormError] = useState("")
  const [pending, setPending] = useState(false)
  const t = useT()

  /** Formani tekshirib, serverga yuboradi; xato bo'lsa tegishli maydon yonida ko'rsatadi */
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const focusFirst = (errs: RegisterErrors) => {
      const first = FIELDS.find((f) => errs[f.name])
      if (first) form.querySelector<HTMLInputElement>(`[name="${first.name}"]`)?.focus()
    }
    const data = new FormData(form)
    const values = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      password: String(data.get("password") ?? ""),
      confirm: String(data.get("confirm") ?? ""),
    }

    // Avval brauzerda tekshiramiz (tez javob), keyin server yana o'zi tekshiradi.
    const clientErrors = checkRegisterAll(values)
    setErrors(clientErrors)
    setFormError("")
    if (Object.keys(clientErrors).length > 0) return focusFirst(clientErrors)

    setPending(true)
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      })
      if (res.ok) {
        router.push(`/kirish?email=${encodeURIComponent(values.email.trim().toLowerCase())}`)
        return
      }
      const body = await res.json().catch(() => null)
      if (body?.errors) {
        setErrors(body.errors)
        focusFirst(body.errors)
      } else {
        setFormError(t("Hisob ochib bo'lmadi. Keyinroq urinib ko'ring."))
      }
    } catch {
      setFormError(t("Server bilan aloqa yo'q. Internetni tekshiring."))
    }
    setPending(false)
  }

  return (
    <Card className="w-full max-w-sm gap-0 rounded-3xl border-foreground/15 bg-card/60 py-7 shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--color-foreground)_15%,transparent),0_2px_6px_0_rgb(0_0_0/0.18),0_36px_80px_-28px_rgb(0_0_0/0.55)] backdrop-blur-[28px] backdrop-saturate-[1.6] max-[380px]:py-5">
      <CardHeader className="px-7 max-[380px]:px-5">
        <div className="mb-5">
          <BrandLogo />
        </div>
        <CardTitle className="font-heading text-2xl leading-8 font-bold">{t("Ro'yxatdan o'tish")}</CardTitle>
        <CardDescription className="text-[15px] text-foreground/75">
          {t("Bepul hisob oching va sevimli kitoblaringizni saqlang.")}
        </CardDescription>
      </CardHeader>

      <form noValidate onSubmit={onSubmit}>
        <CardContent className="grid gap-4 px-7 pt-5 max-[380px]:px-5">
          {FIELDS.map((f) => {
            const error = errors[f.name]
            const describedBy = error ? `register-${f.name}-error` : f.hint ? `register-${f.name}-hint` : undefined
            return (
              <div key={f.name} className="grid gap-1.5">
                <Label htmlFor={`register-${f.name}`}>{t(f.label)}</Label>
                <MaydonInput
                  parol={f.type === "password"}
                  id={`register-${f.name}`}
                  name={f.name}
                  type={f.type}
                  autoComplete={f.autoComplete}
                  disabled={pending}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={describedBy}
                  onChange={() => {
                    if (error) setErrors((prev) => ({ ...prev, [f.name]: undefined }))
                  }}
                  className="h-12 rounded-xl border-foreground/20 bg-foreground/5 px-4 text-[15px] dark:bg-foreground/5"
                />
                {error ? (
                  <p id={`register-${f.name}-error`} className="text-[13px] leading-5 text-destructive">
                    {t(error)}
                  </p>
                ) : (
                  f.hint && (
                    <p id={`register-${f.name}-hint`} className="text-[13px] leading-5 text-muted-foreground">
                      {t(f.hint)}
                    </p>
                  )
                )}
              </div>
            )
          })}

          {formError && (
            <p role="alert" className="text-[13px] leading-5 text-destructive">
              {formError}
            </p>
          )}

          <Button type="submit" disabled={pending} className="mt-1 h-12 rounded-xl text-[15px] font-semibold">
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {pending ? t("Hisob yaratilmoqda") : t("Ro'yxatdan o'tish")}
          </Button>
        </CardContent>
      </form>

      <CardFooter className="mt-5 justify-center border-0 bg-transparent px-7 py-0 text-sm text-foreground/75">
        <span>
          {t("Hisobingiz bormi?")}{" "}
          <Link href="/kirish" className="font-medium text-zar underline-offset-4 hover:underline">
            {t("Kirish")}
          </Link>
        </span>
      </CardFooter>
    </Card>
  )
}

/** Oddiy maydon yoki ko'z tugmali parol maydoni */
function MaydonInput({ parol, type, ...props }: React.ComponentProps<typeof Input> & { parol: boolean }) {
  return parol ? <ParolInput {...props} /> : <Input type={type} {...props} />
}
