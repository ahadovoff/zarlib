"use client"

import { Snowflake } from "lucide-react"

import { Button } from "@/components/ui/button"

/** Qor yog'ishini yoqadi/o'chiradi (html.qor-yoq), tanlov localStorage da saqlanadi */
export function QorTugma() {
  function toggle() {
    const yoq = !document.documentElement.classList.contains("qor-yoq")
    document.documentElement.classList.toggle("qor-yoq", yoq)
    try {
      localStorage.setItem("zarlib-qor", yoq ? "off" : "on")
    } catch {}
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label="Qor yog'ishini yoqish yoki o'chirish"
      title="Qor: yoqish / o'chirish"
      className="qor-tugma"
    >
      {/* Holat CSS orqali ko'rsatiladi (globals.css: html.qor-yoq .qor-tugma) — server va mijoz HTML'i bir xil */}
      <Snowflake />
    </Button>
  )
}
