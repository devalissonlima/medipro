import * as React from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface DialogContextValue {
  onClose?: () => void
}

const DialogContext = React.createContext<DialogContextValue>({})

interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}

function Dialog({ open, onOpenChange, children }: DialogProps) {
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onOpenChange(false)
      }
    }
    if (open) {
      document.body.style.overflow = "hidden"
      window.addEventListener("keydown", handleKeyDown)
    } else {
      document.body.style.overflow = "unset"
    }
    return () => {
      document.body.style.overflow = "unset"
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [open, onOpenChange])

  if (!open) return null

  return (
    <DialogContext.Provider value={{ onClose: () => onOpenChange(false) }}>
      <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6">
        <div
          className="fixed inset-0 bg-black/65 backdrop-blur-sm transition-opacity animate-in fade-in duration-150"
          onClick={() => onOpenChange(false)}
        />
        <div className="relative z-50 w-full flex items-end md:items-center justify-center pointer-events-none animate-in slide-in-from-bottom-6 md:slide-in-from-bottom-0 md:zoom-in-95 duration-200 md:duration-150">
          {children}
        </div>
      </div>
    </DialogContext.Provider>
  )
}

interface DialogContentProps extends React.HTMLAttributes<HTMLDivElement> {
  onClose?: () => void
  children: React.ReactNode
}

function DialogContent({
  className,
  children,
  onClose,
  style,
  ...props
}: DialogContentProps) {
  const ctx = React.useContext(DialogContext)
  const effectiveClose = onClose ?? ctx.onClose
  const touchStartYRef = React.useRef<number | null>(null)
  const [dragOffsetY, setDragOffsetY] = React.useState(0)

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return
    const currentY = e.touches[0]?.clientY ?? touchStartYRef.current
    const delta = Math.max(0, currentY - touchStartYRef.current)
    setDragOffsetY(delta)
  }

  const handleTouchEnd = () => {
    if (dragOffsetY > 72 && effectiveClose) {
      effectiveClose()
    }
    touchStartYRef.current = null
    setDragOffsetY(0)
  }

  return (
    <div
      style={
        dragOffsetY > 0
          ? {
              ...style,
              transform: `translateY(${dragOffsetY}px)`,
              transition: "none",
            }
          : style
      }
      className={cn(
        "pointer-events-auto relative mx-auto w-full max-w-lg max-h-[92dvh] md:max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-2xl rounded-b-none md:rounded-2xl border-t md:border border-border bg-card px-4 pt-0 pb-4 md:p-7 text-card-foreground shadow-elevated transition-transform duration-150",
        className
      )}
      {...props}
    >
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="md:hidden shrink-0 flex justify-center pt-2.5 pb-2 touch-none select-none cursor-grab active:cursor-grabbing"
        aria-hidden="true"
      >
        <div className="h-1.5 w-10 rounded-full bg-muted-foreground/30" />
      </div>

      {onClose && (
        <Button
          type="button"
          variant="unstyled"
          size="auto"
          onClick={onClose}
          className="absolute right-3 top-3 md:right-4 md:top-4 z-10 flex h-10 w-10 md:h-8 md:w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          aria-label="Fechar"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </Button>
      )}
      {children}
    </div>
  )
}

function DialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col space-y-1.5 text-left mb-4 md:mb-5 pr-10 md:pr-8", className)}
      {...props}
    />
  )
}

function DialogTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn(
        "font-display text-lg md:text-xl font-bold tracking-tight text-foreground",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-xs text-muted-foreground leading-relaxed", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-10 -mx-4 -mb-4 mt-5 flex flex-col-reverse gap-2 border-t border-border bg-card/95 backdrop-blur-sm px-4 pt-3 pb-[calc(0.875rem+env(safe-area-inset-bottom))] [&>button]:w-full [&>button]:min-h-11 md:static md:mx-0 md:mb-0 md:mt-6 md:flex-row md:justify-end md:gap-0 md:space-x-2 md:bg-transparent md:backdrop-blur-none md:px-0 md:pt-5 md:pb-0 md:[&>button]:w-auto md:[&>button]:min-h-0",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
}
