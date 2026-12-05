import { useState } from "react"
import { Download, Pencil, Power, Trash2 } from "lucide-react"
import { StatusBadge } from "@/components/shared/StatusBadge"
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
    <>
      {/* Cards Mobile (< 768px) */}
      <div className="md:hidden space-y-2.5">
        {services.map((service) => {
          const categoryClass =
            CATEGORY_COLORS[service.category] || CATEGORY_COLORS.Outros
          const typeBadge = CATALOG_ITEM_TYPE_BADGES[service.itemType || "labor"]
          const isPending = pendingActionId === service.id

          return (
            <div
              key={service.id}
              className={`rounded-xl border border-border bg-card p-3.5 shadow-card space-y-3 ${
                !service.isActive ? "opacity-75" : ""
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant="outline"
                    className="text-[10px] font-semibold border-border bg-secondary text-foreground"
                  >
                    {typeBadge.label}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={`${categoryClass} text-[10px] font-medium`}
                  >
                    {service.category}
                  </Badge>
                  {!service.isActive && (
                    <StatusBadge status="inactive" size="sm" />
                  )}
                </div>

                <h4 className="font-bold text-foreground text-sm leading-snug">
                  {service.name}
                </h4>

                {service.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {service.description}
                  </p>
                )}

                {service.complexityTags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {service.complexityTags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-border/70">
                <div>
                  <span className="font-mono font-bold text-foreground text-base tabular-nums">
                    {formatCurrency(service.basePrice ?? 0)}
                  </span>
                  <span className="text-[11px] text-muted-foreground ml-1">
                    / {service.unitSymbol}
                  </span>
                </div>

                {canManage ? (
                  deletingId === service.id ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isPending}
                        className="min-h-11 px-3 text-xs"
                        onClick={() => setDeletingId(null)}
                      >
                        Não
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={isPending}
                        className="min-h-11 px-3 text-xs"
                        onClick={() => {
                          onDelete(service.id)
                          setDeletingId(null)
                        }}
                      >
                        Excluir
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={isPending}
                        onClick={() => onEdit(service)}
                        className="h-11 w-11 text-muted-foreground hover:text-foreground"
                        aria-label="Editar serviço"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={isPending}
                        onClick={() => onToggleStatus(service)}
                        className={`h-11 w-11 ${
                          service.isActive
                            ? "text-muted-foreground hover:text-amber-700"
                            : "text-emerald-600"
                        }`}
                        aria-label={service.isActive ? "Desativar" : "Ativar"}
                      >
                        <Power className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={isPending}
                        onClick={() => setDeletingId(service.id)}
                        className="h-11 w-11 text-muted-foreground hover:text-rose-600"
                        aria-label="Excluir serviço"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                    </div>
                  )
                ) : (
                  showImportAction &&
                  (importedIds?.has(service.id) ? (
                    <StatusBadge
                      status="active"
                      label="No Meu Catálogo"
                      size="sm"
                    />
                  ) : (
                    onImport && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() => onImport(service)}
                        className="min-h-11 text-xs font-semibold gap-1.5 border-primary/35 text-primary bg-primary/10 hover:bg-primary/15 px-3.5"
                      >
                        <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Importar</span>
                      </Button>
                    )
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Tabela Desktop/Tablet (md:+) */}
      <div className="hidden md:block rounded-xl border border-border bg-card overflow-hidden shadow-card">
        <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Item &amp; Descrição</TableHead>
            <TableHead className="w-36">Categoria</TableHead>
            <TableHead className="w-24">Unidade</TableHead>
            <TableHead className="w-40 text-right">Preço Base</TableHead>
            <TableHead>Variações / Tags</TableHead>
            {hasActionsColumn && (
              <TableHead className="w-40 text-center">Ações</TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {services.map((service) => {
            const categoryClass =
              CATEGORY_COLORS[service.category] || CATEGORY_COLORS.Outros
            const typeBadge = CATALOG_ITEM_TYPE_BADGES[service.itemType || "labor"]
            const isPending = pendingActionId === service.id

            return (
              <TableRow
                key={service.id}
                className={!service.isActive ? "opacity-70" : undefined}
              >
                <TableCell className="py-3.5">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-foreground text-sm">
                        {service.name}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-semibold border-border bg-secondary text-foreground"
                      >
                        {typeBadge.label}
                      </Badge>
                      {!service.isActive && (
                        <StatusBadge status="inactive" size="sm" />
                      )}
                    </div>
                    {service.description && (
                      <p className="text-xs text-muted-foreground line-clamp-1 max-w-md">
                        {service.description}
                      </p>
                    )}
                  </div>
                </TableCell>

                <TableCell className="py-3.5">
                  <Badge
                    variant="outline"
                    className={`${categoryClass} text-xs font-medium`}
                  >
                    {service.category}
                  </Badge>
                </TableCell>

                <TableCell className="py-3.5">
                  <span className="inline-flex items-center rounded-md border border-border bg-muted px-2 py-1 font-mono text-xs font-semibold text-foreground">
                    {service.unitSymbol}
                  </span>
                </TableCell>

                <TableCell className="py-3.5 text-right font-mono tabular-nums">
                  <div className="flex flex-col items-end">
                    <span className="font-bold text-foreground text-sm">
                      {formatCurrency(service.basePrice ?? 0)}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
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
                          className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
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
                          className="h-7 text-xs px-2"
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
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          title="Editar"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={isPending}
                          onClick={() => onToggleStatus(service)}
                          className={`h-8 w-8 ${
                            service.isActive
                              ? "text-muted-foreground hover:text-amber-700 dark:hover:text-amber-300 hover:bg-amber-500/10"
                              : "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                          }`}
                          title={service.isActive ? "Desativar" : "Ativar"}
                        >
                          <Power className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={isPending}
                          onClick={() => setDeletingId(service.id)}
                          className="h-8 w-8 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10"
                          title="Excluir"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Button>
                      </div>
                    )}
                  </TableCell>
                ) : (
                  showImportAction && (
                    <TableCell className="py-3.5 text-center">
                      {importedIds?.has(service.id) ? (
                        <StatusBadge
                          status="active"
                          label="No Meu Catálogo"
                          size="sm"
                        />
                      ) : (
                        onImport && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                            onClick={() => onImport(service)}
                            className="h-7 text-xs font-semibold gap-1 border-primary/35 text-primary bg-primary/10 hover:bg-primary/15 px-2.5"
                          >
                            <Download className="h-3 w-3" strokeWidth={1.75} />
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
    </>
  )
}
