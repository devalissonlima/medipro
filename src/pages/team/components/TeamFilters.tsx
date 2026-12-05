import {
  FilterToolbar,
  type FilterStatusOption,
} from "@/components/shared/FilterToolbar"
import { Button } from "@/components/ui/button"
import { UserPlus } from "lucide-react"
import type { TeamMemberStatus } from "@/types/team"

interface TeamFiltersProps {
  searchQuery: string
  statusFilter: TeamMemberStatus | "all"
  statusCounts: Record<"all" | TeamMemberStatus, number>
  isAtLimit: boolean
  isSoloTenant?: boolean
  onSearchChange: (q: string) => void
  onStatusChange: (s: TeamMemberStatus | "all") => void
  onOpenInvite: () => void
  onClearFilters: () => void
}

export function TeamFilters({
  searchQuery,
  statusFilter,
  statusCounts,
  isAtLimit,
  isSoloTenant = false,
  onSearchChange,
  onStatusChange,
  onOpenInvite,
  onClearFilters,
}: TeamFiltersProps) {
  const statusOptions: FilterStatusOption<TeamMemberStatus | "all">[] = [
    { label: "Todos", value: "all", count: statusCounts.all || 0 },
    {
      label: "Convite Enviado",
      value: "invite_sent",
      count: statusCounts.invite_sent || 0,
    },
    { label: "Ativos", value: "active", count: statusCounts.active || 0 },
    { label: "Inativos", value: "inactive", count: statusCounts.inactive || 0 },
    { label: "Revogados", value: "revoked", count: statusCounts.revoked || 0 },
  ]

  const hasActiveFilters = searchQuery !== "" || statusFilter !== "all"

  return (
    <FilterToolbar
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Buscar por nome, e-mail ou função..."
      statusOptions={statusOptions}
      statusValue={statusFilter}
      onStatusChange={onStatusChange}
      hasActiveFilters={hasActiveFilters}
      onClearFilters={onClearFilters}
      actions={
        !isSoloTenant ? (
          <Button
            type="button"
            onClick={onOpenInvite}
            disabled={isAtLimit}
            className="gap-2 text-xs h-9 px-4"
            title={
              isAtLimit
                ? "Limite de vagas atingido. Gerencie no Meu Plano."
                : "Cadastrar novo membro"
            }
          >
            <UserPlus className="h-4 w-4" strokeWidth={1.75} />
            <span>Novo Membro</span>
          </Button>
        ) : undefined
      }
    />
  )
}
