"use client"

import { ADMIN_TELEGRAM, TelegramBelgi } from "@/components/ijtimoiy-belgilar"
import { buttonVariants } from "@/components/ui/button"

/** Sarlavhadagi Telegram belgisi: bosilsa adminning Telegram profili ochiladi */
export function MurojaatMenu() {
  return (
    <a
      href={`https://t.me/${ADMIN_TELEGRAM}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Telegram: @${ADMIN_TELEGRAM}`}
      title={`Telegram: @${ADMIN_TELEGRAM}`}
      className={buttonVariants({ variant: "ghost", size: "icon" })}
    >
      <TelegramBelgi className="size-5" />
    </a>
  )
}
