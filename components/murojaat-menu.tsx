"use client"

import { buttonVariants } from "@/components/ui/button"

/** Adminning Telegram profili */
export const ADMIN_TELEGRAM = "ahadovoff"

/** Telegram belgisi (ko'k doira ichida qog'oz samolyotcha) */
function TelegramBelgi({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="12" fill="#26A5E4" />
      <path
        fill="#fff"
        d="M5.5 11.8l11-4.3c.5-.2 1 .1.8.9l-1.9 8.9c-.1.6-.5.8-1 .5l-2.9-2.1-1.4 1.3c-.2.2-.3.3-.6.3l.2-3 5.4-4.9c.2-.2 0-.3-.3-.1l-6.7 4.2-2.9-.9c-.6-.2-.6-.6.1-.9z"
      />
    </svg>
  )
}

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
