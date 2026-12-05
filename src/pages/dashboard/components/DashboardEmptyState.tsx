import { CheckCircle2, RotateCcw } from "lucide-react"
import { EmptyState } from "@/components/shared/EmptyState"
import { Button } from "@/components/ui/button"

interface DashboardEmptyStateProps {
  onClearFilters: () => void
}

export function DashboardEmptyState({
  onClearFilters,
}: DashboardEmptyStateProps) {
  return (
    <EmptyState
      icon={CheckCircle2}
      title="Nenhuma medição encontrada"
      description="Não há medições correspondentes aos critérios de período, colaborador ou status selecionados."
      secondaryAction={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClearFilters}
          className="gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Limpar Filtros Ativos</span>
        </Button>
      }
    />
  )
}
