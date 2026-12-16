import { cn } from "@/lib/utils"

/** ZARLIB belgisi: ochiq kitob + kichik tilla yulduz */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn("size-8", className)}
    >
      {/* Ochiq kitob */}
      <path
        d="M20 13.5c-3.6-2.4-8.3-3.3-14-3v19c5.7-.3 10.4.6 14 3 3.6-2.4 8.3-3.3 14-3v-19c-5.7-.3-10.4.6-14 3Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M20 13.5v19" stroke="currentColor" strokeWidth="2" />
      <path
        d="M10 16c2.6 0 4.8.5 6.6 1.4M10 20.5c2.6 0 4.8.5 6.6 1.4M30 16c-2.6 0-4.8.5-6.6 1.4M30 20.5c-2.6 0-4.8.5-6.6 1.4"
        stroke="currentColor"
        strokeOpacity=".45"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Tilla yulduz */}
      <path
        d="M20 2.5l1.35 3.15L24.5 7l-3.15 1.35L20 11.5l-1.35-3.15L15.5 7l3.15-1.35L20 2.5Z"
        fill="#D4A24C"
      />
    </svg>
  )
}

/** ZARLIB logotipi (kitob belgisi va nomi), bosh sahifaga havola */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-foreground", className)}>
      <LogoMark />
      <span className="font-heading text-xl font-bold tracking-[0.12em]">
        ZAR<span className="text-zar">LIB</span>
      </span>
    </span>
  )
}
