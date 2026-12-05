import { useEffect, useRef, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Building2,
  Calendar,
  Camera,
  Car,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderKanban,
  Hotel,
  Lock,
  MoreHorizontal,
  Pencil,
  Printer,
  RotateCcw,
  Trash2,
  User,
  Utensils,
  Wrench,
  X,
} from "lucide-react"
import { PageContainer } from "@/components/shared/PageContainer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"
import {
  useDeleteMeasurement,
  useMeasurementDetail,
  useReviewMeasurement,
  useSubmitMeasurement,
} from "@/hooks/api/useMeasurements"
import { useCurrentTenant, useRecordRecentAccess } from "@/hooks/api/useTenancy"
import { useSmartBack } from "@/hooks/useSmartBack"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type { ReviewMeasurementItemInput } from "@/types/api"
import {
  EXCEEDED_REASON_LABELS,
  type AuditStatus,
} from "@/types/measurement"
import { formatCurrency } from "@/utils/calculations"
import { formatShortDatePtBr } from "@/utils/dateGrouping"
import {
  exportMeasurementsToCSV,
  exportMeasurementToPDF,
} from "@/utils/exportUtils"
import {
  isMeasurementPendingStatus,
  isMeasurementRevisionStatus,
  mapMeasurementDetailToView,
} from "@/utils/measurementMappers"
import { MeasurementStatusBadge } from "./components/MeasurementStatusBadge"

export function MeasurementDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const goBack = useSmartBack("/medicoes")
  const { toast } = useToast()

  const user = useAuthStore((s) => s.user)
  const { data: detail, isLoading } = useMeasurementDetail(id)
  const { data: currentTenant } = useCurrentTenant()

  const submitMeasurementMutation = useSubmitMeasurement()
  const deleteMeasurementMutation = useDeleteMeasurement()
  const reviewMeasurementMutation = useReviewMeasurement()
  const { mutate: recordRecentAccess } = useRecordRecentAccess()

  const recordedIdRef = useRef<string | null>(null)
  useEffect(() => {
    if (detail?.id && recordedIdRef.current !== detail.id) {
      recordedIdRef.current = detail.id
      recordRecentAccess({
        entityType: "measurement",
        entityId: detail.id,
      })
    }
  }, [detail?.id, recordRecentAccess])

  const [isDeleting, setIsDeleting] = useState(false)
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null)
  const [itemAuditDecisions, setItemAuditDecisions] = useState<
    Record<string, "approved" | "rejected" | undefined>
  >({})
  const [isReworkDialogOpen, setIsReworkDialogOpen] = useState(false)
  const [reworkNote, setReworkNote] = useState("")

  const canAudit =
    user?.role === "MANAGER" ||
    user?.role === "PROJECT_SUPERVISOR" ||
    user?.role === "MASTER"

  if (isLoading) {
    return (
      <PageContainer className="max-w-4xl space-y-6 pb-20">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </PageContainer>
    )
  }

  if (!detail) {
    return (
      <PageContainer className="py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          Medição não encontrada
        </h2>
        <p className="text-sm text-slate-500">
          A medição solicitada não existe ou foi removida.
        </p>
        <Button onClick={() => goBack("/medicoes")} variant="outline">
          Voltar para Medições
        </Button>
      </PageContainer>
    )
  }

  const measurement = mapMeasurementDetailToView(detail)
  const canEdit =
    measurement.status !== "approved" && !measurement.isLockedInPayout
  const isDraft = measurement.status === "draft"
  const isPending = isMeasurementPendingStatus(measurement.status)
  const isRevision = isMeasurementRevisionStatus(measurement.status)

  const effectiveSignatureUrl =
    measurement.signatureUrl || currentTenant?.settings?.signatureUrl || undefined
  const effectiveSignatureName =
    measurement.signatureName ||
    currentTenant?.settings?.signerName ||
    measurement.collaboratorName ||
    user?.name ||
    "Profissional Responsável"

  const handleCopyLink = async () => {
    const fullUrl = `${window.location.origin}/#/medicoes/${measurement.id}`
    try {
      await navigator.clipboard.writeText(fullUrl)
      toast({
        title: "Link copiado",
        description:
          "O link interno da medição foi copiado para sua área de transferência.",
      })
    } catch {
      toast({
        title: "Link interno",
        description: fullUrl,
      })
    }
  }

  const handleFinalize = async () => {
    try {
      await submitMeasurementMutation.mutateAsync({
        measurementId: measurement.id,
        data: {},
      })
      toast({
        title: "Medição enviada para conferência",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao enviar medição",
        description: getApiErrorMessage(error),
      })
    }
  }

  const handleDelete = async () => {
    try {
      await deleteMeasurementMutation.mutateAsync(measurement.id)
      toast({ title: "Medição excluída" })
      goBack("/medicoes")
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao excluir medição",
        description: getApiErrorMessage(error),
      })
    }
  }

  const handleApproveMeasurement = async () => {
    const itemReviews: ReviewMeasurementItemInput[] = detail.items
      .filter(
        (item) =>
          item.auditStatus === "pending" || Boolean(itemAuditDecisions[item.id])
      )
      .map((item) => ({
        measurementItemId: item.id,
        auditStatus: itemAuditDecisions[item.id] ?? "approved",
        notes: null,
      }))

    try {
      await reviewMeasurementMutation.mutateAsync({
        measurementId: measurement.id,
        data: {
          decision: "approved",
          notes: null,
          signatureUrl: effectiveSignatureUrl ?? null,
          signatureName: effectiveSignatureName,
          itemReviews: itemReviews.length > 0 ? itemReviews : null,
        },
      })
      toast({
        title: "Medição aprovada com sucesso!",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao aprovar medição",
        description: getApiErrorMessage(error),
      })
    }
  }

  const handleConfirmRework = async () => {
    try {
      await reviewMeasurementMutation.mutateAsync({
        measurementId: measurement.id,
        data: {
          decision: "revision_requested",
          notes:
            reworkNote.trim() ||
            "Favor revisar os lançamentos e evidências informados.",
          signatureUrl: null,
          signatureName: null,
          itemReviews: null,
        },
      })
      setIsReworkDialogOpen(false)
      setReworkNote("")
      toast({
        title: "Medição devolvida para ajuste",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao solicitar ajuste",
        description: getApiErrorMessage(error),
      })
    }
  }

  return (
    <PageContainer className="max-w-4xl space-y-6 pb-20">
      {/* 1. Header Superior */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => goBack()}
            className="h-8 -ml-2 text-xs font-semibold text-slate-600 hover:text-slate-900 gap-1.5"
            title="Voltar para a página anterior"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Voltar</span>
          </Button>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
              {measurement.code || `#${measurement.id.slice(-6)}`}
            </span>
            <MeasurementStatusBadge status={measurement.status} />
            {measurement.isLockedInPayout && (
              <Badge className="bg-slate-100 text-slate-700 border-slate-300 text-[10px] gap-1">
                <Lock className="h-3 w-3" />
                Quitada em Folha
              </Badge>
            )}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pt-1">
          <div className="space-y-2 flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 leading-snug break-words">
              {measurement.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
              <div className="flex items-center gap-1.5 font-medium text-slate-700">
                <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>{measurement.clientName || "Cliente não informado"}</span>
              </div>

              {measurement.projectId && (
                <Link
                  to={`/projetos/${measurement.projectId}/dashboard`}
                  className="flex items-center gap-1.5 text-amber-700 hover:text-amber-800 font-semibold hover:underline"
                >
                  <FolderKanban className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  <span className="truncate max-w-[200px]">
                    {measurement.projectTitle || "Ver Obra"}
                  </span>
                </Link>
              )}

              <div className="flex items-center gap-1.5 text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>{formatShortDatePtBr(measurement.date)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-stretch md:self-start justify-start md:justify-end pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
            {isDraft && (
              <Button
                size="sm"
                disabled={submitMeasurementMutation.isPending}
                onClick={handleFinalize}
                className="h-9 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs flex-1 sm:flex-initial"
              >
                <Check className="h-3.5 w-3.5 text-white" />
                <span>
                  {submitMeasurementMutation.isPending
                    ? "Enviando..."
                    : "Finalizar Medição"}
                </span>
              </Button>
            )}

            {canAudit && isPending && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={reviewMeasurementMutation.isPending}
                  onClick={() => setIsReworkDialogOpen(true)}
                  className="h-9 text-xs gap-1.5 border-orange-300 text-orange-700 hover:bg-orange-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Pedir Ajuste</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={reviewMeasurementMutation.isPending}
                  onClick={handleApproveMeasurement}
                  className="h-9 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    {reviewMeasurementMutation.isPending
                      ? "Aprovando..."
                      : "Aprovar Medição"}
                  </span>
                </Button>
              </>
            )}

            {canEdit && (
              <Button
                size="sm"
                onClick={() => navigate(`/medicoes/editar/${measurement.id}`)}
                className="h-9 text-xs gap-1.5 font-semibold flex-1 sm:flex-initial"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Editar</span>
              </Button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 border-slate-300 text-slate-600 hover:text-slate-900"
                  title="Opções do documento"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem
                  onClick={() =>
                    exportMeasurementToPDF({
                      ...measurement,
                      signatureUrl: effectiveSignatureUrl,
                      signatureName: effectiveSignatureName,
                    })
                  }
                >
                  <Printer className="h-4 w-4 text-blue-600" />
                  <span>Imprimir / Salvar PDF</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() =>
                    exportMeasurementsToCSV(
                      [measurement],
                      `medicao-${measurement.code || measurement.id}.csv`
                    )
                  }
                >
                  <Download className="h-4 w-4 text-slate-600" />
                  <span>Exportar Planilha CSV</span>
                </DropdownMenuItem>

                {user?.role !== "MEMBER" && (
                  <DropdownMenuItem onClick={handleCopyLink}>
                    <Copy className="h-4 w-4 text-slate-500" />
                    <span>Copiar Link Interno</span>
                  </DropdownMenuItem>
                )}

                {canEdit && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => setIsDeleting(true)}
                      className="text-rose-600 focus:text-rose-700 focus:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4 text-rose-500" />
                      <span>Excluir Medição</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {isDeleting && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-900 animate-in fade-in">
          <div>
            <strong className="block font-bold">
              Deseja realmente excluir esta medição?
            </strong>
            <span>
              Esta ação não poderá ser desfeita. Todos os lançamentos deste
              documento serão removidos.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              disabled={deleteMeasurementMutation.isPending}
              onClick={() => setIsDeleting(false)}
              className="h-8 text-xs bg-white"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={deleteMeasurementMutation.isPending}
              onClick={handleDelete}
              className="h-8 text-xs bg-rose-600 hover:bg-rose-700 text-white"
            >
              {deleteMeasurementMutation.isPending
                ? "Excluindo..."
                : "Sim, Excluir Medição"}
            </Button>
          </div>
        </div>
      )}

      {isRevision && measurement.reworkNote && (
        <div className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50/90 p-4 text-xs text-orange-950">
          <AlertCircle className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold uppercase tracking-wider text-[11px] text-orange-800">
              Instruções de Ajuste do Encarregado / Gestor:
            </span>
            <p className="text-orange-900 leading-relaxed font-medium">
              {measurement.reworkNote}
            </p>
          </div>
        </div>
      )}

      {/* 2. Documento Principal */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-8 shadow-xs space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
          <div className="space-y-2">
            <div>
              <span className="text-slate-400 block font-semibold text-[10px] uppercase tracking-wider">
                Obra / Projeto:
              </span>
              {measurement.projectId ? (
                <Link
                  to={`/projetos/${measurement.projectId}/dashboard`}
                  className="font-bold text-slate-900 hover:text-amber-600 transition-colors flex items-center gap-1.5 mt-0.5"
                >
                  <FolderKanban className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  <span>{measurement.projectTitle || "Acessar Projeto"}</span>
                  <ExternalLink className="h-3 w-3 text-slate-400" />
                </Link>
              ) : (
                <span className="font-bold text-slate-800 block mt-0.5">
                  Avulsa (Sem obra vinculada)
                </span>
              )}
            </div>

            <div>
              <span className="text-slate-400 block font-semibold text-[10px] uppercase tracking-wider">
                Cliente / Faturamento:
              </span>
              <p className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>{measurement.clientName || "Cliente não informado"}</span>
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <span className="text-slate-400 block font-semibold text-[10px] uppercase tracking-wider">
                Profissional Responsável:
              </span>
              <p className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>
                  {measurement.collaboratorName || "Lançamento do Gestor"}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Tabela de Serviços */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-slate-400" />
              <span>
                Serviços e Metragens Aferidas ({measurement.items.length})
              </span>
            </h3>
            <div className="text-right">
              <span className="text-xs font-mono font-bold text-slate-700 block">
                Subtotal: {formatCurrency(measurement.servicesTotal)}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-x-auto shadow-2xs">
            <table className="w-full text-left text-xs min-w-[500px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="p-3.5">Serviço Cadastrado</th>
                  <th className="p-3.5">Variação / Material</th>
                  <th className="p-3.5 text-center">Quantidade</th>
                  <th className="p-3.5 text-right">Unitário</th>
                  <th className="p-3.5 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {measurement.items.map((item, index) => {
                  const hasAuditAlert = item.isExceeded || item.isOutOfScope
                  const effectiveAuditStatus: AuditStatus =
                    itemAuditDecisions[item.id] ?? item.auditStatus

                  return (
                    <tr key={item.id || index} className="group">
                      <td colSpan={5} className="p-0">
                        <div
                          className={`flex items-center justify-between p-3.5 ${
                            hasAuditAlert ? "bg-amber-50/25" : ""
                          }`}
                        >
                          <div className="flex-1 min-w-0 pr-4">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-slate-900">
                                {item.serviceName}
                              </span>
                              {item.isOutOfScope ? (
                                <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-[10px] font-bold uppercase">
                                  Fora de Escopo
                                </Badge>
                              ) : item.projectScopeItemId && !item.masterServiceId ? (
                                <Badge
                                  variant="outline"
                                  className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px] font-semibold"
                                >
                                  Item Avulso do Projeto
                                </Badge>
                              ) : item.projectScopeItemId && item.masterServiceId ? (
                                <Badge
                                  variant="outline"
                                  className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-semibold"
                                >
                                  Escopo (Catálogo)
                                </Badge>
                              ) : null}
                              {item.isExceeded && item.exceededQuantity ? (
                                <Badge className="bg-orange-100 text-orange-900 border-orange-300 text-[10px] font-bold">
                                  Excedente: +{item.exceededQuantity.toFixed(2)}{" "}
                                  {item.unit}
                                </Badge>
                              ) : null}
                            </div>
                            <div className="mt-0.5 text-slate-500 text-[11px]">
                              {item.materialName ? (
                                <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-800">
                                  {item.materialName}
                                </span>
                              ) : (
                                <span className="text-slate-400 italic">
                                  Padrão da obra
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-6 shrink-0 text-right">
                            <div className="w-24 text-center font-mono font-semibold text-slate-800">
                              {item.quantity} {item.unit}
                            </div>
                            <div className="w-24 font-mono text-slate-700">
                              <span>{formatCurrency(item.unitPrice)}</span>
                              {item.contractedUnitPrice != null &&
                                (!item.masterServiceId ||
                                  Math.abs(
                                    item.contractedUnitPrice - item.unitPrice
                                  ) > 0.005) && (
                                  <span className="block text-[10px] text-slate-400">
                                    Contratado:{" "}
                                    {formatCurrency(item.contractedUnitPrice)}
                                  </span>
                                )}
                            </div>
                            <div className="w-28 font-mono font-bold text-slate-900">
                              <span>{formatCurrency(item.subtotal)}</span>
                            </div>
                          </div>
                        </div>

                        {hasAuditAlert && (
                          <div className="bg-amber-50/30 px-3.5 pb-3 pt-0 border-b border-amber-100">
                            <div className="rounded-lg border border-amber-200/90 bg-white/95 p-3 text-xs space-y-2.5 shadow-2xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-slate-800 flex items-center gap-1.5 text-[11px]">
                                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                                    Auditoria de Item:
                                  </span>
                                  {effectiveAuditStatus === "pending" && (
                                    <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-[10px] font-bold">
                                      Auditoria Pendente
                                    </Badge>
                                  )}
                                  {effectiveAuditStatus === "approved" && (
                                    <Badge className="bg-emerald-100 text-emerald-900 border-emerald-300 text-[10px] font-bold">
                                      Item Aprovado
                                    </Badge>
                                  )}
                                  {effectiveAuditStatus === "rejected" && (
                                    <Badge className="bg-rose-100 text-rose-900 border-rose-300 text-[10px] font-bold">
                                      Item Rejeitado
                                    </Badge>
                                  )}
                                </div>

                                {canAudit && isPending && (
                                  <div className="flex items-center gap-2">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={
                                        effectiveAuditStatus === "approved"
                                      }
                                      onClick={() =>
                                        setItemAuditDecisions((prev) => ({
                                          ...prev,
                                          [item.id]: "approved",
                                        }))
                                      }
                                      className="h-7 text-[11px] font-semibold text-emerald-700 border-emerald-300 hover:bg-emerald-50 gap-1 px-2.5"
                                    >
                                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                                      Aprovar{" "}
                                      {item.isOutOfScope ? "Extra" : "Excedente"}
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={
                                        effectiveAuditStatus === "rejected"
                                      }
                                      onClick={() =>
                                        setItemAuditDecisions((prev) => ({
                                          ...prev,
                                          [item.id]: "rejected",
                                        }))
                                      }
                                      className="h-7 text-[11px] font-semibold text-rose-700 border-rose-300 hover:bg-rose-50 gap-1 px-2.5"
                                    >
                                      <X className="h-3.5 w-3.5 text-rose-600" />
                                      Rejeitar{" "}
                                      {item.isOutOfScope ? "Extra" : "Excedente"}
                                    </Button>
                                  </div>
                                )}
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                                <div className="sm:col-span-9 space-y-1">
                                  {item.exceededReason && (
                                    <p className="text-[11px] text-slate-600">
                                      <strong>Motivo do Excedente:</strong>{" "}
                                      <span className="text-slate-800">
                                        {EXCEEDED_REASON_LABELS[
                                          item.exceededReason
                                        ] || item.exceededReason}
                                      </span>
                                    </p>
                                  )}
                                  {item.justificationNotes && (
                                    <p className="text-[11px] text-slate-600 italic">
                                      <strong>
                                        Justificativa do instalador:
                                      </strong>{" "}
                                      &ldquo;{item.justificationNotes}&rdquo;
                                    </p>
                                  )}
                                </div>

                                {item.evidencePhotoUrl && (
                                  <div className="sm:col-span-3 flex items-center justify-start sm:justify-end">
                                    <Button
                                      type="button"
                                      variant="unstyled"
                                      size="auto"
                                      onClick={() =>
                                        setPreviewPhotoUrl(
                                          item.evidencePhotoUrl || null
                                        )
                                      }
                                      className="group relative rounded-lg border border-slate-200 overflow-hidden hover:border-amber-400 transition-all shadow-2xs"
                                      title="Clique para ampliar a foto de evidência da obra"
                                    >
                                      <img
                                        src={item.evidencePhotoUrl}
                                        alt="Foto de Evidência"
                                        className="h-12 w-20 object-cover group-hover:scale-105 transition-transform"
                                      />
                                      <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                        <Camera className="h-3.5 w-3.5 text-white" />
                                      </div>
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Despesas Operacionais */}
        {measurement.operationalCosts && measurement.costsTotal > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Car className="h-4 w-4 text-slate-400" />
                <span>Custos Operacionais e Despesas Anexadas</span>
              </h3>
              <span className="text-xs font-mono font-bold text-slate-700">
                Total Custos: {formatCurrency(measurement.costsTotal)}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {measurement.operationalCosts.transport ? (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200/80 shadow-2xs">
                    <Car className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">
                        Transporte
                      </span>
                      <strong className="font-mono text-slate-900">
                        {formatCurrency(measurement.operationalCosts.transport)}
                      </strong>
                    </div>
                  </div>
                ) : null}

                {measurement.operationalCosts.lodging ? (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200/80 shadow-2xs">
                    <Hotel className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">
                        Hospedagem
                      </span>
                      <strong className="font-mono text-slate-900">
                        {formatCurrency(measurement.operationalCosts.lodging)}
                      </strong>
                    </div>
                  </div>
                ) : null}

                {measurement.operationalCosts.food ? (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200/80 shadow-2xs">
                    <Utensils className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">
                        Alimentação
                      </span>
                      <strong className="font-mono text-slate-900">
                        {formatCurrency(measurement.operationalCosts.food)}
                      </strong>
                    </div>
                  </div>
                ) : null}

                {measurement.operationalCosts.extraSetup ? (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200/80 shadow-2xs">
                    <Wrench className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">
                        Setup / Risco
                      </span>
                      <strong className="font-mono text-slate-900">
                        {formatCurrency(
                          measurement.operationalCosts.extraSetup
                        )}
                      </strong>
                    </div>
                  </div>
                ) : null}
              </div>

              {measurement.operationalCosts.notes && (
                <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-600 space-y-1">
                  <span className="font-semibold text-slate-700 block text-[11px]">
                    Justificativa dos Custos Operacionais:
                  </span>
                  <p className="italic text-slate-800 leading-relaxed">
                    {measurement.operationalCosts.notes}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Fechamento */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            Documento emitido pelo <strong>MediPro</strong> • Sistema de
            Medições &amp; Obras
          </div>

          <div
            data-sidebar="true"
            className="flex flex-col items-end gap-1 rounded-xl border border-sidebar-border bg-sidebar text-sidebar-foreground print:bg-slate-900 print:text-white p-3.5 px-5 shadow-xs"
          >
            <div className="flex items-baseline justify-between sm:justify-end gap-3">
              <span className="text-xs font-semibold text-sidebar-foreground/75 print:text-slate-300 uppercase tracking-wider">
                Valor Total:
              </span>
              <span className="text-xl sm:text-2xl font-black font-mono tabular-nums text-amber-400">
                {formatCurrency(measurement.grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Assinaturas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6 border-t border-slate-100 text-center text-xs text-slate-600">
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
                Executor / Responsável pela Medição
              </p>
            </div>
          </div>

          <div>
            <div className="h-16" />
            <div className="border-t border-slate-300 pt-2">
              <p className="font-bold text-slate-800">
                {measurement.clientName || "Cliente / Fiscal da Obra"}
              </p>
              <p className="text-[11px] text-slate-400">
                Aprovação / Conferência da Obra
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Histórico de Status */}
      {detail.statusHistory.length > 0 && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Histórico de Auditoria & Transições
          </h3>
          <div className="space-y-2">
            {detail.statusHistory.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg bg-slate-50 px-3 py-2 border border-slate-100"
              >
                <div className="flex items-center gap-2">
                  <MeasurementStatusBadge status={ev.newStatus} />
                  <span className="text-slate-700 font-medium">
                    {ev.changedByName || "Sistema"}
                  </span>
                  {ev.notes && (
                    <span className="text-slate-500 italic">• {ev.notes}</span>
                  )}
                </div>
                <span className="text-[11px] text-slate-400 font-mono">
                  {formatShortDatePtBr(ev.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Pedir Ajuste */}
      <Dialog
        open={isReworkDialogOpen}
        onOpenChange={(open) => !open && setIsReworkDialogOpen(false)}
      >
        <DialogContent
          onClose={() => setIsReworkDialogOpen(false)}
          className="max-w-md bg-white"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Solicitar Ajuste na Medição
            </DialogTitle>
            <DialogDescription>
              Informe o que precisa ser corrigido antes da aprovação definitiva.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Textarea
              rows={4}
              value={reworkNote}
              onChange={(e) => setReworkNote(e.target.value)}
              placeholder="Descreva as divergências de metragem, itens ou evidências..."
              className="text-xs"
            />
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={reviewMeasurementMutation.isPending}
              onClick={() => setIsReworkDialogOpen(false)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={reviewMeasurementMutation.isPending}
              onClick={handleConfirmRework}
              className="bg-orange-600 hover:bg-orange-700 text-white text-xs gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {reviewMeasurementMutation.isPending
                ? "Enviando..."
                : "Devolver para Ajuste"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Lightbox Evidência */}
      <Dialog
        open={!!previewPhotoUrl}
        onOpenChange={(open) => !open && setPreviewPhotoUrl(null)}
      >
        <DialogContent
          onClose={() => setPreviewPhotoUrl(null)}
          className="max-w-2xl p-4 bg-white"
        >
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Camera className="h-4 w-4 text-amber-600" />
              Foto de Evidência da Obra
            </DialogTitle>
          </DialogHeader>
          <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 bg-slate-950 flex items-center justify-center max-h-[70vh]">
            <img
              src={previewPhotoUrl || ""}
              alt="Foto de Evidência da Obra"
              className="max-h-[70vh] w-auto object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}

export default MeasurementDetailPage
