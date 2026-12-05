import {
  FilterToolbar,
  type FilterStatusOption,
} from "@/components/shared/FilterToolbar"
import { Select } from "@/components/ui/select"
import type { ClientStatus, ClientType } from "@/types/client"

interface ClientFiltersProps {
  searchQuery: string
  typeFilter: ClientType | "all"
  statusFilter: ClientStatus | "all"
  typeCounts: Record<string, number>
  viewMode: "grid" | "table"
  onSearchChange: (q: string) => void
  onTypeChange: (t: ClientType | "all") => void
  onStatusChange: (s: ClientStatus | "all") => void
  onViewModeChange: (mode: "grid" | "table") => void
  onClearFilters: () => void
}

export function ClientFilters({
  searchQuery,
  typeFilter,
  statusFilter,
  typeCounts,
  viewMode,
  onSearchChange,
  onTypeChange,
  onStatusChange,
  onViewModeChange,
  onClearFilters,
}: ClientFiltersProps) {
  const statusOptions: FilterStatusOption<ClientType | "all">[] = [
    { label: "Todos", value: "all", count: typeCounts.all || 0 },
    {
      label: "Residencial",
      value: "residential",
      count: typeCounts.residential || 0,
    },
    {
      label: "Construtora / Obra",
      value: "commercial",
      count: typeCounts.commercial || 0,
    },
    {
      label: "Arquiteto / Parceiro",
      value: "architect_partner",
      count: typeCounts.architect_partner || 0,
    },
  ]

  const hasActiveFilters =
    searchQuery !== "" || typeFilter !== "all" || statusFilter !== "all"

  return (
    <FilterToolbar
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Buscar por cliente, empresa, WhatsApp ou endereço..."
      statusOptions={statusOptions}
      statusValue={typeFilter}
      onStatusChange={onTypeChange}
      viewMode={viewMode === "grid" ? "cards" : "table"}
      onViewModeChange={(mode) =>
        onViewModeChange(mode === "cards" ? "grid" : "table")
      }
      hasActiveFilters={hasActiveFilters}
      onClearFilters={onClearFilters}
      extraFilters={
        <Select
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value as ClientStatus | "all")}
          className="w-full sm:w-44 h-9 text-xs"
          aria-label="Filtrar por status do cliente"
        >
          <option value="all">Todos os status</option>
          <option value="active">Ativos</option>
          <option value="inactive">Inativos</option>
        </Select>
      }
    />
  )
}
