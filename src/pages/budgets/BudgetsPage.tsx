import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Plus,
  ReceiptText,
  Send,
  Trash2,
  TrendingUp,
  XCircle,
} from "lucide-react"
import { EmptyState } from "@/components/shared/EmptyState"
import {
  FilterToolbar,
  type FilterStatusOption,
} from "@/components/shared/FilterToolbar"
import { GroupedBudgetsList } from "@/components/shared/GroupedBudgetsList"
import { KpiCard } from "@/components/shared/KpiCard"
import { MobileFab } from "@/components/shared/MobileFab"
import { PageContainer } from "@/components/shared/PageContainer"
import { PageHeader } from "@/components/shared/PageHeader"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useToast } from "@/components/ui/use-toast"
import {
  useBudgetsList,
  useCreateBudgetPublicLink,
  useDeleteBudget,
  useTransitionBudgetStatus,
} from "@/hooks/api/useBudgets"
import { useCreateProjectFromBudget } from "@/hooks/api/useProjects"
import { ApiError, getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type { BudgetListItemResponse } from "@/types/api"
import {
  BUDGET_STATUS_CONFIG,
  BUDGET_TYPE_CONFIG,
  type BudgetStatus,
} from "@/types/budget"
import { formatCurrency } from "@/utils/calculations"
import { formatShortDatePtBr } from "@/utils/dateGrouping"

export function BudgetsPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const user = useAuthStore((state) => state.user)

  const { data: budgetsPage, isLoading } = useBudgetsList({
    page: 1,
    pageSize: 100,
  })
  const transitionMutation = useTransitionBudgetStatus()
  const createPublicLinkMutation = useCreateBudgetPublicLink()
  const deleteBudgetMutation = useDeleteBudget()
  const convertToProjectMutation = useCreateProjectFromBudget()

  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<BudgetStatus | "all">("all")
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [pendingBudgetId, setPendingBudgetId] = useState<string | null>(null)

  const canConvertOrApprove =
    user?.role === "MANAGER" ||
    user?.role === "SOLO" ||
    user?.role === "MASTER"

  const budgets = useMemo(
    () => budgetsPage?.items ?? [],
    [budgetsPage?.items]
  )

  const metrics = useMemo(() => {
    const openOrSentTotal = budgets
      .filter(
        (b) =>
          b.status === "sent" ||
          b.status === "draft" ||
          b.status === "in_review"
      )
      .reduce((sum, b) => sum + b.totalAmount, 0)

    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    const approvedMonthTotal = budgets
      .filter((b) => {
        if (b.status !== "approved" && b.status !== "converted") return false
        const d = new Date(b.approvedAt || b.createdAt)
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear
      })
      .reduce((sum, b) => sum + b.totalAmount, 0)

    const approvedCount = budgets.filter(
      (b) => b.status === "approved" || b.status === "converted"
    ).length
    const closedCount = budgets.filter(
      (b) =>
        b.status === "approved" ||
        b.status === "converted" ||
        b.status === "rejected" ||
        b.status === "sent" ||
        b.status === "in_review"
    ).length
    const conversionRate =
      closedCount > 0 ? Math.round((approvedCount / closedCount) * 100) : 0

    return {
      openOrSentTotal,
      approvedMonthTotal,
      conversionRate,
      approvedCount,
      totalCount: budgets.length,
    }
  }, [budgets])

  const filteredBudgets = useMemo(() => {
    return budgets.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false

      if (searchTerm.trim() !== "") {
        const q = searchTerm.toLowerCase()
        const matchTitle = b.title.toLowerCase().includes(q)
        const matchCode = b.code.toLowerCase().includes(q)
        const matchClient = b.clientName.toLowerCase().includes(q)
        const matchCompany =
          b.clientCompanyName?.toLowerCase().includes(q) ?? false
        if (!matchTitle && !matchCode && !matchClient && !matchCompany) {
          return false
        }
      }
      return true
    })
  }, [budgets, statusFilter, searchTerm])

  const statusTabs: FilterStatusOption<BudgetStatus | "all">[] = [
    { label: "Todos", value: "all", count: budgets.length },
    {
      label: "Rascunho",
      value: "draft",
      count: budgets.filter((b) => b.status === "draft").length,
    },
    {
      label: "Enviado",
      value: "sent",
      count: budgets.filter((b) => b.status === "sent").length,
    },
    {
      label: "Em Revisão",
      value: "in_review",
      count: budgets.filter((b) => b.status === "in_review").length,
    },
    {
      label: "Aprovado",
      value: "approved",
      count: budgets.filter((b) => b.status === "approved").length,
    },
    {
      label: "Recusado",
      value: "rejected",
      count: budgets.filter((b) => b.status === "rejected").length,
    },
  ]

  const handleStatusChange = async (
    budget: BudgetListItemResponse,
    nextStatus: BudgetStatus
  ) => {
    setPendingBudgetId(budget.id)
    try {
      await transitionMutation.mutateAsync({
        id: budget.id,
        data: { status: nextStatus },
      })
      toast({
        title: "Status do orçamento atualizado",
        description: `${budget.code} alterado para ${
          BUDGET_STATUS_CONFIG[nextStatus]?.label || nextStatus
        }.`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Não foi possível alterar o status",
        description: getApiErrorMessage(error),
      })
      if (error instanceof ApiError && error.code === "signature_required") {
        navigate("/configuracoes")
      }
    } finally {
      setPendingBudgetId(null)
    }
  }

  const handleCopyClientLink = async (budget: BudgetListItemResponse) => {
    setPendingBudgetId(budget.id)
    try {
      const link = await createPublicLinkMutation.mutateAsync({
        id: budget.id,
        data: {
          expiresInDays: 30,
          revokePreviousActiveLinks: false,
        },
      })
      const url = `${window.location.origin}/#/public/budgets/${link.publicToken}`
      await navigator.clipboard.writeText(url)
      toast({
        title: "Link Público Gerado e Copiado!",
        description: `Proposta ${budget.code} copiada. Código de autorização: ${link.authorizationCode}`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao gerar link público",
        description: getApiErrorMessage(error),
      })
    } finally {
      setPendingBudgetId(null)
    }
  }

  const handleConvertToProject = async (budget: BudgetListItemResponse) => {
    setPendingBudgetId(budget.id)
    try {
      const created = await convertToProjectMutation.mutateAsync({
        budgetId: budget.id,
        data: {},
      })
      toast({
        title: "Orçamento convertido em obra!",
        description: `${created.title} foi criado com os itens aprovados.`,
      })
      navigate(`/projetos/${created.id}/dashboard`)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao converter orçamento",
        description: getApiErrorMessage(error),
      })
    } finally {
      setPendingBudgetId(null)
    }
  }

  const handleDeleteBudget = async (id: string) => {
    setPendingBudgetId(id)
    try {
      await deleteBudgetMutation.mutateAsync(id)
      toast({ title: "Orçamento excluído" })
      setDeletingId(null)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Não foi possível excluir o orçamento",
        description: getApiErrorMessage(error),
      })
    } finally {
      setPendingBudgetId(null)
    }
  }

  const hasActiveFilters = searchTerm !== "" || statusFilter !== "all"

  return (
    <PageContainer className="space-y-6 pb-20">
      <PageHeader
        title="Orçamentos & Propostas"
        description="Elabore orçamentos comerciais com BDI e composição de custos, envie propostas timbradas por link público e converta obras aprovadas."
        actions={
          <Button
            type="button"
            onClick={() => navigate("/orcamentos/novo")}
            className="hidden md:inline-flex gap-2 text-xs h-10 px-4"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            <span>Novo Orçamento</span>
          </Button>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 md:gap-4">
        <KpiCard
          loading={isLoading}
          label="Em Aberto / Enviados"
          value={
            <span className="font-mono">
              {formatCurrency(metrics.openOrSentTotal)}
            </span>
          }
          subtitle="Rascunhos, enviados e em revisão"
          icon={Clock}
          tone="info"
        />

        <KpiCard
          loading={isLoading}
          label="Aprovados no Mês"
          value={
            <span className="font-mono text-emerald-700 dark:text-emerald-300">
              {formatCurrency(metrics.approvedMonthTotal)}
            </span>
          }
          subtitle="Propostas fechadas no período"
          icon={CheckCircle2}
          tone="success"
        />

        <KpiCard
          loading={isLoading}
          label="Taxa de Conversão"
          value={
            <span className="flex items-baseline gap-2">
              <span className="font-mono text-primary">
                {metrics.conversionRate}%
              </span>
              <span className="text-xs font-medium text-muted-foreground font-sans">
                ({metrics.approvedCount} aprovados)
              </span>
            </span>
          }
          subtitle={`Total emitido: ${metrics.totalCount} propostas`}
          icon={TrendingUp}
          tone="primary"
          className="col-span-2 md:col-span-1"
        />
      </div>

      <FilterToolbar
        searchQuery={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Buscar por código, cliente ou título da proposta..."
        statusOptions={statusTabs}
        statusValue={statusFilter}
        onStatusChange={setStatusFilter}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={() => {
          setSearchTerm("")
          setStatusFilter("all")
        }}
      />

      {isLoading ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : filteredBudgets.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Nenhum orçamento encontrado"
          description={
            hasActiveFilters
              ? "Tente ajustar o filtro de status ou a busca textual."
              : "Crie seu primeiro orçamento comercial com papel timbrado para enviar ao cliente."
          }
          actionLabel="Novo Orçamento"
          actionIcon={Plus}
          onAction={() => navigate("/orcamentos/novo")}
          secondaryAction={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearchTerm("")
                  setStatusFilter("all")
                }}
              >
                Limpar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <GroupedBudgetsList
          budgets={filteredBudgets}
          renderGroupContent={(groupItems) => (
            <>
              {/* Cards Mobile (< 768px) */}
              <div className="md:hidden space-y-2.5">
                {groupItems.map((budget) => {
                  const statusInfo =
                    BUDGET_STATUS_CONFIG[budget.status] ||
                    BUDGET_STATUS_CONFIG.draft
                  const typeInfo =
                    BUDGET_TYPE_CONFIG[budget.budgetType] ||
                    BUDGET_TYPE_CONFIG.base
                  const canConvert =
                    canConvertOrApprove &&
                    budget.status === "approved" &&
                    !budget.projectId
                  const canEditRow =
                    budget.status === "draft" ||
                    (canConvertOrApprove && budget.status === "in_review")
                  const canDeleteRow =
                    canConvertOrApprove &&
                    (budget.status === "draft" ||
                      budget.status === "cancelled")
                  const isRowPending = pendingBudgetId === budget.id

                  return (
                    <div
                      key={budget.id}
                      className="rounded-xl border border-border bg-card p-3.5 shadow-card space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] font-bold text-foreground">
                              {budget.code}
                            </span>
                            <StatusBadge
                              status={budget.budgetType}
                              label={typeInfo.label}
                              showDot={false}
                              size="sm"
                            />
                          </div>

                          <Button
                            type="button"
                            variant="unstyled"
                            size="auto"
                            onClick={() => navigate(`/orcamentos/${budget.id}`)}
                            className="font-bold text-foreground text-sm hover:text-primary text-left block leading-snug"
                          >
                            {budget.title}
                          </Button>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span>{budget.clientName}</span>
                            {budget.projectId && (
                              <Button
                                type="button"
                                variant="unstyled"
                                size="auto"
                                onClick={() =>
                                  navigate(
                                    `/projetos/${budget.projectId}/dashboard`
                                  )
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                              >
                                <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                                {budget.projectTitle || "Obra vinculada"}
                              </Button>
                            )}
                          </div>
                        </div>

                        <StatusBadge
                          status={budget.status}
                          label={statusInfo.label}
                          size="sm"
                        />
                      </div>

                      <div className="flex items-end justify-between gap-2 pt-2.5 border-t border-border/70">
                        <div>
                          <span className="text-[11px] font-mono text-muted-foreground block tabular-nums">
                            Validade: {formatShortDatePtBr(budget.validUntil)}
                          </span>
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono font-bold text-foreground text-base tabular-nums">
                              {formatCurrency(budget.totalAmount)}
                            </span>
                            {budget.estimatedMarginPercentage !== null && (
                              <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                {budget.estimatedMarginPercentage.toFixed(1)}%
                              </span>
                            )}
                          </div>
                        </div>

                        {deletingId === budget.id ? (
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={isRowPending}
                              className="min-h-11 px-3 text-xs"
                              onClick={() => setDeletingId(null)}
                            >
                              Não
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              disabled={isRowPending}
                              className="min-h-11 px-3 text-xs"
                              onClick={() => void handleDeleteBudget(budget.id)}
                            >
                              Excluir
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            {canConvert && (
                              <Button
                                type="button"
                                size="sm"
                                disabled={isRowPending}
                                onClick={() =>
                                  void handleConvertToProject(budget)
                                }
                                className="min-h-11 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1 px-3"
                              >
                                <FolderPlus
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.75}
                                />
                                <span>Converter</span>
                              </Button>
                            )}

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  disabled={isRowPending}
                                  className="h-11 w-11 text-muted-foreground hover:text-foreground"
                                  aria-label="Ações do orçamento"
                                >
                                  <MoreHorizontal
                                    className="h-4 w-4"
                                    strokeWidth={1.75}
                                  />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuItem
                                  onClick={() =>
                                    navigate(`/orcamentos/${budget.id}`)
                                  }
                                  className="min-h-10"
                                >
                                  <Eye
                                    className="h-4 w-4 text-muted-foreground"
                                    strokeWidth={1.75}
                                  />
                                  <span>Visualizar Proposta / PDF</span>
                                </DropdownMenuItem>

                                {canEditRow && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      navigate(`/orcamentos/${budget.id}/editar`)
                                    }
                                    className="min-h-10"
                                  >
                                    <Pencil
                                      className="h-4 w-4 text-primary"
                                      strokeWidth={1.75}
                                    />
                                    <span>Editar Orçamento</span>
                                  </DropdownMenuItem>
                                )}

                                {canConvertOrApprove &&
                                  budget.status !== "draft" &&
                                  budget.status !== "cancelled" && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        void handleCopyClientLink(budget)
                                      }
                                      className="min-h-10"
                                    >
                                      <Copy
                                        className="h-4 w-4 text-sky-600 dark:text-sky-400"
                                        strokeWidth={1.75}
                                      />
                                      <span>Gerar e Copiar Link Público</span>
                                    </DropdownMenuItem>
                                  )}

                                {canConvertOrApprove && (
                                  <>
                                    <DropdownMenuSeparator />
                                    {budget.status === "draft" && (
                                      <DropdownMenuItem
                                        onClick={() =>
                                          void handleStatusChange(
                                            budget,
                                            "sent"
                                          )
                                        }
                                        className="min-h-10"
                                      >
                                        <Send
                                          className="h-4 w-4 text-sky-600 dark:text-sky-400"
                                          strokeWidth={1.75}
                                        />
                                        <span>Enviar Proposta</span>
                                      </DropdownMenuItem>
                                    )}
                                    {(budget.status === "sent" ||
                                      budget.status === "in_review") && (
                                      <>
                                        <DropdownMenuItem
                                          onClick={() =>
                                            void handleStatusChange(
                                              budget,
                                              "approved"
                                            )
                                          }
                                          className="min-h-10 text-emerald-700 dark:text-emerald-300 font-medium"
                                        >
                                          <Check
                                            className="h-4 w-4"
                                            strokeWidth={1.75}
                                          />
                                          <span>Aprovar Proposta</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          onClick={() =>
                                            void handleStatusChange(
                                              budget,
                                              "rejected"
                                            )
                                          }
                                          className="min-h-10 text-rose-600 dark:text-rose-400"
                                        >
                                          <XCircle
                                            className="h-4 w-4"
                                            strokeWidth={1.75}
                                          />
                                          <span>Marcar como Recusado</span>
                                        </DropdownMenuItem>
                                      </>
                                    )}
                                    {canConvert && (
                                      <DropdownMenuItem
                                        onClick={() =>
                                          void handleConvertToProject(budget)
                                        }
                                        className="min-h-10 text-emerald-700 dark:text-emerald-300 font-semibold"
                                      >
                                        <FolderPlus
                                          className="h-4 w-4"
                                          strokeWidth={1.75}
                                        />
                                        <span>Converter em Projeto (Obra)</span>
                                      </DropdownMenuItem>
                                    )}
                                    {canDeleteRow && (
                                      <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                          onClick={() =>
                                            setDeletingId(budget.id)
                                          }
                                          className="min-h-10 text-rose-600 dark:text-rose-400"
                                        >
                                          <Trash2
                                            className="h-4 w-4"
                                            strokeWidth={1.75}
                                          />
                                          <span>Excluir Rascunho</span>
                                        </DropdownMenuItem>
                                      </>
                                    )}
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Tabela Desktop/Tablet (md:+) */}
              <div className="hidden md:block rounded-xl border border-border bg-card overflow-x-auto shadow-card">
                <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-32">Código</TableHead>
                    <TableHead>Título &amp; Cliente</TableHead>
                    <TableHead className="w-24 text-center">Tipo</TableHead>
                    <TableHead className="w-28">Atualizado</TableHead>
                    <TableHead className="w-28">Validade</TableHead>
                    <TableHead className="w-36 text-right">Valor Total</TableHead>
                    <TableHead className="w-32 text-center">Status</TableHead>
                    <TableHead className="w-44 text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {groupItems.map((budget) => {
                    const statusInfo =
                      BUDGET_STATUS_CONFIG[budget.status] ||
                      BUDGET_STATUS_CONFIG.draft
                    const typeInfo =
                      BUDGET_TYPE_CONFIG[budget.budgetType] ||
                      BUDGET_TYPE_CONFIG.base
                    const canConvert =
                      canConvertOrApprove &&
                      budget.status === "approved" &&
                      !budget.projectId
                    const canEditRow =
                      budget.status === "draft" ||
                      (canConvertOrApprove && budget.status === "in_review")
                    const canDeleteRow =
                      canConvertOrApprove &&
                      (budget.status === "draft" ||
                        budget.status === "cancelled")
                    const isRowPending = pendingBudgetId === budget.id

                    return (
                      <TableRow key={budget.id}>
                        <TableCell className="py-3.5 font-mono text-xs font-bold text-foreground">
                          {budget.code}
                        </TableCell>

                        <TableCell className="py-3.5">
                          <div className="space-y-0.5">
                            <Button
                              type="button"
                              variant="unstyled"
                              size="auto"
                              onClick={() =>
                                navigate(`/orcamentos/${budget.id}`)
                              }
                              className="font-bold text-foreground text-sm hover:text-primary hover:underline text-left block"
                            >
                              {budget.title}
                            </Button>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              <span>{budget.clientName}</span>
                              {budget.projectId && (
                                <Button
                                  type="button"
                                  variant="unstyled"
                                  size="auto"
                                  onClick={() =>
                                    navigate(
                                      `/projetos/${budget.projectId}/dashboard`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                                >
                                  <ExternalLink
                                    className="h-3 w-3"
                                    strokeWidth={1.75}
                                  />
                                  {budget.projectTitle || "Obra vinculada"}
                                </Button>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="py-3.5 text-center">
                          <StatusBadge
                            status={budget.budgetType}
                            label={typeInfo.label}
                            showDot={false}
                            size="sm"
                          />
                        </TableCell>

                        <TableCell className="py-3.5 text-xs text-muted-foreground font-mono tabular-nums whitespace-nowrap">
                          {formatShortDatePtBr(
                            budget.updatedAt || budget.createdAt
                          )}
                        </TableCell>

                        <TableCell className="py-3.5 text-xs text-muted-foreground font-mono tabular-nums whitespace-nowrap">
                          {formatShortDatePtBr(budget.validUntil)}
                        </TableCell>

                        <TableCell className="py-3.5 text-right font-mono font-bold text-foreground text-sm tabular-nums">
                          <div>{formatCurrency(budget.totalAmount)}</div>
                          {budget.estimatedMarginPercentage !== null && (
                            <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                              Margem:{" "}
                              {budget.estimatedMarginPercentage.toFixed(1)}%
                            </span>
                          )}
                        </TableCell>

                        <TableCell className="py-3.5 text-center">
                          <StatusBadge
                            status={budget.status}
                            label={statusInfo.label}
                            size="sm"
                          />
                        </TableCell>

                        <TableCell className="py-3.5 text-right">
                          {deletingId === budget.id ? (
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={isRowPending}
                                className="h-7 text-xs px-2"
                                onClick={() => setDeletingId(null)}
                              >
                                Não
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                disabled={isRowPending}
                                className="h-7 text-xs px-2"
                                onClick={() =>
                                  void handleDeleteBudget(budget.id)
                                }
                              >
                                Excluir
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              {canConvert && (
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={isRowPending}
                                  onClick={() =>
                                    void handleConvertToProject(budget)
                                  }
                                  className="h-7 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1 px-2.5 shadow-2xs"
                                >
                                  <FolderPlus
                                    className="h-3.5 w-3.5"
                                    strokeWidth={1.75}
                                  />
                                  <span>Converter</span>
                                </Button>
                              )}

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    disabled={isRowPending}
                                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                    title="Ações do orçamento"
                                  >
                                    <MoreHorizontal
                                      className="h-4 w-4"
                                      strokeWidth={1.75}
                                    />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                  align="end"
                                  className="w-56"
                                >
                                  <DropdownMenuItem
                                    onClick={() =>
                                      navigate(`/orcamentos/${budget.id}`)
                                    }
                                  >
                                    <Eye
                                      className="h-4 w-4 text-muted-foreground"
                                      strokeWidth={1.75}
                                    />
                                    <span>Visualizar Proposta / PDF</span>
                                  </DropdownMenuItem>

                                  {canEditRow && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        navigate(
                                          `/orcamentos/${budget.id}/editar`
                                        )
                                      }
                                    >
                                      <Pencil
                                        className="h-4 w-4 text-primary"
                                        strokeWidth={1.75}
                                      />
                                      <span>Editar Orçamento</span>
                                    </DropdownMenuItem>
                                  )}

                                  {canConvertOrApprove &&
                                    budget.status !== "draft" &&
                                    budget.status !== "cancelled" && (
                                      <DropdownMenuItem
                                        onClick={() =>
                                          void handleCopyClientLink(budget)
                                        }
                                      >
                                        <Copy
                                          className="h-4 w-4 text-sky-600 dark:text-sky-400"
                                          strokeWidth={1.75}
                                        />
                                        <span>Gerar e Copiar Link Público</span>
                                      </DropdownMenuItem>
                                    )}

                                  {canConvertOrApprove && (
                                    <>
                                      <DropdownMenuSeparator />
                                      {budget.status === "draft" && (
                                        <DropdownMenuItem
                                          onClick={() =>
                                            void handleStatusChange(
                                              budget,
                                              "sent"
                                            )
                                          }
                                        >
                                          <Send
                                            className="h-4 w-4 text-sky-600 dark:text-sky-400"
                                            strokeWidth={1.75}
                                          />
                                          <span>Enviar Proposta</span>
                                        </DropdownMenuItem>
                                      )}
                                      {(budget.status === "sent" ||
                                        budget.status === "in_review") && (
                                        <>
                                          <DropdownMenuItem
                                            onClick={() =>
                                              void handleStatusChange(
                                                budget,
                                                "approved"
                                              )
                                            }
                                            className="text-emerald-700 dark:text-emerald-300 font-medium"
                                          >
                                            <Check
                                              className="h-4 w-4"
                                              strokeWidth={1.75}
                                            />
                                            <span>Aprovar Proposta</span>
                                          </DropdownMenuItem>
                                          <DropdownMenuItem
                                            onClick={() =>
                                              void handleStatusChange(
                                                budget,
                                                "rejected"
                                              )
                                            }
                                            className="text-rose-600 dark:text-rose-400"
                                          >
                                            <XCircle
                                              className="h-4 w-4"
                                              strokeWidth={1.75}
                                            />
                                            <span>Marcar como Recusado</span>
                                          </DropdownMenuItem>
                                        </>
                                      )}
                                      {canConvert && (
                                        <DropdownMenuItem
                                          onClick={() =>
                                            void handleConvertToProject(budget)
                                          }
                                          className="text-emerald-700 dark:text-emerald-300 font-semibold"
                                        >
                                          <FolderPlus
                                            className="h-4 w-4"
                                            strokeWidth={1.75}
                                          />
                                          <span>Converter em Projeto (Obra)</span>
                                        </DropdownMenuItem>
                                      )}
                                      {canDeleteRow && (
                                        <>
                                          <DropdownMenuSeparator />
                                          <DropdownMenuItem
                                            onClick={() =>
                                              setDeletingId(budget.id)
                                            }
                                            className="text-rose-600 dark:text-rose-400"
                                          >
                                            <Trash2
                                              className="h-4 w-4"
                                              strokeWidth={1.75}
                                            />
                                            <span>Excluir Rascunho</span>
                                          </DropdownMenuItem>
                                        </>
                                      )}
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              </div>
            </>
          )}
        />
      )}

      <MobileFab
        label="Novo Orçamento"
        icon={Plus}
        onClick={() => navigate("/orcamentos/novo")}
      />
    </PageContainer>
  )
}

export default BudgetsPage
