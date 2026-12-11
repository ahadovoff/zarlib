"use client"

import Link from "next/link"
import { useEffect } from "react"
import { ChevronLeft, FileDown } from "lucide-react"

/** Chop etish sahifasining yuqori paneli (bosmada ko'rinmaydi). Sahifa ochilgach chop etish oynasini o'zi ochadi. */
export function ChopPanel({ nomi, orqaga }: { nomi: string; orqaga: string }) {
  useEffect(() => {
    const t = setTimeout(() => {
      void document.fonts.ready.then(() => window.print())
    }, 600)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="chop-panel">
      <Link href={orqaga} className="chop-orqaga">
        <ChevronLeft className="size-4" /> Orqaga
      </Link>
      <div className="chop-yordam">
        <b>&ldquo;{nomi}&rdquo; — PDF</b>
        <span>
          Ochilgan oynada printer o&apos;rniga <b>&ldquo;PDF sifatida saqlash&rdquo;</b> (Save as PDF) ni tanlang va
          &ldquo;Saqlash&rdquo; ni bosing.
        </span>
      </div>
      <button type="button" onClick={() => window.print()} className="chop-tugma">
        <FileDown className="size-4" /> PDF sifatida saqlash
      </button>
    </div>
  )
}
