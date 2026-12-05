import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  actionLabel?: string
  actionIcon?: LucideIcon
  onAction?: () => void
  secondaryAction?: ReactNode
  compact?: boolean
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionIcon: ActionIcon,
  onAction,
  secondaryAction,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-dashed border-border bg-card/60 text-center flex flex-col items-center justify-center",
        compact ? "px-5 py-8" : "px-6 py-12",
        className
      )}
    >
      <div
        className={cn(
          "flex items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 mb-3.5",
          compact ? "h-11 w-11" : "h-12 w-12"
        )}
      >
        <Icon
          className={compact ? "h-5 w-5" : "h-6 w-6"}
          strokeWidth={1.75}
        />
      </div>

      <h3 className="font-display text-base font-bold text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-md leading-relaxed">
        {description}
      </p>

      {(actionLabel && onAction) || secondaryAction ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <Button type="button" onClick={onAction} className="gap-2">
              {ActionIcon && <ActionIcon className="h-4 w-4" strokeWidth={1.75} />}
              <span>{actionLabel}</span>
            </Button>
          )}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  )
}
