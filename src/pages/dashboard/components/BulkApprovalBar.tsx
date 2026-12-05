import { CheckCircle2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatCurrency } from "@/utils/calculations"

interface BulkApprovalBarProps {
  selectedCount: number
  totalAmount: number
  isSubmitting?: boolean
  onClearSelection: () => void
  onBulkApprove: () => void
}

export function BulkApprovalBar({
  selectedCount,
  totalAmount,
  isSubmitting = false,
  onClearSelection,
  onBulkApprove,
}: BulkApprovalBarProps) {
  if (selectedCount === 0) return null

  return (
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-6 left-1/2 -translate-x-1/2 z-30 w-full max-w-2xl px-4 animate-in slide-in-from-bottom-5 duration-200">
      <div
        data-sidebar="true"
        className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl bg-sidebar text-sidebar-foreground p-4 shadow-elevated border border-sidebar-border"
      >
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-xs shrink-0 tabular-nums">
            {selectedCount}
          </div>
          <div>
            <p className="text-xs font-semibold text-sidebar-foreground tabular-nums">
              {selectedCount}{" "}
              {selectedCount === 1
                ? "medição selecionada"
                : "medições selecionadas"}
            </p>
            <p className="text-xs text-sidebar-muted">
              Total consolidado:{" "}
              <strong className="text-emerald-400 font-mono text-sm tabular-nums">
                {formatCurrency(totalAmount)}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isSubmitting}
            onClick={onClearSelection}
            className="flex-1 sm:flex-none min-h-11 md:min-h-0 md:h-9 text-xs text-sidebar-muted hover:text-sidebar-foreground hover:bg-sidebar-accent px-3"
          >
            <X className="h-3.5 w-3.5 mr-1" strokeWidth={1.75} />
            Desmarcar
          </Button>

          <Button
            type="button"
            size="sm"
            disabled={isSubmitting}
            onClick={onBulkApprove}
            className="flex-1 sm:flex-none min-h-11 md:min-h-0 md:h-9 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-4 shadow-2xs gap-1.5"
          >
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
            <span>
              {isSubmitting
                ? "Aprovando..."
                : `Aprovar Selecionadas (${selectedCount})`}
            </span>
          </Button>
        </div>
      </div>
    </div>
  )
}
