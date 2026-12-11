"use client"

import Link from "next/link"
import { BookText, ChevronDown, Download, FileText, Printer } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

/** Kitobni yuklab olish menyusi: EPUB (telefon / o'qigich), PDF (chop etish oynasi orqali), TXT */
export function YuklabOlish({ bookId, className }: { bookId: string; className?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        id="yuklab-olish"
        className={cn(buttonVariants({ variant: "ghost", size: "lg", className: "h-11 scroll-mt-24 px-4 text-base" }), className)}
      >
        <Download /> Yuklab olish <ChevronDown className="size-4 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Qaysi formatda?</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuItem render={<a href={`/api/kitob/${bookId}/epub`} download />} className="items-start py-2">
          <BookText className="mt-0.5" />
          <span className="flex flex-col">
            <span className="font-medium">EPUB</span>
            <span className="text-xs text-muted-foreground">Telefon, planshet va elektron kitob o&apos;qigichlar uchun</span>
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href={`/chop/${bookId}`} />} className="items-start py-2">
          <Printer className="mt-0.5" />
          <span className="flex flex-col">
            <span className="font-medium">PDF</span>
            <span className="text-xs text-muted-foreground">Chop etish oynasida &ldquo;PDF sifatida saqlash&rdquo;</span>
          </span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<a href={`/api/kitob/${bookId}/txt`} download />} className="items-start py-2">
          <FileText className="mt-0.5" />
          <span className="flex flex-col">
            <span className="font-medium">TXT</span>
            <span className="text-xs text-muted-foreground">Oddiy matn — istalgan qurilmada ochiladi</span>
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
