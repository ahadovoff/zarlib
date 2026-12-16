import { cn } from "cn"

/** Yuklanayotgan joy uchun kulrang miltillovchi blok (shadcn/ui) */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  )
}

export { Skeleton }
