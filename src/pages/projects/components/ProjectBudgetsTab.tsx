import React, { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  CheckCircle2,
  Eye,
  Plus,
  ReceiptText,
  Search,
  Send,
  X,
} from "lucide-react"
import { GroupedBudgetsList } from "@/components/shared/GroupedBudgetsList"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import type { BudgetListItemResponse } from "@/types/api"
import {
  BUDGET_STATUS_CONFIG,
  BUDGET_TYPE_CONFIG,
  type BudgetStatus,
} from "@/types/budget"
import { formatCurrency } from "@/utils/calculations"
import { formatShortDatePtBr } from "@/utils/dateGrouping"
import type { ProjectView } from "@/utils/projectMappers"

interface ProjectBudgetsTabProps {
  project: ProjectView
  budgets: BudgetListItemResponse[]
  canApproveOrFinalize: boolean
  isTransitioning?: boolean
  onTransitionStatus: (
    budgetId: string,
    status: BudgetStatus
  ) => Promise<{ success: boolean; requiresSignature?: boolean }>
}

export const ProjectBudgetsTab: React.FC<ProjectBudgetsTabProps> = ({
  project,
  budgets,
  canApproveOrFinalize,
  isTransitioning = false,
  onTransitionStatus,
}) => {
  const navigate = useNavigate()

  const [statusFilter, setStatusFilter] = useState<BudgetStatus | "all">("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [pendingBudgetId, setPendingBudgetId] = useState<string | null>(null)

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: budgets.length,
      approved: 0,
      sent: 0,
      in_review: 0,
      draft: 0,
      rejected: 0,
      converted: 0,
    }
    for (const b of budgets) {
      counts[b.status] = (counts[b.status] || 0) + 1
    }
    return counts
  }, [budgets])

  const filteredProjectBudgets = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return budgets.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false
      if (q) {
        const matchTitle = b.title.toLowerCase().includes(q)
        const matchCode = b.code.toLowerCase().includes(q)
        if (!matchTitle && !matchCode) return false
      }
      return true
    })
  }, [budgets, statusFilter, searchQuery])

  const totalApprovedAmount = useMemo(() => {
    return budgets
      .filter((b) => b.status === "approved" || b.status === "converted")
      .reduce((sum, b) => sum + b.totalAmount, 0)
  }, [budgets])

  const handleTransition = async (budgetId: string, status: BudgetStatus) => {
    setPendingBudgetId(budgetId)
    const res = await onTransitionStatus(budgetId, status)
    setPendingBudgetId(null)
    if (res.requiresSignature) {
      navigate("/configuracoes")
    }
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Propostas & Aditivos Vinculados
            </h3>
            <p className="text-xs text-slate-500">
              Total aprovado em orçamentos desta obra:{" "}
              <strong className="font-mono text-emerald-700">
                {formatCurrency(totalApprovedAmount)}
              </strong>
            </p>
          </div>

          {canApproveOrFinalize && (
            <Button
              type="button"
              size="sm"
              onClick={() => navigate(`/orcamentos/novo?projectId=${project.id}`)}
              className="h-8 gap-1.5 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Novo Aditivo</span>
            </Button>
          )}
        </div>

        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap scrollbar-none pb-1 md:pb-0">
            {[
              { value: "all" as const, label: "Todos", count: statusCounts.all },
              {
                value: "approved" as const,
                label: "Aprovados",
                count: statusCounts.approved + statusCounts.converted,
              },
              { value: "sent" as const, label: "Enviados", count: statusCounts.sent },
              {
                value: "in_review" as const,
                label: "Em Revisão",
                count: statusCounts.in_review,
              },
              { value: "draft" as const, label: "Rascunhos", count: statusCounts.draft },
              {
                value: "rejected" as const,
                label: "Recusados",
                count: statusCounts.rejected,
              },
            ].map((tab) => {
              const active = statusFilter === tab.value
              return (
                <Button
                  key={tab.value}
                  type="button"
                  variant="unstyled"
                  size="auto"
                  onClick={() => setStatusFilter(tab.value)}
                  className={`shrink-0 min-h-11 md:min-h-0 px-3.5 py-2 md:px-3 md:py-1 rounded-lg font-semibold text-xs transition-colors flex items-center gap-1.5 ${
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-[10px] font-bold tabular-nums">({tab.count})</span>
                </Button>
              )
            })}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <Input
              type="text"
              placeholder="Buscar por título, código..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-7 text-xs h-8 bg-slate-50/50"
            />
            {searchQuery && (
              <Button
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                aria-label="Limpar busca"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {filteredProjectBudgets.length === 0 ? (
        <Card className="border-dashed border-slate-300 bg-slate-50/60">
          <CardContent className="py-12 text-center space-y-2.5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-200/70 text-slate-500">
              <ReceiptText className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {budgets.length === 0
                ? "Nenhum orçamento vinculado a este projeto ainda"
                : "Nenhum orçamento encontrado com os filtros selecionados"}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {budgets.length === 0
                ? "Crie um orçamento aditivo para formalizar serviços ou materiais extras solicitados pelo cliente durante a execução."
                : "Tente limpar os filtros de status ou a busca por texto."}
            </p>
            {statusFilter !== "all" || searchQuery ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setStatusFilter("all")
                  setSearchQuery("")
                }}
                className="text-xs mt-2 border-slate-300"
              >
                Limpar Filtros
              </Button>
            ) : (
              canApproveOrFinalize && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    navigate(`/orcamentos/novo?projectId=${project.id}`)
                  }
                  className="text-xs mt-2 border-slate-300"
                >
                  + Criar Orçamento Aditivo
                </Button>
              )
            )}
          </CardContent>
        </Card>
      ) : (
        <GroupedBudgetsList
          budgets={filteredProjectBudgets}
          renderItem={(budget) => {
            const statusInfo = BUDGET_STATUS_CONFIG[budget.status]
            const typeInfo = BUDGET_TYPE_CONFIG[budget.budgetType]
            const busy =
              isTransitioning && pendingBudgetId === budget.id

            return (
              <Card
                key={budget.id}
                className="border-slate-200/90 bg-white shadow-2xs hover:border-amber-300 transition-colors"
              >
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                        {budget.code}
                      </span>
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-semibold ${typeInfo.badgeClass}`}
                      >
                        {typeInfo.label}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold border ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </Badge>
                    </div>

                    <p className="text-sm font-bold text-slate-900 truncate">
                      {budget.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      Validade: {formatShortDatePtBr(budget.validUntil)} •{" "}
                      {budget.itemsCount}{" "}
                      {budget.itemsCount === 1 ? "item" : "itens"}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                        Valor da Proposta
                      </span>
                      <span className="text-sm font-black font-mono text-slate-900">
                        {formatCurrency(budget.totalAmount)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {canApproveOrFinalize && budget.status === "draft" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => handleTransition(budget.id, "sent")}
                          className="h-8 text-xs gap-1 border-blue-200 text-blue-700 hover:bg-blue-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Enviar</span>
                        </Button>
                      )}

                      {canApproveOrFinalize &&
                        (budget.status === "sent" ||
                          budget.status === "in_review") && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              handleTransition(budget.id, "approved")
                            }
                            className="h-8 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Aprovar</span>
                          </Button>
                        )}

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/orcamentos/${budget.id}`)}
                        className="h-8 text-xs gap-1 border-slate-300"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Visualizar</span>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          }}
        />
      )}
    </div>
  )
}
