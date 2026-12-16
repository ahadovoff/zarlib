"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"
import { ChevronLeft, Download, List, Minus, Plus, Settings2 } from "lucide-react"

import { InlineScript } from "@/components/inline-script"
import { useT } from "@/components/til-provider"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import {
  applySettings,
  getServerSettings,
  getSettings,
  KENGLIK_LABEL,
  MAX_SIZE,
  MIN_SIZE,
  QATOR_LABEL,
  READER_ROOT_ID,
  SETTINGS_INLINE_SCRIPT,
  SHRIFT_LABEL,
  subscribeSettings,
  TEMA_LABEL,
  updateSettings,
  type Kenglik,
  type Qator,
  type Shrift,
  type Tema,
} from "@/lib/reader-settings"

import { BelgilarPanel } from "./belgilar-panel"
import { BobSuhbat } from "./bob-suhbat"
import { OvozliOqish } from "./ovozli-oqish"
import { ReaderProvider, useReader } from "./reader-context"

type FrameProps = {
  book: { id: string; nomi: string; muallif: string; matnTili: "uz" | "ru" | "en" }
  mundarija: string[]
  children: React.ReactNode
}

/** O'qish oynasi: yuqori panel, mundarija, sozlamalar, klaviatura. Matn — children (serverda chizilgan bob). */
export function ReaderFrame(props: FrameProps) {
  return (
    <ReaderProvider jami={props.mundarija.length}>
      <Frame {...props} />
    </ReaderProvider>
  )
}

/** O'qish oynasining asosiy qismi: yuqori panel tugmalari, mundarija va sozlamalar panellari */
function Frame({ book, mundarija, children }: FrameProps) {
  const router = useRouter()
  const t = useT()
  const { bob, jami } = useReader()
  const rootRef = useRef<HTMLDivElement>(null)
  const [tocOpen, setTocOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const settings = useSyncExternalStore(subscribeSettings, getSettings, getServerSettings)

  // Sozlamalar elementga chizishdan oldin qo'yiladi. To'liq yuklanishda buni inline skript qiladi;
  // bu yerda har doim localStorage dagi haqiqiy qiymat olinadi (gidratatsiya paytidagi standart
  // qiymat emas) — aks holda bir lahzaga "miltillash" bo'lardi.
  useLayoutEffect(() => {
    if (rootRef.current) applySettings(rootRef.current, getSettings())
  }, [settings])

  // Klaviatura: ← / → — bob almashtirish, Esc — panellarni yopish
  useEffect(() => {
    /** Klaviatura: ← / → bob almashtiradi, Esc panellarni yopadi */
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setTocOpen(false)
        setSettingsOpen(false)
        return
      }
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || tocOpen || settingsOpen) return
      const el = e.target as HTMLElement | null
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return
      if (el?.closest("[role=dialog]")) return // ochiq panel (masalan, "Tushuntir") ichida bob almashmasin
      if (e.key === "ArrowLeft" && bob > 1) router.push(`/oqish/${book.id}?bob=${bob - 1}`)
      else if (e.key === "ArrowRight" && bob >= 1 && bob < jami) router.push(`/oqish/${book.id}?bob=${bob + 1}`)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [bob, jami, book.id, router, tocOpen, settingsOpen])

  // Mundarija ochilganda joriy bobga aylantirish
  const currentTocItem = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (tocOpen) requestAnimationFrame(() => currentTocItem.current?.scrollIntoView({ block: "center" }))
  }, [tocOpen])

  return (
    <div
      id={READER_ROOT_ID}
      ref={rootRef}
      suppressHydrationWarning
      className="oqish flex min-h-dvh flex-col transition-colors duration-300"
    >
      <InlineScript html={SETTINGS_INLINE_SCRIPT} />

      <header className="sticky top-0 z-30 border-b border-[var(--r-border)] bg-[var(--r-panel)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-1 px-2 sm:px-4">
          <Link
            href={`/kitob/${book.id}`}
            aria-label={t("Kitob sahifasiga qaytish")}
            className="flex size-10 shrink-0 items-center justify-center rounded-lg sm:size-11 text-[var(--r-muted)] hover:bg-[var(--r-accent-soft)] hover:text-[var(--r-text)]"
          >
            <ChevronLeft className="size-5" />
          </Link>
          <div className="min-w-0 flex-1 px-1 leading-tight">
            <p className="truncate font-heading text-[15px] font-semibold">{book.nomi}</p>
            <p className="truncate text-xs text-[var(--r-muted)]">
              {book.muallif}
              {bob > 0 && ` · ${t("{n}-bob", { n: `${bob}/${jami}` })}`}
            </p>
          </div>
          <BobSuhbat bookId={book.id} mundarija={mundarija} />
          <OvozliOqish bookId={book.id} matnTili={book.matnTili} />
          <BelgilarPanel bookId={book.id} />
          <TopButton label={t("Mundarija")} onClick={() => setTocOpen(true)}>
            <List className="size-5" />
          </TopButton>
          <TopButton label={t("O'qish sozlamalari")} onClick={() => setSettingsOpen(true)}>
            <Settings2 className="size-5" />
          </TopButton>
        </div>
      </header>

      {children}

      {/* Mundarija */}
      <Sheet open={tocOpen} onOpenChange={setTocOpen}>
        <SheetContent side="left" className="w-[85vw] max-w-sm gap-0">
          <SheetHeader className="border-b pt-5">
            <SheetTitle className="font-heading text-lg">{t("Mundarija")}</SheetTitle>
            <SheetDescription className="truncate">
              {book.nomi} · {t("{n} bob", { n: mundarija.length })}
            </SheetDescription>
          </SheetHeader>
          <nav aria-label={t("Mundarija")} className="flex-1 overflow-y-auto p-2">
            <ol className="flex flex-col">
              {mundarija.map((sarlavha, i) => {
                const n = i + 1
                const current = n === bob
                return (
                  <li key={n}>
                    <Link
                      ref={current ? currentTocItem : undefined}
                      href={`/oqish/${book.id}?bob=${n}`}
                      onClick={() => setTocOpen(false)}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "flex gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-muted",
                        current && "bg-primary/15 font-semibold text-zar"
                      )}
                    >
                      <span className="w-6 shrink-0 text-right text-xs leading-5 text-muted-foreground tabular-nums">{n}</span>
                      <span className="line-clamp-2">{sarlavha}</span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </nav>
          <div className="flex flex-col gap-2 border-t p-3">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Download className="size-3.5" /> {t("Yuklab olish")}
            </p>
            <div className="grid grid-cols-3 gap-2">
              <a
                href={`/api/kitob/${book.id}/epub`}
                download
                className="flex h-10 items-center justify-center rounded-lg border text-sm font-medium hover:bg-muted"
              >
                EPUB
              </a>
              <Link
                href={`/chop/${book.id}`}
                className="flex h-10 items-center justify-center rounded-lg border text-sm font-medium hover:bg-muted"
              >
                PDF
              </Link>
              <a
                href={`/api/kitob/${book.id}/txt`}
                download
                className="flex h-10 items-center justify-center rounded-lg border text-sm font-medium hover:bg-muted"
              >
                TXT
              </a>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Sozlamalar */}
      <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
        <SheetContent side="right" className="w-[85vw] max-w-sm gap-0 overflow-y-auto">
          <SheetHeader className="border-b pt-5">
            <SheetTitle className="font-heading text-lg">{t("O'qish sozlamalari")}</SheetTitle>
            <SheetDescription>{t("Sozlamalar shu qurilmada saqlanadi.")}</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-6 p-4">
            <Field label={t("Shrift kattaligi")}>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon-lg"
                  className="size-11"
                  aria-label={t("Kichikroq")}
                  disabled={settings.size <= MIN_SIZE}
                  onClick={() => updateSettings({ size: settings.size - 1 })}
                >
                  <Minus />
                </Button>
                <div className="flex-1 text-center">
                  <span className="font-heading text-2xl font-bold tabular-nums">{settings.size}</span>
                  <span className="ml-1 text-xs text-muted-foreground">px</span>
                </div>
                <Button
                  variant="outline"
                  size="icon-lg"
                  className="size-11"
                  aria-label={t("Kattaroq")}
                  disabled={settings.size >= MAX_SIZE}
                  onClick={() => updateSettings({ size: settings.size + 1 })}
                >
                  <Plus />
                </Button>
              </div>
              <input
                type="range"
                min={MIN_SIZE}
                max={MAX_SIZE}
                step={1}
                value={settings.size}
                onChange={(e) => updateSettings({ size: Number(e.target.value) })}
                aria-label={t("Shrift kattaligi")}
                className="mt-3 w-full accent-[#d4a24c]"
              />
            </Field>

            <Field label={t("Rang rejimi")}>
              <Segment<Tema>
                value={settings.tema}
                options={TEMA_LABEL}
                onChange={(tema) => updateSettings({ tema })}
                swatch={{ kun: "#fdfbf6", sepiya: "#f4ecd8", tun: "#0b1324" }}
              />
            </Field>

            <Field label={t("Shrift turi")}>
              <Segment<Shrift> value={settings.font} options={SHRIFT_LABEL} onChange={(font) => updateSettings({ font })} fontPreview />
            </Field>

            <Field label={t("Qatorlar orasi")}>
              <Segment<Qator> value={settings.line} options={QATOR_LABEL} onChange={(line) => updateSettings({ line })} />
            </Field>

            <Field label={t("Ustun kengligi")}>
              <Segment<Kenglik> value={settings.width} options={KENGLIK_LABEL} onChange={(width) => updateSettings({ width })} />
            </Field>

            <Separator />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("Klaviatura:")} <kbd className="rounded border px-1">←</kbd> / <kbd className="rounded border px-1">→</kbd> —{" "}
              {t("bob almashtirish")}, <kbd className="rounded border px-1">Esc</kbd> — {t("panellarni yopish.")}
            </p>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

/** Yuqori paneldagi belgili tugma */
function TopButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex size-10 shrink-0 items-center justify-center rounded-lg sm:size-11 text-[var(--r-muted)] transition-colors hover:bg-[var(--r-accent-soft)] hover:text-[var(--r-text)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      {children}
    </button>
  )
}

/** Sozlamalar panelidagi bitta bo'lim (sarlavha va boshqaruv elementi) */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      {children}
    </fieldset>
  )
}

/** Bir nechta variantdan bittasini tanlash tugmalari (masalan, kun / sepiya / tun) */
function Segment<T extends string>({
  value,
  options,
  onChange,
  swatch,
  fontPreview,
}: {
  value: T
  options: Record<T, string>
  onChange: (v: T) => void
  swatch?: Record<T, string>
  fontPreview?: boolean
}) {
  const tr = useT()
  const entries = Object.entries(options) as [T, string][]
  return (
    <div role="radiogroup" className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${entries.length}, minmax(0, 1fr))` }}>
      {entries.map(([key, label]) => {
        const active = key === value
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(key)}
            className={cn(
              "flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-2 text-sm transition-colors",
              active ? "border-primary bg-primary/15 font-semibold text-zar" : "hover:bg-muted"
            )}
            style={
              fontPreview ? { fontFamily: key === "serif" ? "var(--font-noto-serif), serif" : "var(--font-inter), sans-serif" } : undefined
            }
          >
            {swatch && <span className="size-3.5 shrink-0 rounded-full border border-black/20" style={{ background: swatch[key] }} />}
            {tr(label)}
          </button>
        )
      })}
    </div>
  )
}
