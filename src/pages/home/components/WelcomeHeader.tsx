import React from "react"
import { Calendar } from "lucide-react"

interface WelcomeHeaderProps {
  greeting: string
  formattedDate: string
  contextualSubtitle: string
  pendingCount?: number
}

export const WelcomeHeader: React.FC<WelcomeHeaderProps> = ({
  greeting,
  formattedDate,
  contextualSubtitle,
}) => {
  return (
    <div className="relative overflow-hidden flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:px-6 sm:py-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1 bg-primary"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none -right-16 -top-16 absolute h-44 w-44 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative space-y-1 pl-2">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
          {greeting}
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {contextualSubtitle}
        </p>
      </div>

      <div className="relative flex items-center gap-2 self-start rounded-xl border border-border bg-muted/60 px-3.5 py-2 text-xs font-medium text-muted-foreground shadow-2xs sm:self-auto shrink-0">
        <Calendar className="h-3.5 w-3.5 text-primary shrink-0" strokeWidth={1.75} />
        <span className="capitalize text-foreground font-semibold tabular-nums">
          {formattedDate}
        </span>
      </div>
    </div>
  )
}
