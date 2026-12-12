"use client"

import { EllipsisVertical, Send } from "lucide-react"

import { useT } from "@/components/til-provider"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

/** Adminning Telegram profili */
export const ADMIN_TELEGRAM = "ahadovoff"

/** Sarlavhadagi uch nuqta: Telegram — adminga yozish */
export function MurojaatMenu() {
  const t = useT()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t("Qo'shimcha menyu")} />}>
        <EllipsisVertical />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem render={<a href={`https://t.me/${ADMIN_TELEGRAM}`} target="_blank" rel="noopener noreferrer" />}>
          <Send />
          <span className="flex flex-col">
            <span className="font-medium">Telegram</span>
            <span className="text-xs text-muted-foreground">@{ADMIN_TELEGRAM}</span>
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
