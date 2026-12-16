"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useId, useMemo, useRef, useState } from "react"
import { AlertCircle, FileText, ImageUp, Loader2, Shuffle, Sparkles, Trash2, Undo2, Upload } from "lucide-react"

import { BookCover } from "@/components/book-cover"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { htmlToText } from "@/lib/sanitize"
import { kitobniTekshir, type MaydonXatolari } from "@/lib/kitob-schema"
import { slugify, uniqueId } from "@/lib/slug"
import { decodeUtf8, parseTxt, TXT_MAX_BYTES, type TxtNatija } from "@/lib/txt-matn"
import { cn } from "@/lib/utils"

type Qiymatlar = {
  id: string
  nomi: string
  muallif: string
  janr: string
  yil: string
  sahifalar: string
  til: string
  qisqa: string
  tavsif: string
  holat: "matn" | "mavjud"
  manbaNom: string
  manbaHavola: string
  manbaLitsenziya: string
  manbaIzoh: string
  izoh: string
  rang1: string
  rang2: string
}

type Maydon = keyof MaydonXatolari

const MUQOVA_MAX = 2 * 1024 * 1024
const MUQOVA_TURLARI = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"]

const TASODIFIY_RANGLAR: [string, string][] = [
  ["#7a1f2b", "#2b0a10"],
  ["#1f4e5f", "#0a1f28"],
  ["#2d2a5c", "#0d0b26"],
  ["#5c3d1e", "#231505"],
  ["#1e5c3a", "#08241a"],
  ["#4a2d5c", "#1a0d24"],
  ["#5c1e4a", "#24081c"],
  ["#2a4a6e", "#0b1a33"],
]

/** Kitob qo'shish va tahrirlash formasi: ma'lumotlar, muqova, matn fayli va AI tavsif qoralamasi */
export function KitobForma({
  rejim,
  boshlangich,
  janrlar,
  bandIdlar,
  mavjudMuqova,
  mavjudMatn,
  aiYoqilgan = false,
}: {
  rejim: "yangi" | "tahrir"
  boshlangich: Qiymatlar
  janrlar: string[]
  /** Yangi kitob uchun: band manzillar (takrorlanmasligi uchun) */
  bandIdlar: string[]
  mavjudMuqova?: string
  mavjudMatn?: { bobSoni: number } | null
  /** Serverda AI kaliti bor — "AI bilan tavsif yozish" tugmasi ko'rinadi */
  aiYoqilgan?: boolean
}) {
  const router = useRouter()
  const uid = useId()
  const [v, setV] = useState<Qiymatlar>(boshlangich)
  const [idQolda, setIdQolda] = useState(rejim === "tahrir")
  const [errors, setErrors] = useState<MaydonXatolari>({})
  const [saving, setSaving] = useState(false)

  // Muqova
  const [muqovaFayl, setMuqovaFayl] = useState<File | null>(null)
  const [muqovaPreview, setMuqovaPreview] = useState<string | null>(null)
  const [muqovaOchir, setMuqovaOchir] = useState(false)
  const muqovaInput = useRef<HTMLInputElement>(null)

  // Matn (.txt)
  const [txtFayl, setTxtFayl] = useState<File | null>(null)
  const [txt, setTxt] = useState<TxtNatija | null>(null)
  const txtInput = useRef<HTMLInputElement>(null)

  const band = useMemo(() => new Set(bandIdlar), [bandIdlar])

  useEffect(() => () => {
    if (muqovaPreview) URL.revokeObjectURL(muqovaPreview)
  }, [muqovaPreview])

  /** Bitta maydon qiymatini o'zgartiradi va uning xatosini tozalaydi */
  function set<K extends keyof Qiymatlar>(k: K, value: Qiymatlar[K]) {
    setV((prev) => {
      const next = { ...prev, [k]: value }
      // Manzil (id) nomdan avtomatik yasaladi — admin uni qo'lda o'zgartirmaguncha
      if (k === "nomi" && !idQolda) next.id = uniqueId(slugify(String(value)), (id) => band.has(id))
      return next
    })
    if (errors[k as Maydon]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  /* ---------- Muqova ---------- */
  function muqovaTanlandi(file: File | undefined) {
    if (!file) return
    setErrors((e) => ({ ...e, muqova: undefined }))
    if (!MUQOVA_TURLARI.includes(file.type) && !/\.(jpe?g|png|webp|svg)$/i.test(file.name)) {
      setErrors((e) => ({ ...e, muqova: "Muqova JPG, PNG, WEBP yoki SVG bo'lsin" }))
      return
    }
    if (file.size > MUQOVA_MAX) {
      setErrors((e) => ({ ...e, muqova: `Muqova 2 MB dan oshmasin (bu fayl ${(file.size / 1024 / 1024).toFixed(1)} MB)` }))
      return
    }
    setMuqovaFayl(file)
    setMuqovaOchir(false)
    setMuqovaPreview(URL.createObjectURL(file))
  }

  /** Yuklangan muqovani olib tashlaydi */
  function muqovaniOlibTashla() {
    setMuqovaFayl(null)
    setMuqovaPreview(null)
    setMuqovaOchir(true)
    if (muqovaInput.current) muqovaInput.current.value = ""
  }

  const joriyMuqova = muqovaPreview ?? (muqovaOchir ? undefined : mavjudMuqova)

  /* ---------- AI: tavsif qoralamasi ---------- */
  const [aiBand, setAiBand] = useState(false)
  const [aiXabar, setAiXabar] = useState<{ turi: "ok" | "xato"; matn: string } | null>(null)
  const [oldingiTavsif, setOldingiTavsif] = useState<{ qisqa: string; tavsif: string } | null>(null)
  const aiMatnBor = Boolean(txt) || (rejim === "tahrir" && Boolean(mavjudMatn))

  /** Kitob matnidan AI yordamida qisqa va batafsil tavsif qoralamasini yozdiradi */
  async function aiTavsif() {
    if (aiBand) return
    setAiXabar(null)
    // Yangi yuklangan .txt bo'lsa — undan teng oraliqda parchalar; aks holda server saqlangan matnni o'qiydi
    let matn: string | undefined
    if (txt) {
      const xatboshilar = txt.boblar.flatMap((b, i) => b.bloklar.map((x) => `[${i + 1}-bob] ${htmlToText(x.x)}`))
      const qadam = Math.max(1, Math.floor(xatboshilar.length / 40))
      const parchalar: string[] = []
      for (let i = 0, hajm = 0; i < xatboshilar.length && hajm < 14_000; i += qadam) {
        parchalar.push(xatboshilar[i])
        hajm += xatboshilar[i].length
      }
      matn = parchalar.join("\n").slice(0, 14_000)
    }
    setAiBand(true)
    try {
      const r = await fetch("/api/admin/ai-tavsif", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: rejim === "tahrir" ? v.id : undefined, nomi: v.nomi, muallif: v.muallif, janr: v.janr, yil: v.yil, matn }),
      })
      const data = (await r.json().catch(() => null)) as { qisqa?: string; tavsif?: string; error?: string } | null
      if (!r.ok || !data?.qisqa || !data.tavsif) {
        setAiXabar({ turi: "xato", matn: data?.error ?? "AI tavsif yoza olmadi. Qayta urinib ko'ring." })
      } else {
        setOldingiTavsif({ qisqa: v.qisqa, tavsif: v.tavsif })
        setV((p) => ({ ...p, qisqa: data.qisqa!, tavsif: data.tavsif! }))
        setErrors((e) => ({ ...e, qisqa: undefined, tavsif: undefined }))
        setAiXabar({ turi: "ok", matn: "AI qoralamasi maydonlarga qo'yildi. Tekshirib, kerak bo'lsa tuzating — keyin \"Saqlash\" ni bosing." })
      }
    } catch {
      setAiXabar({ turi: "xato", matn: "Server bilan aloqa yo'q." })
    }
    setAiBand(false)
  }

  /* ---------- Matn ---------- */
  async function txtTanlandi(file: File | undefined) {
    setTxt(null)
    setTxtFayl(null)
    setErrors((e) => ({ ...e, matnFayl: undefined }))
    if (!file) return
    if (!/\.txt$/i.test(file.name)) return setErrors((e) => ({ ...e, matnFayl: "Faqat .txt fayl yuklang" }))
    if (file.size > TXT_MAX_BYTES) return setErrors((e) => ({ ...e, matnFayl: "Matn fayli 15 MB dan oshmasin" }))
    const text = decodeUtf8(await file.arrayBuffer())
    if (text === null) {
      return setErrors((e) => ({
        ...e,
        matnFayl: "Fayl UTF-8 kodlashda emas. Notepad'da \"Saqlash\" → Kodlash: UTF-8 ni tanlang",
      }))
    }
    const natija = parseTxt(text, v.nomi || "Kitob")
    if (natija.xatboshiSoni + natija.bandSoni === 0) return setErrors((e) => ({ ...e, matnFayl: "Faylda matn topilmadi" }))
    setTxtFayl(file)
    setTxt(natija)
  }

  /* ---------- Saqlash ---------- */
  async function saqla(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return

    // Tezkor tekshiruv brauzerda (server baribir o'zi qayta tekshiradi)
    const res = kitobniTekshir(v)
    const xatolar: MaydonXatolari = res.ok ? {} : { ...res.errors }
    if (rejim === "yangi" && band.has(v.id)) xatolar.id = "Bu manzil band — boshqa kitob shu manzilda turibdi"
    if (v.holat === "matn" && !txtFayl && !mavjudMatn) xatolar.matnFayl = "\"To'liq matn\" uchun .txt fayl yuklang"
    if (errors.muqova) xatolar.muqova = errors.muqova
    if (errors.matnFayl) xatolar.matnFayl = errors.matnFayl
    if (Object.keys(xatolar).length > 0) return korsat(xatolar)

    const fd = new FormData()
    for (const [k, val] of Object.entries(v)) fd.set(k, val)
    if (muqovaFayl) fd.set("muqova", muqovaFayl)
    if (muqovaOchir) fd.set("muqovaOchir", "1")
    if (txtFayl) fd.set("matnFayl", txtFayl)

    setSaving(true)
    try {
      const r = await fetch(rejim === "yangi" ? "/api/admin/kitoblar" : `/api/admin/kitoblar/${encodeURIComponent(v.id)}`, {
        method: rejim === "yangi" ? "POST" : "PUT",
        body: fd,
      })
      const data = await r.json().catch(() => ({}))
      if (r.ok) {
        router.push(`/admin/kitoblar?saqlandi=${encodeURIComponent(data.id ?? v.id)}`)
        router.refresh()
        return
      }
      if (r.status === 404 && !data.errors) korsat({ umumiy: "Sessiya tugagan bo'lishi mumkin. Qayta kiring va yana urinib ko'ring." })
      else korsat(data.errors ?? { umumiy: "Saqlab bo'lmadi. Qayta urinib ko'ring." })
    } catch {
      korsat({ umumiy: "Internet aloqasini tekshiring va qayta urinib ko'ring." })
    }
    setSaving(false)
  }

  /** Maydon xatolarini ko'rsatadi va birinchi xatoli maydonga o'tadi */
  function korsat(x: MaydonXatolari) {
    setErrors(x)
    requestAnimationFrame(() => {
      const first = document.querySelector<HTMLElement>("[aria-invalid='true'], [data-xato='true']")
      first?.scrollIntoView({ block: "center", behavior: "smooth" })
      if (first instanceof HTMLInputElement || first instanceof HTMLTextAreaElement) first.focus({ preventScroll: true })
    })
  }

  const f = (k: Maydon) => ({
    id: `${uid}-${k}`,
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `${uid}-${k}-xato` : undefined,
  })
  const xatoSoni = Object.values(errors).filter(Boolean).length

  return (
    <form onSubmit={saqla} noValidate className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="flex min-w-0 flex-col gap-6">
        {xatoSoni > 0 && (
          <div role="alert" data-xato="true" className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <div>
              <p className="font-medium">{errors.umumiy ?? `Formada ${xatoSoni} ta xato bor — maydonlar ostida ko'rsatilgan.`}</p>
            </div>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-lg">Asosiy ma&apos;lumot</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Kitob nomi" xato={errors.nomi} xatoId={`${uid}-nomi-xato`} htmlFor={`${uid}-nomi`} className="sm:col-span-2">
              <Input {...f("nomi")} value={v.nomi} onChange={(e) => set("nomi", e.target.value)} placeholder="Masalan: O'tkan kunlar" className="h-10" />
            </Field>

            <Field
              label="Manzil (id)"
              xato={errors.id}
              xatoId={`${uid}-id-xato`}
              htmlFor={`${uid}-id`}
              className="sm:col-span-2"
              izoh={
                rejim === "tahrir"
                  ? "Manzil o'zgartirilmaydi — foydalanuvchilar kutubxonasi va havolalar shu manzilga bog'langan."
                  : idQolda
                    ? "Qo'lda o'zgartirildi. Faqat kichik lotin harflari, raqamlar va \"-\"."
                    : "Nomdan avtomatik yasaladi; xohlasangiz o'zgartiring."
              }
            >
              <div className="flex items-center gap-2">
                <span className="hidden text-sm text-muted-foreground sm:inline">/kitob/</span>
                <Input
                  {...f("id")}
                  value={v.id}
                  readOnly={rejim === "tahrir"}
                  onChange={(e) => {
                    setIdQolda(true)
                    set("id", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))
                  }}
                  className={cn("h-10 font-mono text-sm", rejim === "tahrir" && "bg-muted text-muted-foreground")}
                  spellCheck={false}
                  autoCapitalize="none"
                />
                {rejim === "yangi" && idQolda && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-10 shrink-0"
                    onClick={() => {
                      setIdQolda(false)
                      setV((p) => ({ ...p, id: uniqueId(slugify(p.nomi), (id) => band.has(id)) }))
                    }}
                  >
                    Avtomatik
                  </Button>
                )}
              </div>
            </Field>

            <Field label="Muallif" xato={errors.muallif} xatoId={`${uid}-muallif-xato`} htmlFor={`${uid}-muallif`}>
              <Input {...f("muallif")} value={v.muallif} onChange={(e) => set("muallif", e.target.value)} placeholder="Abdulla Qodiriy" className="h-10" />
            </Field>

            <Field label="Janr" xato={errors.janr} xatoId={`${uid}-janr-xato`} htmlFor={`${uid}-janr`} izoh="Ro'yxatdan tanlang yoki yangisini yozing.">
              <Input {...f("janr")} list={`${uid}-janrlar`} value={v.janr} onChange={(e) => set("janr", e.target.value)} placeholder="Roman" className="h-10" autoComplete="off" />
              <datalist id={`${uid}-janrlar`}>
                {janrlar.map((j) => (
                  <option key={j} value={j} />
                ))}
              </datalist>
            </Field>

            <Field label="Yil" xato={errors.yil} xatoId={`${uid}-yil-xato`} htmlFor={`${uid}-yil`} izoh={"Masalan: 1926, \"XV asr\" yoki \"1914–1936\""}>
              <Input {...f("yil")} value={v.yil} onChange={(e) => set("yil", e.target.value)} className="h-10" />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Sahifalar" xato={errors.sahifalar} xatoId={`${uid}-sahifalar-xato`} htmlFor={`${uid}-sahifalar`} izoh="Ixtiyoriy">
                <Input {...f("sahifalar")} inputMode="numeric" value={v.sahifalar} onChange={(e) => set("sahifalar", e.target.value)} className="h-10" />
              </Field>
              <Field label="Til" xato={errors.til} xatoId={`${uid}-til-xato`} htmlFor={`${uid}-til`}>
                <Input {...f("til")} value={v.til} onChange={(e) => set("til", e.target.value)} className="h-10" />
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="font-heading text-lg">Tavsif</CardTitle>
            {aiYoqilgan && (
              <div className="flex flex-wrap items-center gap-2">
                {oldingiTavsif && !aiBand && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setV((p) => ({ ...p, ...oldingiTavsif }))
                      setOldingiTavsif(null)
                      setAiXabar(null)
                    }}
                  >
                    <Undo2 /> Oldingisiga qaytarish
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={aiBand || !aiMatnBor || !v.nomi.trim()}
                  title={!aiMatnBor ? "Avval .txt matnni yuklang" : !v.nomi.trim() ? "Avval kitob nomini kiriting" : undefined}
                  onClick={() => void aiTavsif()}
                >
                  {aiBand ? <Loader2 className="animate-spin" /> : <Sparkles className="text-zar" />}
                  {aiBand ? "Yozilmoqda…" : "AI bilan tavsif yozish"}
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="grid gap-4">
            {aiYoqilgan && !aiMatnBor && (
              <p className="text-xs text-muted-foreground">AI tavsif yozishi uchun avval pastda kitob matnini (.txt) yuklang.</p>
            )}
            {aiXabar && (
              <p
                role={aiXabar.turi === "xato" ? "alert" : "status"}
                className={cn(
                  "rounded-lg border px-3 py-2 text-sm",
                  aiXabar.turi === "xato" ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-zar/30 bg-zar/10"
                )}
              >
                {aiXabar.matn}
              </p>
            )}
            <Field
              label="Qisqa tavsif"
              xato={errors.qisqa}
              xatoId={`${uid}-qisqa-xato`}
              htmlFor={`${uid}-qisqa`}
              izoh={`Katalog kartochkasida chiqadi. ${v.qisqa.length}/300`}
            >
              <Textarea {...f("qisqa")} value={v.qisqa} onChange={(e) => set("qisqa", e.target.value)} rows={2} maxLength={300} />
            </Field>
            <Field label="Batafsil tavsif" xato={errors.tavsif} xatoId={`${uid}-tavsif-xato`} htmlFor={`${uid}-tavsif`} izoh="Kitob sahifasida chiqadi. Bo'sh qator — yangi xatboshi.">
              <Textarea {...f("tavsif")} value={v.tavsif} onChange={(e) => set("tavsif", e.target.value)} rows={7} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-lg">Holat va matn</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div role="radiogroup" aria-label="Holat" className="grid grid-cols-2 gap-2">
              {(
                [
                  ["matn", "To'liq matn", "Saytda o'qish mumkin"],
                  ["mavjud", "Faqat tavsif", "Matn yo'q, faqat ma'lumot"],
                ] as const
              ).map(([key, label, sub]) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={v.holat === key}
                  onClick={() => set("holat", key)}
                  className={cn(
                    "flex min-h-14 flex-col items-start justify-center rounded-lg border px-3 py-2 text-left transition-colors",
                    v.holat === key ? "border-primary bg-primary/10" : "hover:bg-muted"
                  )}
                >
                  <span className={cn("text-sm font-semibold", v.holat === key && "text-zar")}>{label}</span>
                  <span className="text-xs text-muted-foreground">{sub}</span>
                </button>
              ))}
            </div>

            {v.holat === "matn" ? (
              <div className="flex flex-col gap-3" data-xato={errors.matnFayl ? "true" : undefined}>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={txtInput}
                    id={`${uid}-matnFayl`}
                    type="file"
                    accept=".txt,text/plain"
                    className="sr-only"
                    onChange={(e) => void txtTanlandi(e.target.files?.[0])}
                  />
                  <Button type="button" variant="outline" className="h-10" onClick={() => txtInput.current?.click()}>
                    <Upload /> {txtFayl ? "Boshqa fayl tanlash" : mavjudMatn ? "Yangi matn yuklash (.txt)" : "Matn yuklash (.txt)"}
                  </Button>
                  {txtFayl ? (
                    <span className="flex items-center gap-1.5 text-sm">
                      <FileText className="size-4 text-zar" /> {txtFayl.name}
                    </span>
                  ) : mavjudMatn ? (
                    <Badge className="bg-success/15 text-success">Hozirgi matn: {mavjudMatn.bobSoni} bob</Badge>
                  ) : null}
                </div>
                {errors.matnFayl && <XatoMatn id={`${uid}-matnFayl-xato`}>{errors.matnFayl}</XatoMatn>}
                <details className="rounded-lg border bg-muted/30 p-3 text-sm">
                  <summary className="cursor-pointer font-medium">Fayl qanday tayyorlanadi?</summary>
                  <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-muted-foreground">
                    <li>
                      Fayl <strong>UTF-8</strong> kodlashda saqlansin (Notepad: Saqlash → Kodlash: UTF-8).
                    </li>
                    <li>
                      Alohida qatordagi <code className="rounded bg-muted px-1"># Bob nomi</code> — yangi bob.
                    </li>
                    <li>Bo&apos;sh qator — yangi xatboshi.</li>
                    <li>
                      <code className="rounded bg-muted px-1">&gt; </code> bilan boshlangan qatorlar — she&apos;r bandi.
                    </li>
                  </ul>
                </details>

                {txt && <TxtKorinish natija={txt} />}
              </div>
            ) : (
              <Field label="Izoh" xato={errors.izoh} xatoId={`${uid}-izoh-xato`} htmlFor={`${uid}-izoh`} izoh="Ixtiyoriy: nega elektron matn yo'qligi (masalan, mualliflik huquqi).">
                <Textarea {...f("izoh")} value={v.izoh} onChange={(e) => set("izoh", e.target.value)} rows={3} />
              </Field>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-lg">Manba va litsenziya</CardTitle>
            <CardDescription>
              {v.holat === "matn" ? "To'liq matn uchun majburiy — mualliflik huquqi uchun muhim." : "Ixtiyoriy."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Manba nomi" xato={errors.manbaNom} xatoId={`${uid}-manbaNom-xato`} htmlFor={`${uid}-manbaNom`}>
              <Input {...f("manbaNom")} value={v.manbaNom} onChange={(e) => set("manbaNom", e.target.value)} placeholder="Vikimanba (wikisource.org)" className="h-10" />
            </Field>
            <Field label="Havola" xato={errors.manbaHavola} xatoId={`${uid}-manbaHavola-xato`} htmlFor={`${uid}-manbaHavola`}>
              <Input {...f("manbaHavola")} type="url" value={v.manbaHavola} onChange={(e) => set("manbaHavola", e.target.value)} placeholder="https://…" className="h-10" />
            </Field>
            <Field label="Litsenziya" xato={errors.manbaLitsenziya} xatoId={`${uid}-manbaLitsenziya-xato`} htmlFor={`${uid}-manbaLitsenziya`} className="sm:col-span-2">
              <Input {...f("manbaLitsenziya")} value={v.manbaLitsenziya} onChange={(e) => set("manbaLitsenziya", e.target.value)} placeholder="Jamoat mulki (PD-old)" className="h-10" />
            </Field>
            <Field label="Manba izohi" xato={errors.manbaIzoh} xatoId={`${uid}-manbaIzoh-xato`} htmlFor={`${uid}-manbaIzoh`} izoh="Ixtiyoriy" className="sm:col-span-2">
              <Textarea {...f("manbaIzoh")} value={v.manbaIzoh} onChange={(e) => set("manbaIzoh", e.target.value)} rows={2} />
            </Field>
          </CardContent>
        </Card>
      </div>

      {/* O'ng ustun: muqova */}
      <aside className="flex flex-col gap-4 lg:sticky lg:top-32 lg:self-start">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-lg">Muqova</CardTitle>
            <CardDescription>JPG, PNG, WEBP yoki SVG, 2 MB gacha. Bo&apos;lmasa — rangli muqova.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4" data-xato={errors.muqova ? "true" : undefined}>
            <div className="mx-auto w-40">
              <BookCover
                book={{ nomi: v.nomi || "Kitob nomi", muallif: v.muallif || "Muallif", muqova: joriyMuqova, rang: [v.rang1, v.rang2] }}
                sizes="160px"
              />
            </div>
            <input
              ref={muqovaInput}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.svg,image/jpeg,image/png,image/webp,image/svg+xml"
              className="sr-only"
              aria-label="Muqova fayli"
              onChange={(e) => muqovaTanlandi(e.target.files?.[0])}
            />
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" variant="outline" className="h-10" onClick={() => muqovaInput.current?.click()}>
                <ImageUp /> {joriyMuqova ? "Almashtirish" : "Rasm yuklash"}
              </Button>
              {joriyMuqova && (
                <Button type="button" variant="ghost" className="h-10 text-destructive hover:text-destructive" onClick={muqovaniOlibTashla}>
                  <Trash2 /> Olib tashlash
                </Button>
              )}
            </div>
            {errors.muqova && <XatoMatn id={`${uid}-muqova-xato`}>{errors.muqova}</XatoMatn>}

            <div className="flex flex-col gap-2 border-t pt-4" data-xato={errors.rang1 || errors.rang2 ? "true" : undefined}>
              <p className="text-sm font-medium">Muqova ranglari</p>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="color"
                    value={v.rang1}
                    onChange={(e) => set("rang1", e.target.value)}
                    className="size-10 cursor-pointer rounded-md border bg-transparent"
                    aria-label="Birinchi rang"
                  />
                  <span className="font-mono text-xs text-muted-foreground">{v.rang1}</span>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="color"
                    value={v.rang2}
                    onChange={(e) => set("rang2", e.target.value)}
                    className="size-10 cursor-pointer rounded-md border bg-transparent"
                    aria-label="Ikkinchi rang"
                  />
                  <span className="font-mono text-xs text-muted-foreground">{v.rang2}</span>
                </label>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-fit"
                onClick={() => {
                  const r = TASODIFIY_RANGLAR[Math.floor(Math.random() * TASODIFIY_RANGLAR.length)]
                  setV((p) => ({ ...p, rang1: r[0], rang2: r[1] }))
                }}
              >
                <Shuffle /> Tasodifiy ranglar
              </Button>
              {(errors.rang1 || errors.rang2) && <XatoMatn>{errors.rang1 ?? errors.rang2}</XatoMatn>}
              {joriyMuqova && (
                <p className="text-xs text-muted-foreground">Ranglar rasm bo&apos;lmaganda ishlatiladi.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-2">
          <Button type="submit" className="h-11 flex-1 text-base" disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            {saving ? "Saqlanmoqda…" : rejim === "yangi" ? "Kitobni qo'shish" : "O'zgarishlarni saqlash"}
          </Button>
          <Link href="/admin/kitoblar" className={buttonVariants({ variant: "outline", className: "h-11" })}>
            Bekor qilish
          </Link>
        </div>
      </aside>
    </form>
  )
}

/** Forma maydoni: yorliq, kiritish elementi, yordamchi matn va xato */
function Field({
  label,
  htmlFor,
  xato,
  xatoId,
  izoh,
  className,
  children,
}: {
  label: string
  htmlFor: string
  xato?: string
  xatoId: string
  izoh?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {xato ? <XatoMatn id={xatoId}>{xato}</XatoMatn> : izoh ? <p className="text-xs text-muted-foreground">{izoh}</p> : null}
    </div>
  )
}

/** Maydon ostidagi qizil xato matni */
function XatoMatn({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" /> {children}
    </p>
  )
}

/** .txt yuklangandan keyin: statistika, boblar ro'yxati va birinchi bobning ko'rinishi */
function TxtKorinish({ natija }: { natija: TxtNatija }) {
  const birinchi = natija.boblar[0]
  return (
    <div className="flex flex-col gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap gap-2 text-sm">
        <Badge variant="secondary">{natija.bobSoni} bob</Badge>
        <Badge variant="secondary">{natija.xatboshiSoni} xatboshi</Badge>
        {natija.bandSoni > 0 && <Badge variant="secondary">{natija.bandSoni} she&apos;r bandi</Badge>}
      </div>
      {natija.ogohlantirishlar.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-amber-600 dark:text-amber-400">
          {natija.ogohlantirishlar.slice(0, 5).map((o) => (
            <li key={o}>⚠ {o}</li>
          ))}
        </ul>
      )}
      <details>
        <summary className="cursor-pointer text-sm font-medium">Boblar ro&apos;yxati</summary>
        <ol className="mt-2 flex max-h-48 list-decimal flex-col gap-0.5 overflow-y-auto pl-6 text-sm text-muted-foreground">
          {natija.boblar.map((b, i) => (
            <li key={i} dangerouslySetInnerHTML={{ __html: `${b.sarlavha} <span class="opacity-60">· ${b.bloklar.length} blok</span>` }} />
          ))}
        </ol>
      </details>
      <div>
        <p className="mb-2 text-sm font-medium">Birinchi bob — oldindan ko&apos;rish</p>
        {/* parseTxt matnni allaqachon xavfsiz HTML ga aylantirgan (sanitizeHtml) */}
        <div className="oqish max-h-96 overflow-y-auto rounded-lg p-5" data-tema="sepiya" style={{ ["--r-size" as string]: "16px" }}>
          <div className="oqish-matn mx-auto">
            <h3 className="mb-6 text-center font-heading text-[1.4em] font-bold" dangerouslySetInnerHTML={{ __html: birinchi.sarlavha }} />
            {birinchi.bloklar.slice(0, 40).map((b, i) => (
              <p key={i} className={`blok-${b.t}`} dangerouslySetInnerHTML={{ __html: b.x }} />
            ))}
            {birinchi.bloklar.length > 40 && (
              <p className="text-center text-sm text-[var(--r-muted)]">… yana {birinchi.bloklar.length - 40} ta blok</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
