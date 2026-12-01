import { useState } from "react"
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Pencil,
  Power,
  Ruler,
  Trash2,
} from "lucide-react"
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

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  Assentamento: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  Corte: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  Acabamento: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  Furação: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
  Instalação: { bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200" },
  Materiais: { bg: "bg-amber-50", text: "text-amber-800", border: "border-amber-200" },
  "Equipe Auxiliar": { bg: "bg-purple-50", text: "text-purple-800", border: "border-purple-200" },
  Outros: { bg: "bg-slate-50", text: "text-slate-700", border: "border-slate-200" },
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

  const categoryStyle =
    CATEGORY_COLORS[service.category] || CATEGORY_COLORS.Outros
  const typeBadge = CATALOG_ITEM_TYPE_BADGES[service.itemType || "labor"]

  return (
    <Card
      className={`flex flex-col justify-between border-slate-200/90 bg-white shadow-xs hover:shadow-md transition-all duration-200 relative group overflow-hidden ${
        !service.isActive ? "opacity-75" : ""
      }`}
    >
      <div
        className={`h-1 w-full transition-colors ${
          service.isActive
            ? "bg-slate-200 group-hover:bg-amber-500"
            : "bg-slate-300"
        }`}
      />

      <CardHeader className="p-5 pb-3 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className={`${typeBadge.className} font-semibold text-[11px] px-2 py-0.5 rounded-md`}
            >
              {typeBadge.label}
            </Badge>
            <Badge
              variant="outline"
              className={`${categoryStyle.bg} ${categoryStyle.text} ${categoryStyle.border} font-medium text-[11px] px-2 py-0.5 rounded-md`}
            >
              {service.category}
            </Badge>
          </div>
          <div className="flex items-center gap-1 text-slate-400 text-xs shrink-0">
            <Ruler className="h-3.5 w-3.5" />
            <span className="font-semibold text-slate-700">
              {service.unitSymbol}
            </span>
          </div>
        </div>

        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-amber-800 transition-colors">
            {service.name}
          </h3>
          {!service.isActive && (
            <Badge
              variant="outline"
              className="text-[10px] bg-slate-100 text-slate-600 border-slate-300 shrink-0"
            >
              Inativo
            </Badge>
          )}
        </div>

        {service.description && (
          <div>
            <p
              className={`text-xs text-slate-500 leading-relaxed ${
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
                className="mt-1 text-[11px] font-medium text-amber-700 hover:text-amber-800 flex items-center gap-0.5"
              >
                {isExpanded ? (
                  <>
                    Menos <ChevronUp className="h-3 w-3" />
                  </>
                ) : (
                  <>
                    Mais detalhes <ChevronDown className="h-3 w-3" />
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
                className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="rounded-lg bg-slate-50 border border-slate-100 p-3 flex items-baseline justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Preço Base:
          </span>
          <div className="text-right">
            <span className="text-lg font-bold text-slate-900 tracking-tight font-mono">
              {formatCurrency(service.basePrice ?? 0)}
            </span>
            <span className="text-xs text-slate-500 ml-1">
              / {service.unitSymbol}
            </span>
          </div>
        </div>
      </CardContent>

      {canManage ? (
        <CardFooter className="p-3 sm:p-4 pt-2 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-2">
          {showConfirmDelete ? (
            <div className="flex items-center justify-between w-full gap-2 animate-in fade-in">
              <span className="text-xs text-rose-600 font-medium flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5" />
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
                  className="h-7 text-xs px-2.5 bg-rose-600 hover:bg-rose-700"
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
                className="h-8 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 gap-1 px-2"
              >
                <Pencil className="h-3.5 w-3.5" />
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
                    ? "text-slate-400 hover:text-amber-700 hover:bg-amber-50"
                    : "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                }`}
                title={service.isActive ? "Desativar item" : "Ativar item"}
              >
                <Power className="h-3.5 w-3.5" />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isPendingAction}
                onClick={() => setShowConfirmDelete(true)}
                className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                title="Excluir item"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </CardFooter>
      ) : (
        showImportAction && (
          <CardFooter className="p-3 sm:p-4 pt-2 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end">
            {isImported ? (
              <Badge
                variant="outline"
                className="gap-1 bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-semibold px-2.5 py-1"
              >
                <Check className="h-3.5 w-3.5" />
                No Meu Catálogo
              </Badge>
            ) : (
              onImport && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPendingAction}
                  onClick={() => onImport(service)}
                  className="h-8 text-xs font-semibold gap-1.5 border-amber-300 text-amber-800 bg-amber-50/70 hover:bg-amber-100"
                >
                  <Download className="h-3.5 w-3.5 text-amber-600" />
                  <span>
                    {isPendingAction ? "Importando..." : "Importar para Meu Catálogo"}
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
