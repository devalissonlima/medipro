import { useState } from "react"
import { Check, Download, Pencil, Power, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ServiceItem } from "@/types/service"
import { CATALOG_ITEM_TYPE_BADGES } from "@/types/service"
import { formatCurrency } from "@/utils/calculations"

interface ServiceTableProps {
  services: ServiceItem[]
  canManage: boolean
  pendingActionId: string | null
  showImportAction?: boolean
  importedIds?: Set<string>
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

export function ServiceTable({
  services,
  canManage,
  pendingActionId,
  showImportAction = false,
  importedIds,
  onImport,
  onEdit,
  onToggleStatus,
  onDelete,
}: ServiceTableProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const hasActionsColumn = canManage || showImportAction

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
      <Table>
        <TableHeader className="bg-slate-50/80">
          <TableRow className="border-b border-slate-200">
            <TableHead className="font-semibold text-slate-700 text-xs">
              Item & Descrição
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs w-36">
              Categoria
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs w-24">
              Unidade
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs w-40 text-right">
              Preço Base
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs">
              Variações / Tags
            </TableHead>
            {hasActionsColumn && (
              <TableHead className="font-semibold text-slate-700 text-xs w-40 text-center">
                Ações
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {services.map((service) => {
            const categoryStyle =
              CATEGORY_COLORS[service.category] || CATEGORY_COLORS.Outros
            const typeBadge = CATALOG_ITEM_TYPE_BADGES[service.itemType || "labor"]
            const isPending = pendingActionId === service.id

            return (
              <TableRow
                key={service.id}
                className={`hover:bg-slate-50/80 transition-colors border-b border-slate-100 ${
                  !service.isActive ? "opacity-70" : ""
                }`}
              >
                <TableCell className="py-3.5">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">
                        {service.name}
                      </span>
                      <Badge
                        variant="outline"
                        className={`${typeBadge.className} text-[10px] font-semibold`}
                      >
                        {typeBadge.label}
                      </Badge>
                      {!service.isActive && (
                        <Badge
                          variant="outline"
                          className="text-[10px] bg-slate-100 text-slate-600"
                        >
                          Inativo
                        </Badge>
                      )}
                    </div>
                    {service.description && (
                      <p className="text-xs text-slate-500 line-clamp-1 max-w-md">
                        {service.description}
                      </p>
                    )}
                  </div>
                </TableCell>

                <TableCell className="py-3.5">
                  <Badge
                    variant="outline"
                    className={`${categoryStyle.bg} ${categoryStyle.text} ${categoryStyle.border} text-xs font-medium`}
                  >
                    {service.category}
                  </Badge>
                </TableCell>

                <TableCell className="py-3.5">
                  <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                    {service.unitSymbol}
                  </span>
                </TableCell>

                <TableCell className="py-3.5 text-right font-mono">
                  <div className="flex flex-col items-end">
                    <span className="font-bold text-slate-900 text-sm">
                      {formatCurrency(service.basePrice ?? 0)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      por {service.unitSymbol}
                    </span>
                  </div>
                </TableCell>

                <TableCell className="py-3.5">
                  <div className="flex flex-wrap gap-1 max-w-xs">
                    {service.complexityTags.length > 0 ? (
                      service.complexityTags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600"
                        >
                          {tag}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400 text-xs">—</span>
                    )}
                  </div>
                </TableCell>

                {canManage ? (
                  <TableCell className="py-3.5 text-center">
                    {deletingId === service.id ? (
                      <div className="flex items-center justify-center gap-1 animate-in fade-in">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isPending}
                          className="h-7 text-xs px-2"
                          onClick={() => setDeletingId(null)}
                        >
                          Não
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={isPending}
                          className="h-7 text-xs px-2 bg-rose-600 hover:bg-rose-700"
                          onClick={() => {
                            onDelete(service.id)
                            setDeletingId(null)
                          }}
                        >
                          Excluir
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={isPending}
                          onClick={() => onEdit(service)}
                          className="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          title="Editar"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={isPending}
                          onClick={() => onToggleStatus(service)}
                          className={`h-8 w-8 ${
                            service.isActive
                              ? "text-slate-400 hover:text-amber-700 hover:bg-amber-50"
                              : "text-emerald-600 hover:bg-emerald-50"
                          }`}
                          title={service.isActive ? "Desativar" : "Ativar"}
                        >
                          <Power className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={isPending}
                          onClick={() => setDeletingId(service.id)}
                          className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Excluir"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </TableCell>
                ) : (
                  showImportAction && (
                    <TableCell className="py-3.5 text-center">
                      {importedIds?.has(service.id) ? (
                        <Badge
                          variant="outline"
                          className="gap-1 bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-semibold"
                        >
                          <Check className="h-3 w-3" />
                          No Meu Catálogo
                        </Badge>
                      ) : (
                        onImport && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                            onClick={() => onImport(service)}
                            className="h-7 text-xs font-semibold gap-1 border-amber-300 text-amber-800 bg-amber-50/70 hover:bg-amber-100 px-2.5"
                          >
                            <Download className="h-3 w-3 text-amber-600" />
                            <span>Importar</span>
                          </Button>
                        )
                      )}
                    </TableCell>
                  )
                )}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
