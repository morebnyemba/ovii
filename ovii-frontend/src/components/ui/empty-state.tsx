import { cn } from "@/lib/utils"

interface EmptyStateProps {
  icon?: React.ComponentType<{ className?: string }>
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  tone?: "neutral" | "danger"
  className?: string
}

/** Friendly placeholder for empty lists and recoverable errors. */
function EmptyState({ icon: Icon, title, description, action, tone = "neutral", className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-10 text-center", className)}>
      {Icon && (
        <div
          className={cn(
            "mb-4 flex size-14 items-center justify-center rounded-2xl",
            tone === "danger" ? "bg-destructive/10 text-destructive" : "bg-secondary text-ovii-indigo/60"
          )}
        >
          <Icon className="size-6" />
        </div>
      )}
      <p className="font-semibold text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export { EmptyState }
