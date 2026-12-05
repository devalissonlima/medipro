import { Building2, RotateCcw, UserPlus } from "lucide-react"
import { EmptyState } from "@/components/shared/EmptyState"
import { Button } from "@/components/ui/button"

interface ClientsEmptyStateProps {
  onClearFilters: () => void
  onOpenCreate: () => void
  isFiltered: boolean
  canManage: boolean
}

export function ClientsEmptyState({
  onClearFilters,
  onOpenCreate,
  isFiltered,
  canManage,
}: ClientsEmptyStateProps) {
  return (
    <EmptyState
      icon={Building2}
      title={
        isFiltered
          ? "Nenhum cliente encontrado para este filtro"
          : "Nenhum cliente cadastrado na carteira ainda"
      }
      description={
        isFiltered
          ? "Tente ajustar os termos de busca ou selecione outra categoria de cliente."
          : "Os clientes, construtoras e parceiros cadastrados no workspace aparecerão aqui."
      }
      actionLabel={canManage ? "Novo Cliente" : undefined}
      actionIcon={UserPlus}
      onAction={canManage ? onOpenCreate : undefined}
      secondaryAction={
        isFiltered ? (
          <Button
            type="button"
            variant="outline"
            onClick={onClearFilters}
            className="gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Limpar Filtros</span>
          </Button>
        ) : undefined
      }
    />
  )
}
