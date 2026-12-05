import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export type KpiCardTone =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info"

const ICON_TONE_CLASSES: Record<KpiCardTone, string> = {
  default:
    "bg-secondary text-foreground border-border",
  primary:
    "bg-primary/10 text-primary border-primary/25",
  success:
    "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  warning:
    "bg-amber-500/10 text-amber-800 border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  danger:
    "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
  info:
    "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
}

export interface KpiCardProps {
  label: string
  value: ReactNode
  subtitle?: ReactNode
  badge?: ReactNode
  icon: LucideIcon
  tone?: KpiCardTone
  loading?: boolean
  onClick?: () => void
  className?: string
}

export function KpiCard({
  label,
  value,
  subtitle,
  badge,
  icon: Icon,
  tone = "default",
  loading = false,
  onClick,
  className,
}: KpiCardProps) {
  if (loading) {
    return (
      <div
        className={cn(
          "h-full min-h-[96px] md:min-h-[124px] flex flex-col justify-between rounded-xl border border-border bg-card p-3.5 md:p-5 shadow-card",
          className
        )}
      >
        <div className="flex items-start justify-between gap-2 md:gap-3">
          <div className="space-y-2 md:space-y-2.5 flex-1">
            <Skeleton className="h-3 w-20 md:w-24" />
            <Skeleton className="h-6 md:h-7 w-24 md:w-28" />
          </div>
          <Skeleton className="h-8 w-8 md:h-10 md:w-10 rounded-lg shrink-0" />
        </div>
        <Skeleton className="h-3 w-28 md:w-36 mt-3 md:mt-4" />
      </div>
    )
  }

  const content = (
    <>
      <div className="flex items-start justify-between gap-2 md:gap-3">
        <div className="min-w-0 flex-1 space-y-1 md:space-y-1.5">
          <p className="text-[10px] md:text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">
            {label}
          </p>
          <div className="font-display text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-foreground tabular-nums leading-tight break-words">
            {value}
          </div>
        </div>

        <span
          className={cn(
            "flex h-8 w-8 md:h-10 md:w-10 shrink-0 items-center justify-center rounded-lg border transition-colors",
            ICON_TONE_CLASSES[tone]
          )}
        >
          <Icon className="h-4 w-4 md:h-[18px] md:w-[18px]" strokeWidth={1.75} />
        </span>
      </div>

      {(subtitle || badge) && (
        <div className="mt-2.5 pt-2 md:mt-4 md:pt-3 border-t border-border/60 flex items-center justify-between gap-2 text-[11px] md:text-xs text-muted-foreground tabular-nums">
          <div className="min-w-0 flex-1 truncate">{subtitle}</div>
          {badge && <div className="shrink-0">{badge}</div>}
        </div>
      )}
    </>
  )

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "group h-full min-h-[96px] md:min-h-[124px] w-full flex flex-col justify-between rounded-xl border border-border bg-card p-3.5 md:p-5 text-left shadow-card transition-all hover:border-primary/50 hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className
        )}
      >
        {content}
      </button>
    )
  }

  return (
    <div
      className={cn(
        "h-full min-h-[96px] md:min-h-[124px] flex flex-col justify-between rounded-xl border border-border bg-card p-3.5 md:p-5 shadow-card",
        className
      )}
    >
      {content}
    </div>
  )
}
