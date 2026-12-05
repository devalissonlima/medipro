import { useState } from "react"
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Download,
  Pencil,
  Power,
  Ruler,
  Trash2,
} from "lucide-react"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import type { ServiceItem } from "@/types/service"
import { CATALOG_ITEM_TYPE_BADGES } from "@/types/service"
import { formatCurrency } from "@/utils/calculations"

interface ServiceCardProps {
  service: ServiceItem
  canManage: boolean
  isPendingAction: boolean
  showImportAction?: boolean
  isImported?: boolean
  onImport?: (service: ServiceItem) => void
  onEdit: (service: ServiceItem) => void
  onToggleStatus: (service: ServiceItem) => void
  onDelete: (id: string) => void
}

const CATEGORY_COLORS: Record<string, string> = {
  Assentamento:
    "bg-amber-500/10 text-amber-800 border-amber-500/25 dark:text-amber-300",
  Corte: "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:text-sky-300",
  Acabamento:
    "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-300",
  Furação:
    "bg-violet-500/10 text-violet-700 border-violet-500/25 dark:text-violet-300",
  Instalação:
    "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:text-sky-300",
  Materiais:
    "bg-amber-500/10 text-amber-800 border-amber-500/25 dark:text-amber-300",
  "Equipe Auxiliar":
    "bg-violet-500/10 text-violet-700 border-violet-500/25 dark:text-violet-300",
  Outros: "bg-muted text-muted-foreground border-border",
}

export function ServiceCard({
  service,
  canManage,
  isPendingAction,
  showImportAction = false,
  isImported = false,
  onImport,
  onEdit,
  onToggleStatus,
  onDelete,
}: ServiceCardProps) {
  const [showConfirmDelete, setShowConfirmDelete] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)

  const categoryClass =
    CATEGORY_COLORS[service.category] || CATEGORY_COLORS.Outros
  const typeBadge = CATALOG_ITEM_TYPE_BADGES[service.itemType || "labor"]

  return (
    <Card
      className={`flex flex-col justify-between border-border bg-card shadow-card hover:shadow-elevated hover:border-primary/40 transition-all duration-200 relative group overflow-hidden ${
        !service.isActive ? "opacity-75" : ""
      }`}
    >
      <div
        className={`h-1 w-full transition-colors ${
          service.isActive
            ? "bg-border group-hover:bg-primary"
            : "bg-muted"
        }`}
      />

      <CardHeader className="p-5 pb-3 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className="font-semibold text-[11px] px-2 py-0.5 rounded-md border-border bg-secondary text-foreground"
            >
              {typeBadge.label}
            </Badge>
            <Badge
              variant="outline"
              className={`${categoryClass} font-medium text-[11px] px-2 py-0.5 rounded-md`}
            >
              {service.category}
            </Badge>
          </div>
          <div className="flex items-center gap-1 text-muted-foreground text-xs shrink-0 font-mono">
            <Ruler className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="font-semibold text-foreground">
              {service.unitSymbol}
            </span>
          </div>
        </div>

        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display font-bold text-foreground text-base leading-snug group-hover:text-primary transition-colors">
            {service.name}
          </h3>
          {!service.isActive && <StatusBadge status="inactive" size="sm" />}
        </div>

        {service.description && (
          <div>
            <p
              className={`text-xs text-muted-foreground leading-relaxed ${
                !isExpanded ? "line-clamp-2" : ""
              }`}
            >
              {service.description}
            </p>
            {service.description.length > 80 && (
              <Button
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => setIsExpanded(!isExpanded)}
                className="mt-1 text-[11px] font-medium text-primary flex items-center gap-0.5"
              >
                {isExpanded ? (
                  <>
                    Menos <ChevronUp className="h-3 w-3" strokeWidth={1.75} />
                  </>
                ) : (
                  <>
                    Mais detalhes{" "}
                    <ChevronDown className="h-3 w-3" strokeWidth={1.75} />
                  </>
                )}
              </Button>
            )}
          </div>
        )}
      </CardHeader>

      <CardContent className="p-5 pt-0 pb-3 space-y-3">
        {service.complexityTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {service.complexityTags.map((tag, idx) => (
              <span
                key={idx}
                className="inline-flex items-center rounded border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="rounded-lg bg-muted/50 border border-border p-3 flex items-baseline justify-between">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Preço Base:
          </span>
          <div className="text-right tabular-nums">
            <span className="text-lg font-bold text-foreground tracking-tight font-mono">
              {formatCurrency(service.basePrice ?? 0)}
            </span>
            <span className="text-xs font-mono text-muted-foreground ml-1">
              / {service.unitSymbol}
            </span>
          </div>
        </div>
      </CardContent>

      {canManage ? (
        <CardFooter className="p-3 sm:p-4 pt-2.5 border-t border-border bg-muted/30 flex items-center justify-end gap-2">
          {showConfirmDelete ? (
            <div className="flex items-center justify-between w-full gap-2 animate-in fade-in">
              <span className="text-xs text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                Excluir?
              </span>
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPendingAction}
                  className="h-7 text-xs px-2.5"
                  onClick={() => setShowConfirmDelete(false)}
                >
                  Não
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={isPendingAction}
                  className="h-7 text-xs px-2.5"
                  onClick={() => onDelete(service.id)}
                >
                  Sim
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isPendingAction}
                onClick={() => onEdit(service)}
                className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1 px-2"
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Editar</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isPendingAction}
                onClick={() => onToggleStatus(service)}
                className={`h-8 w-8 ${
                  service.isActive
                    ? "text-muted-foreground hover:text-amber-700 dark:hover:text-amber-300 hover:bg-amber-500/10"
                    : "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                }`}
                title={service.isActive ? "Desativar item" : "Ativar item"}
              >
                <Power className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isPendingAction}
                onClick={() => setShowConfirmDelete(true)}
                className="h-8 w-8 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10"
                title="Excluir item"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Button>
            </div>
          )}
        </CardFooter>
      ) : (
        showImportAction && (
          <CardFooter className="p-3 sm:p-4 pt-2.5 border-t border-border bg-muted/30 flex items-center justify-end">
            {isImported ? (
              <StatusBadge status="active" label="No Meu Catálogo" size="sm" />
            ) : (
              onImport && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPendingAction}
                  onClick={() => onImport(service)}
                  className="h-8 text-xs font-semibold gap-1.5 border-primary/35 text-primary bg-primary/10 hover:bg-primary/15"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>
                    {isPendingAction
                      ? "Importando..."
                      : "Importar para Meu Catálogo"}
                  </span>
                </Button>
              )
            )}
          </CardFooter>
        )
      )}
    </Card>
  )
}
