import { Building2, Layers, Plus, RotateCcw } from "lucide-react"
import { EmptyState } from "@/components/shared/EmptyState"
import { Button } from "@/components/ui/button"

interface ServicesEmptyStateProps {
  isFiltered: boolean
  canManage: boolean
  isPersonalTab?: boolean
  onViewCompanyCatalog?: () => void
  onResetFilters: () => void
  onOpenCreate: () => void
}

export function ServicesEmptyState({
  isFiltered,
  canManage,
  isPersonalTab = false,
  onViewCompanyCatalog,
  onResetFilters,
  onOpenCreate,
}: ServicesEmptyStateProps) {
  return (
    <EmptyState
      icon={Layers}
      title={
        isFiltered
          ? "Nenhum item encontrado para este filtro"
          : isPersonalTab
            ? "Seu catálogo pessoal ainda está vazio"
            : "Catálogo sem itens cadastrados"
      }
      description={
        isFiltered
          ? "Tente ajustar os termos de busca ou selecione outra categoria."
          : isPersonalTab
            ? "Importe itens da aba Catálogo da Empresa ou cadastre seus próprios serviços e valores."
            : "Os serviços, materiais e terceiros cadastrados no workspace aparecerão aqui."
      }
      actionLabel={canManage ? "Cadastrar Primeiro Item" : undefined}
      actionIcon={Plus}
      onAction={canManage ? onOpenCreate : undefined}
      secondaryAction={
        isFiltered ? (
          <Button
            type="button"
            variant="outline"
            onClick={onResetFilters}
            className="gap-2 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Limpar Filtros de Busca</span>
          </Button>
        ) : !isFiltered && isPersonalTab && onViewCompanyCatalog ? (
          <Button
            type="button"
            variant="outline"
            onClick={onViewCompanyCatalog}
            className="gap-2 text-xs"
          >
            <Building2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Ver Catálogo da Empresa</span>
          </Button>
        ) : undefined
      }
    />
  )
}
