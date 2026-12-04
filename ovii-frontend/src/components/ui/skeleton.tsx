import { cn } from "@/lib/utils"

/** Shimmering placeholder block used for loading states. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        "rounded-lg bg-[linear-gradient(90deg,var(--muted)_0px,#e8eaf3_80px,var(--muted)_160px)] bg-[length:800px_100%] animate-shimmer",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
