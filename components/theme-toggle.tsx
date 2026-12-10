"use client"

import { Moon, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"

/** Yorug'/qorong'i mavzuni almashtiradi va tanlovni localStorage da saqlaydi */
export function ThemeToggle() {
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
      aria-label="Mavzuni almashtirish"
      title="Yorug' / qorong'i mavzu"
    >
      {/* Ikonka CSS orqali tanlanadi — server va mijoz HTML'i bir xil qoladi */}
      <Sun className="hidden dark:block" />
      <Moon className="dark:hidden" />
    </Button>
  )
}
