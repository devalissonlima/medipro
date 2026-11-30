import React, { useMemo } from "react"
import { useNavigate } from "react-router-dom"
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  File,
  Layers,
  Plus,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MeasurementStatusBadge } from "@/pages/measurements/components/MeasurementStatusBadge"
import type { ProjectScopeItemInput } from "@/types/api"
import type { Measurement } from "@/types/measurement"
import { formatCurrency } from "@/utils/calculations"
import {
  isMeasurementPendingStatus,
  isMeasurementRevisionStatus,
} from "@/utils/measurementMappers"
import type { ProjectScopeItemView, ProjectView } from "@/utils/projectMappers"
import { ProjectScopeTrackingCard } from "./ProjectScopeTrackingCard"

interface ProjectDashboardTabProps {
  project: ProjectView
  scopeItems: ProjectScopeItemView[]
  measurements: Measurement[]
  activeMembersCount: number
  canViewTeam: boolean
  canManageScope?: boolean
  isMutatingScope?: boolean
  isMember?: boolean
  onAddScopeItem?: (payload: ProjectScopeItemInput) => Promise<boolean>
  onDeleteScopeItem?: (scopeItemId: string) => Promise<boolean>
  onNavigateToMeasurements: () => void
  onNavigateToTeam?: () => void
}

export const ProjectDashboardTab: React.FC<ProjectDashboardTabProps> = ({
  project,
  scopeItems,
  measurements,
  activeMembersCount,
  canViewTeam,
  canManageScope = false,
  isMutatingScope = false,
  isMember = false,
  onAddScopeItem,
  onDeleteScopeItem,
  onNavigateToMeasurements,
  onNavigateToTeam,
}) => {
  const navigate = useNavigate()
  const showCommercial = project.hasCommercialData && !isMember

  const metrics = useMemo(() => {
    let approvedTotal = 0
    let pendingTotal = 0
    let approvedCount = 0
    let pendingCount = 0
    let reworkCount = 0

    for (const m of measurements) {
      if (m.status === "approved") {
        approvedTotal += m.grandTotal
        approvedCount += 1
      } else if (isMeasurementPendingStatus(m.status)) {
        pendingTotal += m.grandTotal
        pendingCount += 1
      } else if (isMeasurementRevisionStatus(m.status)) {
        reworkCount += 1
      }
    }

    const approvedBudget = project.approvedBudgetTotal ?? 0
    const progressPercent =
      approvedBudget > 0
        ? Math.min(100, (approvedTotal / approvedBudget) * 100)
        : 0

    return {
      approvedTotal,
      pendingTotal,
      approvedCount,
      pendingCount,
      reworkCount,
      totalCount: measurements.length,
      progressPercent,
    }
  }, [measurements, project.approvedBudgetTotal])

  const grandTotalAll = metrics.approvedTotal + metrics.pendingTotal
  const recentMeasurements = measurements.slice(0, 5)

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Grid de Indicadores */}
      {showCommercial ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-slate-200/90 bg-white shadow-2xs hover:border-emerald-200 transition-colors">
            <CardContent className="p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Aprovado em Medições
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {formatCurrency(metrics.approvedTotal)}
              </p>
              <p className="text-[11px] text-slate-500 flex items-center justify-between">
                <span>
                  {metrics.approvedCount}{" "}
                  {metrics.approvedCount === 1 ? "aprovada" : "aprovadas"}
                </span>
                {project.approvedBudgetTotal ? (
                  <span className="font-semibold text-emerald-700">
                    {metrics.progressPercent.toFixed(0)}% do contrato
                  </span>
                ) : null}
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200/90 bg-white shadow-2xs hover:border-amber-200 transition-colors">
            <CardContent className="p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Em Conferência
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {formatCurrency(metrics.pendingTotal)}
              </p>
              <p className="text-[11px] text-amber-700 font-medium">
                {metrics.pendingCount}{" "}
                {metrics.pendingCount === 1
                  ? "medição pendente"
                  : "medições pendentes"}
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 transition-colors">
            <CardContent className="p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Total de Medições
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
                  <File className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {metrics.totalCount}
              </p>
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                {metrics.reworkCount > 0 ? (
                  <span className="text-orange-600 font-semibold flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    {metrics.reworkCount} em ajuste
                  </span>
                ) : (
                  "Lançamentos na obra"
                )}
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 transition-colors">
            <CardContent className="p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Valor Contratado
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Wallet className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {formatCurrency(
                  project.approvedBudgetTotal ?? grandTotalAll
                )}
              </p>
              <p className="text-[11px] text-slate-500">
                {project.laborCostCap
                  ? `Teto M.O.: ${formatCurrency(project.laborCostCap)}`
                  : "Contrato geral da obra"}
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-slate-200/90 bg-white shadow-2xs">
            <CardContent className="p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Avanço Físico
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {project.physicalProgressPercentage.toFixed(0)}%
              </p>
              <p className="text-[11px] text-slate-500">
                Execução do escopo previsto
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200/90 bg-white shadow-2xs">
            <CardContent className="p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Medições Aprovadas
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {metrics.approvedCount}
              </p>
              <p className="text-[11px] text-slate-500">
                de {metrics.totalCount} lançadas
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200/90 bg-white shadow-2xs">
            <CardContent className="p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Aguardando / Ajustes
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {metrics.pendingCount + metrics.reworkCount}
              </p>
              <p className="text-[11px] text-amber-700 font-medium">
                {metrics.reworkCount > 0
                  ? `${metrics.reworkCount} para ajustar`
                  : "Em análise técnica"}
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200/90 bg-white shadow-2xs">
            <CardContent className="p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Itens no Escopo
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Layers className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {scopeItems.length}
              </p>
              <p className="text-[11px] text-slate-500">
                Serviços previstos na obra
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 2. Acompanhamento de Escopo Previsto */}
      <ProjectScopeTrackingCard
        scopeItems={scopeItems}
        canManageScope={canManageScope}
        isMutating={isMutatingScope}
        onAddScopeItem={onAddScopeItem}
        onDeleteScopeItem={onDeleteScopeItem}
      />

      {/* 3. Status Operacional + Últimos Lançamentos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5 border-slate-200/90 bg-white shadow-2xs">
          <CardHeader className="p-5 pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center justify-between">
              <span>Status Operacional</span>
              <Badge variant="outline" className="text-[10px] font-semibold">
                Visão Sintética
              </Badge>
            </CardTitle>
          </CardHeader>

          <CardContent className="p-5 space-y-4">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-600 font-medium">
                  <span>Avanço Físico do Escopo</span>
                  <span>{project.physicalProgressPercentage.toFixed(0)}%</span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    style={{
                      width: `${Math.min(100, project.physicalProgressPercentage)}%`,
                    }}
                    className="bg-emerald-500 h-full transition-all duration-300"
                  />
                </div>
              </div>

              {showCommercial && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div className="rounded-lg bg-emerald-50/70 border border-emerald-200/80 p-2.5">
                    <span className="text-[10px] text-emerald-800 font-semibold block uppercase">
                      Aprovadas
                    </span>
                    <span className="text-sm font-bold font-mono text-emerald-900">
                      {formatCurrency(metrics.approvedTotal)}
                    </span>
                  </div>

                  <div className="rounded-lg bg-amber-50/70 border border-amber-200/80 p-2.5">
                    <span className="text-[10px] text-amber-800 font-semibold block uppercase">
                      Em Análise
                    </span>
                    <span className="text-sm font-bold font-mono text-amber-900">
                      {formatCurrency(metrics.pendingTotal)}
                    </span>
                  </div>
                </div>
              )}

              {canViewTeam && (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-200/70 text-slate-700">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">
                        Equipe Alocada
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {activeMembersCount} de {project.maxMembers} membros
                        ativos
                      </span>
                    </div>
                  </div>

                  {onNavigateToTeam && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={onNavigateToTeam}
                      className="text-xs h-7 text-amber-800 hover:text-amber-900 hover:bg-amber-100/50 gap-1 font-semibold"
                    >
                      <span>Gerenciar</span>
                      <ArrowRight className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <Button
                type="button"
                onClick={onNavigateToMeasurements}
                variant="outline"
                className="w-full justify-between text-xs h-9 border-slate-200 hover:bg-slate-50"
              >
                <span className="font-semibold text-slate-700">
                  Ver Todas as Medições ({metrics.totalCount})
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7 border-slate-200/90 bg-white shadow-2xs">
          <CardHeader className="p-5 pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Activity className="h-4 w-4 text-amber-600" />
              <span>Últimos Lançamentos na Obra</span>
            </CardTitle>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onNavigateToMeasurements}
              className="text-xs h-7 text-slate-600 hover:text-slate-900 gap-1 font-semibold"
            >
              <span>Ver todas</span>
              <ArrowRight className="h-3 w-3" />
            </Button>
          </CardHeader>

          <CardContent className="p-0">
            {recentMeasurements.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <File className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold text-slate-700">
                  Nenhuma medição registrada ainda
                </p>
                <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                  Lance a primeira medição vinculada a esta obra para acompanhar
                  o avanço físico e financeiro.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate(`/medicoes/nova?projectId=${project.id}`)}
                  className="mt-2 h-8 gap-1.5 text-xs bg-slate-900 text-white hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5 text-amber-400" />
                  Lançar Medição
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentMeasurements.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => navigate(`/medicoes/${m.id}`)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        navigate(`/medicoes/${m.id}`)
                      }
                    }}
                    className="flex items-center justify-between gap-3 p-4 hover:bg-slate-50/80 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {m.code && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {m.code}
                          </span>
                        )}
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {m.title}
                        </p>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {m.collaboratorName || "Profissional"} • {m.date} •{" "}
                        {m.itemsCount ?? m.items.length}{" "}
                        {(m.itemsCount ?? m.items.length) === 1
                          ? "item"
                          : "itens"}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono font-bold text-slate-900">
                        {formatCurrency(m.grandTotal)}
                      </span>
                      <MeasurementStatusBadge status={m.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
