import type { LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface MobileFabProps {
  label: string
  icon: LucideIcon
  onClick: () => void
  disabled?: boolean
  className?: string
}

export function MobileFab({
  label,
  icon: Icon,
  onClick,
  disabled = false,
  className,
}: MobileFabProps) {
  return (
    <Button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 inline-flex h-12 min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-elevated hover:bg-primary/95 active:scale-95 transition-transform md:hidden print:hidden",
        className
      )}
    >
      <Icon className="h-4 w-4 shrink-0" strokeWidth={2.25} />
      <span>{label}</span>
    </Button>
  )
}
