"use client"

import Link from "next/link"
import { useEffect } from "react"
import { ChevronLeft, FileDown } from "lucide-react"

import { useT } from "@/components/til-provider"

/** Chop etish sahifasining yuqori paneli (bosmada ko'rinmaydi). Sahifa ochilgach chop etish oynasini o'zi ochadi. */
export function ChopPanel({ nomi, orqaga }: { nomi: string; orqaga: string }) {
  const tr = useT()
  useEffect(() => {
    const t = setTimeout(() => {
      void document.fonts.ready.then(() => window.print())
    }, 600)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="chop-panel">
      <Link href={orqaga} className="chop-orqaga">
        <ChevronLeft className="size-4" /> {tr("Orqaga")}
      </Link>
      <div className="chop-yordam">
        <b>&ldquo;{nomi}&rdquo; — PDF</b>
        <span>
          {tr("Ochilgan oynada printer o'rniga “PDF sifatida saqlash” (Save as PDF) ni tanlang va “Saqlash” ni bosing.")}
        </span>
      </div>
      <button type="button" onClick={() => window.print()} className="chop-tugma">
        <FileDown className="size-4" /> {tr("PDF sifatida saqlash")}
      </button>
    </div>
  )
}
