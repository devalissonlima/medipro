import { RotateCcw, UserPlus, Users } from "lucide-react"
import { EmptyState } from "@/components/shared/EmptyState"
import { Button } from "@/components/ui/button"

interface TeamEmptyStateProps {
  onClearFilters: () => void
  onOpenInvite: () => void
  isFiltered: boolean
}

export function TeamEmptyState({
  onClearFilters,
  onOpenInvite,
  isFiltered,
}: TeamEmptyStateProps) {
  return (
    <EmptyState
      icon={Users}
      title={
        isFiltered
          ? "Nenhum usuário encontrado"
          : "Nenhum usuário cadastrado na equipe"
      }
      description={
        isFiltered
          ? "Tente ajustar os termos de busca ou selecione outro filtro de status."
          : "Cadastre seus Supervisores e Membros para enviar o convite de acesso com login e validação MFA por e-mail."
      }
      actionLabel="Novo Membro"
      actionIcon={UserPlus}
      onAction={onOpenInvite}
      secondaryAction={
        isFiltered ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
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
