import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import {
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  Clock,
  Copy,
  CreditCard,
  FolderKanban,
  FolderPlus,
  KeyRound,
  Link2,
  Mail,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  Printer,
  Send,
  Share2,
  Trash2,
  XCircle,
} from "lucide-react"
import { PageContainer } from "@/components/shared/PageContainer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/components/ui/use-toast"
import {
  useBudgetDetail,
  useCreateBudgetPublicLink,
  useDeleteBudget,
  useRevokeBudgetPublicLink,
  useTransitionBudgetStatus,
} from "@/hooks/api/useBudgets"
import { useCreateProjectFromBudget } from "@/hooks/api/useProjects"
import { useCurrentTenant } from "@/hooks/api/useTenancy"
import { useSmartBack } from "@/hooks/useSmartBack"
import {
  formatDocumentDisplay,
  formatPhoneDisplay,
  onlyDigits,
} from "@/utils/masks"
import { ApiError, getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type { BudgetStatus } from "@/types/budget"
import { BUDGET_STATUS_CONFIG, BUDGET_TYPE_CONFIG } from "@/types/budget"
import type { CatalogItemType } from "@/types/catalog"
import { formatCurrency } from "@/utils/calculations"
import { formatShortDatePtBr } from "@/utils/dateGrouping"

const SECTION_META: Record<
  CatalogItemType,
  { title: string; badgeClass: string }
> = {
  labor: {
    title: "Serviços & Mão de Obra",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  material: {
    title: "Materiais & Insumos",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  subcontract: {
    title: "Equipe Auxiliar & Terceiros",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
}

export function BudgetDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const goBack = useSmartBack("/orcamentos")
  const { toast } = useToast()

  const user = useAuthStore((state) => state.user)
  const { data: budget, isLoading } = useBudgetDetail(id)
  const { data: currentTenant } = useCurrentTenant()

  const transitionMutation = useTransitionBudgetStatus()
  const createPublicLinkMutation = useCreateBudgetPublicLink()
  const revokePublicLinkMutation = useRevokeBudgetPublicLink()
  const deleteBudgetMutation = useDeleteBudget()
  const convertToProjectMutation = useCreateProjectFromBudget()

  const [isDeleting, setIsDeleting] = useState(false)

  if (isLoading) {
    return (
      <PageContainer className="max-w-4xl space-y-6 pb-20">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-[520px] w-full rounded-2xl" />
      </PageContainer>
    )
  }

  if (!budget) {
    return (
      <PageContainer className="py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          Orçamento não encontrado
        </h2>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          O código pode estar incorreto ou o orçamento foi removido do sistema.
        </p>
        <Button variant="outline" onClick={() => goBack("/orcamentos")}>
          Voltar para Orçamentos
        </Button>
      </PageContainer>
    )
  }

  const brand = currentTenant?.settings
  const primaryColor = brand?.primaryColor || "#0f172a"
  const companyName = brand?.companyName || user?.companyName || "MediPro"

  const statusInfo =
    BUDGET_STATUS_CONFIG[budget.status] || BUDGET_STATUS_CONFIG.draft
  const typeInfo =
    BUDGET_TYPE_CONFIG[budget.budgetType] || BUDGET_TYPE_CONFIG.base

  const isSupervisor = user?.role === "PROJECT_SUPERVISOR"
  const canManageStatus =
    user?.role === "MANAGER" ||
    user?.role === "SOLO" ||
    user?.role === "MASTER"
  const canEdit =
    budget.status === "draft" ||
    (canManageStatus && budget.status === "in_review")
  const canConvert =
    canManageStatus && budget.status === "approved" && !budget.projectId
  const canDelete =
    canManageStatus &&
    (budget.status === "draft" || budget.status === "cancelled")

  const effectiveSignatureUrl = budget.signatureUrl || brand?.signatureUrl
  const effectiveSignatureName =
    budget.signatureName || brand?.signerName || companyName

  const groupedItems = {
    labor: budget.items.filter((i) => i.itemType === "labor"),
    material: budget.items.filter((i) => i.itemType === "material"),
    subcontract: budget.items.filter((i) => i.itemType === "subcontract"),
  }

  const isBusy =
    transitionMutation.isPending ||
    createPublicLinkMutation.isPending ||
    revokePublicLinkMutation.isPending ||
    deleteBudgetMutation.isPending ||
    convertToProjectMutation.isPending

  const handleTransition = async (nextStatus: BudgetStatus) => {
    try {
      await transitionMutation.mutateAsync({
        id: budget.id,
        data: { status: nextStatus },
      })
      toast({
        title: "Status atualizado",
        description: `Proposta ${budget.code} alterada para ${
          BUDGET_STATUS_CONFIG[nextStatus]?.label || nextStatus
        }.`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao alterar status",
        description: getApiErrorMessage(error),
      })
      if (error instanceof ApiError && error.code === "signature_required") {
        navigate("/configuracoes")
      }
    }
  }

  const handleGenerateAndCopyPublicLink = async () => {
    try {
      const link = await createPublicLinkMutation.mutateAsync({
        id: budget.id,
        data: { expiresInDays: 30, revokePreviousActiveLinks: false },
      })
      const publicUrl = `${window.location.origin}/#/public/budgets/${link.publicToken}`
      await navigator.clipboard.writeText(publicUrl)
      toast({
        title: "Link Público Gerado e Copiado!",
        description: `Código de autorização de 6 dígitos: ${link.authorizationCode}`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Não foi possível gerar o link público",
        description: getApiErrorMessage(error),
      })
      if (error instanceof ApiError && error.code === "signature_required") {
        navigate("/configuracoes")
      }
    }
  }

  const handleCopyTokenUrl = async (publicToken: string) => {
    const publicUrl = `${window.location.origin}/#/public/budgets/${publicToken}`
    await navigator.clipboard.writeText(publicUrl)
    toast({ title: "Link público copiado!" })
  }

  const handleCopyAuthorizationCode = async (code: string) => {
    await navigator.clipboard.writeText(code)
    toast({
      title: "Código de autorização copiado!",
      description: `Código ${code} pronto para envio ao cliente.`,
    })
  }

  const handleRevokeLink = async (linkId: string) => {
    try {
      await revokePublicLinkMutation.mutateAsync({ id: budget.id, linkId })
      toast({ title: "Link público revogado" })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao revogar link",
        description: getApiErrorMessage(error),
      })
    }
  }

  const handleConvert = async () => {
    try {
      const project = await convertToProjectMutation.mutateAsync({
        budgetId: budget.id,
        data: {},
      })
      toast({
        title: "Obra criada a partir do orçamento!",
      })
      navigate(`/projetos/${project.id}/dashboard`)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro na conversão",
        description: getApiErrorMessage(error),
      })
    }
  }

  const handleDelete = async () => {
    try {
      await deleteBudgetMutation.mutateAsync(budget.id)
      toast({ title: "Orçamento excluído" })
      goBack("/orcamentos")
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao excluir orçamento",
        description: getApiErrorMessage(error),
      })
    }
  }

  return (
    <PageContainer className="max-w-4xl space-y-6 pb-20 print:max-w-none print:p-0 print:space-y-0">
      {/* Barra de Controle Superior */}
      <div className="print:hidden rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => goBack()}
            className="h-8 -ml-2 text-xs font-semibold text-slate-600 hover:text-slate-900 gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Voltar</span>
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
              #{budget.code}
            </span>
            <Badge
              variant="outline"
              className={`text-[10px] font-bold ${typeInfo.badgeClass}`}
            >
              {typeInfo.label}
            </Badge>
            <Badge
              variant="outline"
              className={`text-[10px] font-semibold ${statusInfo.badgeClass}`}
            >
              {statusInfo.label}
            </Badge>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pt-1">
          <div className="space-y-2 flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 leading-snug break-words">
              {budget.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
              <div className="flex items-center gap-1.5 font-medium text-slate-700">
                <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>{budget.client.name}</span>
              </div>

              {budget.projectId && (
                <Link
                  to={`/projetos/${budget.projectId}/dashboard`}
                  className="flex items-center gap-1.5 text-amber-700 hover:text-amber-800 font-semibold hover:underline"
                >
                  <FolderKanban className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  <span className="truncate max-w-[220px]">
                    {budget.projectTitle || "Obra Vinculada"}
                  </span>
                </Link>
              )}

              <div className="flex items-center gap-1.5 text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>Validade: {formatShortDatePtBr(budget.validUntil)}</span>
              </div>

              {budget.executionDeadline && (
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>Prazo: {budget.executionDeadline}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-stretch md:self-start justify-start md:justify-end pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0">
            {canManageStatus && budget.status === "draft" ? (
              <Button
                type="button"
                size="sm"
                disabled={isBusy}
                onClick={() => void handleTransition("sent")}
                className="h-9 text-xs gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-xs"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Enviar Proposta</span>
              </Button>
            ) : canManageStatus &&
              (budget.status === "sent" || budget.status === "in_review") ? (
              <Button
                type="button"
                size="sm"
                disabled={isBusy}
                onClick={() => void handleTransition("approved")}
                className="h-9 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Aprovar Proposta</span>
              </Button>
            ) : null}

            {canEdit && (
              <Button
                type="button"
                size="sm"
                disabled={isBusy}
                onClick={() => navigate(`/orcamentos/${budget.id}/editar`)}
                className="h-9 text-xs gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold shadow-xs"
              >
                <Pencil className="h-3.5 w-3.5 text-amber-400" />
                <span>Editar</span>
              </Button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={isBusy}
                  className="h-9 w-9 border-slate-300 text-slate-600 hover:text-slate-900"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                {canManageStatus &&
                  budget.status !== "draft" &&
                  budget.status !== "cancelled" && (
                    <DropdownMenuItem
                      onClick={() => void handleGenerateAndCopyPublicLink()}
                    >
                      <Share2 className="h-4 w-4 text-emerald-600" />
                      <span>Gerar &amp; Copiar Link Público</span>
                    </DropdownMenuItem>
                  )}

                <DropdownMenuItem onClick={() => window.print()}>
                  <Printer className="h-4 w-4 text-slate-500" />
                  <span>Imprimir / Salvar PDF (A4)</span>
                </DropdownMenuItem>

                {canConvert && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => void handleConvert()}
                      className="text-emerald-700 font-semibold"
                    >
                      <FolderPlus className="h-4 w-4 text-emerald-600" />
                      <span>Converter em Obra</span>
                    </DropdownMenuItem>
                  </>
                )}

                {canManageStatus &&
                  (budget.status === "sent" ||
                    budget.status === "in_review") && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => void handleTransition("rejected")}
                        className="text-rose-600"
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Marcar como Recusado</span>
                      </DropdownMenuItem>
                    </>
                  )}

                {canDelete && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => setIsDeleting(true)}
                      className="text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Excluir Orçamento</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {isDeleting && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-rose-800">
              Confirma a exclusão permanente deste rascunho?
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsDeleting(false)}
                className="h-7 text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={isBusy}
                onClick={() => void handleDelete()}
                className="h-7 text-xs bg-rose-600 hover:bg-rose-700"
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Resumo Financeiro Interno (oculto para PROJECT_SUPERVISOR pelo backend -> null) */}
      {!isSupervisor && budget.estimatedCostTotal !== null && (
        <div className="print:hidden rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-slate-500 block">Custo Estimado</span>
            <strong className="font-mono text-sm text-slate-900">
              {formatCurrency(budget.estimatedCostTotal)}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Margem Prevista (R$)</span>
            <strong className="font-mono text-sm text-emerald-700">
              {formatCurrency(budget.estimatedMarginAmount ?? 0)}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Margem (%)</span>
            <strong className="font-mono text-sm text-emerald-700">
              {(budget.estimatedMarginPercentage ?? 0).toFixed(1)}%
            </strong>
          </div>
        </div>
      )}

      {/* Links Públicos Ativos */}
      {canManageStatus &&
        budget.status !== "draft" &&
        budget.status !== "cancelled" && (
          <div className="print:hidden rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-3 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Links Públicos de Aprovação ({budget.activePublicLinks.length})
                </h3>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={() => void handleGenerateAndCopyPublicLink()}
                className="h-8 text-xs gap-1.5"
              >
                <Share2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Gerar Novo Link</span>
              </Button>
            </div>

            {budget.activePublicLinks.length === 0 ? (
              <p className="text-xs text-slate-500">
                Nenhum link público gerado ainda. Clique em &quot;Gerar Novo
                Link&quot; para compartilhar com o cliente.
              </p>
            ) : (
              <div className="space-y-2">
                {budget.activePublicLinks.map((link) => (
                  <div
                    key={link.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="font-mono text-[11px] text-slate-700 truncate">
                        /#/public/budgets/{link.publicToken}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-100/90 border border-amber-200 px-2 py-0.5 font-mono font-bold text-amber-900">
                          <KeyRound className="h-3 w-3 text-amber-700" />
                          Código: {link.authorizationCode}
                        </span>
                        <span>
                          Visualizações: <strong>{link.viewCount}</strong>
                          {link.expiresAt
                            ? ` · Expira em ${formatShortDatePtBr(link.expiresAt)}`
                            : ""}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void handleCopyAuthorizationCode(
                            link.authorizationCode
                          )
                        }
                        className="h-7 text-xs gap-1 bg-white border-amber-200 text-amber-900 hover:bg-amber-50"
                      >
                        <KeyRound className="h-3 w-3" />
                        Copiar código
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void handleCopyTokenUrl(link.publicToken)}
                        className="h-7 text-xs gap-1 bg-white"
                      >
                        <Copy className="h-3 w-3" />
                        Copiar link
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isBusy}
                        onClick={() => void handleRevokeLink(link.id)}
                        className="h-7 text-xs text-rose-600 hover:bg-rose-50"
                      >
                        Revogar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      {/* Folha A4 Oficial Timbrada */}
      <article className="bg-white rounded-2xl border border-slate-200/90 shadow-md overflow-hidden print:rounded-none print:border-0 print:shadow-none">
        <div
          className="h-3 w-full"
          style={{ backgroundColor: primaryColor }}
        />

        <div className="p-6 sm:p-10 space-y-8 print:p-6">
          <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b border-slate-200 pb-6">
            <div className="flex items-start gap-4">
              {brand?.logoUrl ? (
                <img
                  src={brand.logoUrl}
                  alt={companyName}
                  className="h-16 w-24 object-contain rounded-lg border border-slate-100 p-1 bg-white shrink-0"
                />
              ) : (
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-white font-black text-xl shadow-xs"
                  style={{ backgroundColor: primaryColor }}
                >
                  {companyName.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                  {companyName}
                </h2>
                {brand?.documentNumber && (
                  <p className="text-xs font-mono text-slate-500">
                    {onlyDigits(brand.documentNumber).length > 11 ? "CNPJ" : "CPF"}:{" "}
                    {formatDocumentDisplay(brand.documentNumber)}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  {brand?.phone && (
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      {formatPhoneDisplay(brand.phone)}
                    </span>
                  )}
                  {brand?.email && (
                    <span className="flex items-center gap-1">
                      <Mail className="h-3 w-3" />
                      {brand.email}
                    </span>
                  )}
                </div>
                {brand?.address && (
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="h-3 w-3 shrink-0" />
                    {brand.address}
                  </p>
                )}
              </div>
            </div>

            <div className="sm:text-right space-y-1 shrink-0">
              <span
                className="inline-block rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: primaryColor }}
              >
                Proposta Comercial
              </span>
              <p className="font-mono text-base font-black text-slate-900 pt-1">
                {budget.code}
              </p>
              <p className="text-xs text-slate-500">
                Emissão: {formatShortDatePtBr(budget.createdAt)}
              </p>
            </div>
          </header>

          <section className="grid grid-cols-1 sm:grid-cols-12 gap-4 rounded-xl bg-slate-50/80 border border-slate-200/80 p-5">
            <div className="sm:col-span-7 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Objeto / Obra Orçada
              </span>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                {budget.title}
              </h3>
              {budget.description && (
                <p className="text-xs text-slate-600">{budget.description}</p>
              )}
              <p className="text-xs text-slate-500">
                Modalidade:{" "}
                <strong className="text-slate-700">
                  {budget.budgetType === "additive"
                    ? "Orçamento Aditivo de Obra"
                    : "Proposta Base de Execução"}
                </strong>
              </p>
            </div>

            <div className="sm:col-span-5 space-y-1 sm:border-l sm:border-slate-200 sm:pl-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Preparado Para (Cliente)
              </span>
              <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
                <span>{budget.client.name}</span>
              </p>
              {budget.client.companyName && (
                <p className="text-xs text-slate-600">
                  {budget.client.companyName}
                </p>
              )}
              {budget.client.phone && (
                <p className="text-xs text-slate-500">
                  {formatPhoneDisplay(budget.client.phone)}
                </p>
              )}
              {budget.address && (
                <p className="text-[11px] text-slate-500">
                  {[
                    budget.address.street,
                    budget.address.number,
                    budget.address.city,
                    budget.address.state,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              )}
            </div>
          </section>

          <section className="space-y-6">
            {(["labor", "material", "subcontract"] as const).map((typeKey) => {
              const groupItems = groupedItems[typeKey]
              if (groupItems.length === 0) return null

              const meta = SECTION_META[typeKey]
              const groupSubtotal = groupItems.reduce(
                (sum, i) => sum + i.subtotal,
                0
              )

              return (
                <div key={typeKey} className="space-y-2.5 break-inside-avoid">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        {meta.title}
                      </Badge>
                      <span className="text-xs text-slate-400">
                        ({groupItems.length}{" "}
                        {groupItems.length === 1 ? "item" : "itens"})
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-800">
                      Subtotal: {formatCurrency(groupSubtotal)}
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-200 overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[480px]">
                      <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="p-3 w-[22%]">Ambiente / Local</th>
                          <th className="p-3">Descrição</th>
                          <th className="p-3 text-center w-24">Qtd.</th>
                          <th className="p-3 text-right w-28">Unitário</th>
                          <th className="p-3 text-right w-28">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {groupItems.map((item) => (
                          <tr key={item.id}>
                            <td className="p-3 text-slate-600 font-medium">
                              {item.environment || "Geral"}
                            </td>
                            <td className="p-3 font-semibold text-slate-900">
                              {item.itemName}
                            </td>
                            <td className="p-3 text-center font-mono text-slate-700">
                              {item.quantity} {item.unitCode}
                            </td>
                            <td className="p-3 text-right font-mono text-slate-600">
                              {formatCurrency(item.unitSalePrice)}
                            </td>
                            <td className="p-3 text-right font-mono font-bold text-slate-900">
                              {formatCurrency(item.subtotal)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            })}
          </section>

          <section className="break-inside-avoid rounded-xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              {budget.laborTotal > 0 && (
                <div>
                  <span className="text-slate-500 block">Mão de Obra</span>
                  <strong className="font-mono text-slate-800">
                    {formatCurrency(budget.laborTotal)}
                  </strong>
                </div>
              )}
              {budget.materialTotal > 0 && (
                <div>
                  <span className="text-slate-500 block">Materiais</span>
                  <strong className="font-mono text-slate-800">
                    {formatCurrency(budget.materialTotal)}
                  </strong>
                </div>
              )}
              {budget.subcontractTotal > 0 && (
                <div>
                  <span className="text-slate-500 block">Terceiros</span>
                  <strong className="font-mono text-slate-800">
                    {formatCurrency(budget.subcontractTotal)}
                  </strong>
                </div>
              )}
              {budget.discountAmount > 0 && (
                <div>
                  <span className="text-slate-500 block">Desconto</span>
                  <strong className="font-mono text-rose-600">
                    -{formatCurrency(budget.discountAmount)}
                  </strong>
                </div>
              )}
              {budget.bdiAmount > 0 && (
                <div>
                  <span className="text-slate-500 block">
                    BDI ({budget.bdiPercentage}%)
                  </span>
                  <strong className="font-mono text-slate-800">
                    {formatCurrency(budget.bdiAmount)}
                  </strong>
                </div>
              )}
              {budget.surchargeAmount > 0 && (
                <div>
                  <span className="text-slate-500 block">Acréscimo</span>
                  <strong className="font-mono text-slate-800">
                    {formatCurrency(budget.surchargeAmount)}
                  </strong>
                </div>
              )}
            </div>

            <div
              className="rounded-xl px-5 py-3 text-white flex items-baseline justify-between sm:justify-end gap-4 shadow-xs"
              style={{ backgroundColor: primaryColor }}
            >
              <span className="text-xs font-bold uppercase tracking-wider opacity-90">
                Investimento Total:
              </span>
              <span className="text-xl sm:text-2xl font-black font-mono">
                {formatCurrency(budget.totalAmount)}
              </span>
            </div>
          </section>

          <section className="break-inside-avoid space-y-4 pt-2 border-t border-slate-200">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Prazo de Execução
                </span>
                <p className="font-semibold text-slate-800">
                  {budget.executionDeadline}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <CreditCard className="h-3 w-3" />
                  Forma de Pagamento
                </span>
                <p className="font-semibold text-slate-800">
                  {budget.paymentTerms}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Validade desta Proposta
                </span>
                <p className="font-semibold text-slate-800 font-mono">
                  Até {formatShortDatePtBr(budget.validUntil)}
                </p>
              </div>
            </div>

            {budget.termsAndConditions && (
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-1.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Termos, Condições Gerais e Garantias
                </h4>
                <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                  {budget.termsAndConditions}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6 text-center text-xs text-slate-600">
              <div>
                <div className="h-16 flex items-end justify-center pb-1.5">
                  {effectiveSignatureUrl && (
                    <img
                      src={effectiveSignatureUrl}
                      alt={`Assinatura digital de ${effectiveSignatureName}`}
                      className="max-h-14 max-w-[220px] object-contain"
                    />
                  )}
                </div>
                <div className="border-t border-slate-300 pt-2">
                  <p className="font-bold text-slate-800">
                    {effectiveSignatureName}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Responsável Técnico / Proponente ({companyName})
                  </p>
                </div>
              </div>
              <div>
                <div className="h-16" />
                <div className="border-t border-slate-300 pt-2">
                  <p className="font-bold text-slate-800">
                    {budget.client.name || "De Acordo - Cliente"}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Aprovação do Contratante / Data
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </article>
    </PageContainer>
  )
}

export default BudgetDetailPage
