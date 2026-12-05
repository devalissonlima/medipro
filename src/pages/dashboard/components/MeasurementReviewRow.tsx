import { useState } from "react"
import {
  Calendar,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MeasurementStatusBadge } from "@/pages/measurements/components/MeasurementStatusBadge"
import type { Measurement } from "@/types/measurement"
import { formatCurrency } from "@/utils/calculations"
import { isMeasurementPendingStatus } from "@/utils/measurementMappers"
import { MeasurementDetailView } from "./MeasurementDetailView"

interface MeasurementReviewRowProps {
  measurement: Measurement
  isSelected: boolean
  isReviewing?: boolean
  onToggleSelect: (id: string) => void
  onApprove: (
    id: string,
    itemDecisions?: Record<string, "approved" | "rejected" | undefined>
  ) => void
  onRequestRework: (id: string) => void
}

export function MeasurementReviewRow({
  measurement,
  isSelected,
  isReviewing = false,
  onToggleSelect,
  onApprove,
  onRequestRework,
}: MeasurementReviewRowProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const isPending = isMeasurementPendingStatus(measurement.status)
  const itemsCount = measurement.itemsCount ?? measurement.items.length
  const hasCosts =
    (measurement.costsCount ?? 0) > 0 || measurement.costsTotal > 0

  const collaboratorInitials = (
    measurement.collaboratorName ||
    measurement.clientName ||
    "MP"
  )
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

  return (
    <div
      className={`rounded-xl border transition-all duration-150 overflow-hidden ${
        isSelected
          ? "border-primary/60 bg-primary/5 shadow-card"
          : "border-border bg-card hover:border-primary/35 shadow-2xs"
      }`}
    >
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between p-3.5 sm:p-4 gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="flex items-center pt-0.5 sm:pt-0">
            <Input
              type="checkbox"
              checked={isSelected}
              disabled={!isPending}
              onChange={() => onToggleSelect(measurement.id)}
              aria-label={`Selecionar medição ${measurement.title}`}
            />
          </div>

          <Avatar
            size="sm"
            className="shrink-0 border border-border bg-muted font-bold text-foreground"
          >
            <AvatarImage
              src={measurement.collaboratorAvatar}
              alt={measurement.collaboratorName}
            />
            <AvatarFallback>{collaboratorInitials}</AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {measurement.code && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border border-border bg-muted text-foreground">
                  {measurement.code}
                </span>
              )}
              <span className="font-bold text-foreground text-sm truncate max-w-sm">
                {measurement.title}
              </span>
              <span className="text-border hidden sm:inline">•</span>
              <span className="text-xs text-muted-foreground font-medium truncate">
                {measurement.collaboratorName || "Instalador da Obra"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1 font-mono tabular-nums">
                <Calendar className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                {measurement.date}
              </span>

              <span className="inline-flex items-center rounded-md border border-border bg-muted/70 px-1.5 py-0.5 text-[10px] font-semibold text-foreground/85 tabular-nums">
                {itemsCount} {itemsCount === 1 ? "serviço" : "serviços"}
              </span>

              {hasCosts && (
                <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/25 px-1.5 py-0.5 text-[10px] font-semibold">
                  <Car className="h-2.5 w-2.5" strokeWidth={1.75} />
                  Despesas inclusas
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto pt-2 md:pt-0 border-t md:border-t-0 border-border/60">
          <div className="text-left md:text-right">
            <span className="text-[11px] text-muted-foreground block font-medium">
              Valor Total
            </span>
            <span className="text-base sm:text-lg font-bold text-foreground font-mono tracking-tight tabular-nums">
              {formatCurrency(measurement.grandTotal)}
            </span>
          </div>

          <div className="shrink-0">
            <MeasurementStatusBadge status={measurement.status} />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isPending && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isReviewing}
                  onClick={() => onApprove(measurement.id)}
                  className="h-8 w-8 p-0 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 rounded-lg"
                  title="Aprovação rápida"
                >
                  <Check className="h-4 w-4" strokeWidth={1.75} />
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isReviewing}
                  onClick={() => onRequestRework(measurement.id)}
                  className="h-8 w-8 p-0 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 rounded-lg"
                  title="Solicitar ajuste / revisão"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Button>
              </>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className={`h-8 px-2.5 text-xs font-semibold rounded-lg gap-1 transition-colors ${
                isExpanded
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
              }`}
              title="Auditoria detalhada inline"
            >
              <span>{isExpanded ? "Recolher" : "Auditar"}</span>
              {isExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </Button>
          </div>
        </div>
      </div>

      {isExpanded && (
        <MeasurementDetailView
          measurement={measurement}
          onApprove={onApprove}
          onRequestRework={onRequestRework}
        />
      )}
    </div>
  )
}
