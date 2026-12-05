import { FolderKanban } from "lucide-react"
import {
  FilterToolbar,
  type FilterStatusOption,
} from "@/components/shared/FilterToolbar"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type { TenantMemberResponse } from "@/types/api"
import type { DashboardPeriod } from "@/types/dashboard"
import type { MeasurementStatus } from "@/types/measurement"
import type { Project } from "@/types/project"

interface DashboardFiltersProps {
  period: DashboardPeriod
  projectId: string | "all"
  projects: Project[]
  members: TenantMemberResponse[]
  memberId: string | "all"
  searchQuery: string
  statusFilter: MeasurementStatus | "all"
  statusCounts: Record<string, number>
  onPeriodChange: (p: DashboardPeriod) => void
  onProjectChange: (id: string | "all") => void
  onMemberChange: (id: string | "all") => void
  onSearchChange: (q: string) => void
  onStatusChange: (status: MeasurementStatus | "all") => void
  onClearFilters: () => void
}

export function DashboardFilters({
  period,
  projectId,
  projects,
  members,
  memberId,
  searchQuery,
  statusFilter,
  statusCounts,
  onPeriodChange,
  onProjectChange,
  onMemberChange,
  onSearchChange,
  onStatusChange,
  onClearFilters,
}: DashboardFiltersProps) {
  const periodOptions: { label: string; value: DashboardPeriod }[] = [
    { label: "Todos os Períodos", value: "all" },
    { label: "Este Mês", value: "month" },
    { label: "Esta Semana", value: "week" },
    { label: "Hoje", value: "today" },
  ]

  const statusOptions: FilterStatusOption<MeasurementStatus | "all">[] = [
    { label: "Todas", value: "all", count: statusCounts.all || 0 },
    { label: "Pendentes", value: "submitted", count: statusCounts.pending || 0 },
    { label: "Aprovadas", value: "approved", count: statusCounts.approved || 0 },
    {
      label: "Para Ajustar",
      value: "revision_requested",
      count: statusCounts.rework || 0,
    },
  ]

  const hasActiveFilters =
    period !== "all" ||
    projectId !== "all" ||
    memberId !== "all" ||
    searchQuery !== "" ||
    statusFilter !== "all"

  return (
    <div className="space-y-3">
      {/* Filtro contextual de Obra */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <FolderKanban className="h-4 w-4 text-primary" strokeWidth={1.75} />
          <span>Filtrar por Projeto:</span>
        </div>

        <div className="w-full sm:max-w-sm">
          <Select
            value={projectId}
            onChange={(e) => onProjectChange(e.target.value)}
            className="h-9 text-xs font-medium"
            aria-label="Filtrar por Projeto"
          >
            <option value="all">Todos os Projetos da Empresa</option>
            {projects.map((proj) => (
              <option key={proj.id} value={proj.id}>
                {proj.title}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <FilterToolbar
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        searchPlaceholder="Buscar por código, medição, obra ou profissional..."
        searchMaxWidthClass="max-w-none lg:max-w-md"
        statusOptions={statusOptions}
        statusValue={statusFilter}
        onStatusChange={onStatusChange}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={onClearFilters}
        extraFilters={
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/60 p-1 overflow-x-auto flex-nowrap scrollbar-none">
              {periodOptions.map((opt) => {
                const isSelected = period === opt.value
                return (
                  <Button
                    key={opt.value}
                    type="button"
                    variant="unstyled"
                    size="auto"
                    onClick={() => onPeriodChange(opt.value)}
                    className={cn(
                      "shrink-0 min-h-10 md:min-h-0 text-[11px] font-semibold py-1 px-2.5 rounded-md transition-all whitespace-nowrap",
                      isSelected
                        ? "bg-card text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.label}
                  </Button>
                )
              })}
            </div>

            <Select
              value={memberId}
              onChange={(e) => onMemberChange(e.target.value)}
              className="h-9 text-xs w-full sm:w-52"
              aria-label="Filtrar por Colaborador"
            >
              <option value="all">Todos os Colaboradores</option>
              {members.map((colab) => (
                <option key={colab.id} value={colab.id}>
                  {colab.displayName} (
                  {colab.role === "PROJECT_SUPERVISOR"
                    ? "Encarregado"
                    : colab.role === "MEMBER"
                      ? "Instalador"
                      : "Gestor"}
                  )
                </option>
              ))}
            </Select>
          </div>
        }
      />
    </div>
  )
}
