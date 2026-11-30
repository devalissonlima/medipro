import { FolderKanban, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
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

  const statusOptions: {
    label: string
    value: MeasurementStatus | "all"
    countKey: string
  }[] = [
    { label: "Todas", value: "all", countKey: "all" },
    { label: "Pendentes", value: "submitted", countKey: "pending" },
    { label: "Aprovadas", value: "approved", countKey: "approved" },
    {
      label: "Para Ajustar",
      value: "revision_requested",
      countKey: "rework",
    },
  ]

  const hasActiveFilters =
    period !== "all" ||
    projectId !== "all" ||
    memberId !== "all" ||
    searchQuery !== "" ||
    statusFilter !== "all"

  return (
    <div className="space-y-3.5 bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <FolderKanban className="h-4 w-4 text-amber-600" />
          <span>Filtrar por Projeto:</span>
        </div>

        <div className="w-full sm:max-w-sm">
          <Select
            value={projectId}
            onChange={(e) => onProjectChange(e.target.value)}
            className="h-9 text-xs bg-slate-50/70 font-medium"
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

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
          <Input
            placeholder="Buscar por código, medição, obra ou profissional..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 pr-8 h-9 text-xs bg-slate-50/50 focus:bg-white"
          />
          {searchQuery && (
            <Button
              type="button"
              variant="unstyled"
              size="auto"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              aria-label="Limpar busca"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="md:col-span-4 flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-lg">
          {periodOptions.map((opt) => {
            const isSelected = period === opt.value
            return (
              <Button
                key={opt.value}
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => onPeriodChange(opt.value)}
                className={`flex-1 text-[11px] font-semibold py-1 px-1.5 rounded-md transition-colors text-center whitespace-nowrap ${
                  isSelected
                    ? "bg-white text-slate-900 shadow-2xs font-bold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {opt.label}
              </Button>
            )
          })}
        </div>

        <div className="md:col-span-3">
          <Select
            value={memberId}
            onChange={(e) => onMemberChange(e.target.value)}
            className="h-9 text-xs bg-slate-50/50"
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
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {statusOptions.map((opt) => {
            const isSelected = statusFilter === opt.value
            const count = statusCounts[opt.countKey] || 0
            return (
              <Button
                key={opt.value}
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => onStatusChange(opt.value)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  isSelected
                    ? "bg-slate-900 text-white shadow-xs font-semibold"
                    : "bg-slate-100/70 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    isSelected
                      ? "bg-slate-800 text-amber-400"
                      : "bg-white text-slate-600 border border-slate-200"
                  }`}
                >
                  {count}
                </span>
              </Button>
            )
          })}
        </div>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="text-xs text-amber-700 hover:text-amber-800 hover:bg-amber-50 h-7 px-2"
          >
            Limpar filtros ativos
          </Button>
        )}
      </div>
    </div>
  )
}
