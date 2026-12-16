"use client"

import { Moon, Sun } from "lucide-react"

import { useT } from "@/components/til-provider"
import { Button } from "@/components/ui/button"

/** Yorug'/qorong'i mavzuni almashtiradi va tanlovni localStorage da saqlaydi */
export function ThemeToggle() {
  const t = useT()
  /** Kunduzgi va tungi rejimni almashtiradi va tanlovni eslab qoladi */
  function toggle() {
    const dark = !document.documentElement.classList.contains("dark")
    document.documentElement.classList.toggle("dark", dark)
    try {
      localStorage.setItem("zarlib-mavzu", dark ? "dark" : "light")
    } catch {}
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={t("Mavzuni almashtirish")}
      title={t("Yorug' / qorong'i mavzu")}
    >
      {/* Ikonka CSS orqali tanlanadi — server va mijoz HTML'i bir xil qoladi */}
      <Sun className="hidden dark:block" />
      <Moon className="dark:hidden" />
    </Button>
  )
}
