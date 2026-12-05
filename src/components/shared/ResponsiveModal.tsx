import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

export interface ResponsiveModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  icon?: React.ReactNode
  footer?: React.ReactNode
  maxWidthClassName?: string
  bodyClassName?: string
  children: React.ReactNode
  asForm?: boolean
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void
}

export function ResponsiveModal({
  open,
  onOpenChange,
  title,
  description,
  icon,
  footer,
  maxWidthClassName = "md:max-w-lg",
  bodyClassName,
  children,
  asForm = false,
  onSubmit,
}: ResponsiveModalProps) {
  const handleClose = () => onOpenChange(false)

  const headerNode = (
    <div className="shrink-0 border-b border-border bg-card px-4 pb-3.5 pt-1 md:px-6 md:pb-4 md:pt-6">
      <DialogHeader className="mb-0 pr-10 md:pr-8">
        <div className="flex items-start gap-2.5">
          {icon && <div className="shrink-0 mt-0.5">{icon}</div>}
          <div className="min-w-0 flex-1 space-y-1">
            <DialogTitle className="leading-snug">{title}</DialogTitle>
            {description && (
              <DialogDescription>{description}</DialogDescription>
            )}
          </div>
        </div>
      </DialogHeader>
    </div>
  )

  const bodyNode = (
    <div
      className={cn(
        "flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 md:px-6 md:py-5",
        bodyClassName
      )}
    >
      {children}
    </div>
  )

  const footerNode = footer ? (
    <div className="shrink-0 border-t border-border bg-card/95 backdrop-blur-sm px-4 pt-3 pb-[calc(0.875rem+env(safe-area-inset-bottom))] md:bg-muted/30 md:backdrop-blur-none md:px-6 md:py-4 flex flex-col-reverse gap-2 [&>button]:w-full [&>button]:min-h-11 md:flex-row md:items-center md:justify-end md:gap-2.5 md:[&>button]:w-auto md:[&>button]:min-h-0">
      {footer}
    </div>
  ) : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onClose={handleClose}
        className={cn(
          "flex flex-col p-0 md:p-0 overflow-hidden",
          maxWidthClassName
        )}
      >
        {asForm ? (
          <form
            onSubmit={onSubmit}
            className="flex flex-col min-h-0 flex-1 overflow-hidden"
          >
            {headerNode}
            {bodyNode}
            {footerNode}
          </form>
        ) : (
          <div className="flex flex-col min-h-0 flex-1 overflow-hidden">
            {headerNode}
            {bodyNode}
            {footerNode}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
