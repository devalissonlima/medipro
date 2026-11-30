import React, { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Check,
  ChevronDown,
  ChevronUp,
  File,
  Lock,
  Pencil,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react"
import { GroupedMeasurementsList } from "@/components/shared/GroupedMeasurementsList"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useMeasurementDetail } from "@/hooks/api/useMeasurements"
import { MeasurementDetailView } from "@/pages/dashboard/components/MeasurementDetailView"
import { MeasurementStatusBadge } from "@/pages/measurements/components/MeasurementStatusBadge"
import type { Measurement } from "@/types/measurement"
import { formatCurrency } from "@/utils/calculations"
import { exportMeasurementToPDF } from "@/utils/exportUtils"
import {
  isMeasurementPendingStatus,
  isMeasurementRevisionStatus,
  mapMeasurementDetailToView,
} from "@/utils/measurementMappers"
import {
  ManageMeasurementModal,
  type ManageMeasurementAction,
} from "./ManageMeasurementModal"

interface ProjectMeasurementsTabProps {
  projectId: string
  measurements: Measurement[]
  canApprove: boolean
  canCreateMeasurement: boolean
  isMember: boolean
  isReviewing?: boolean
  onFinalize: (measurementId: string) => Promise<boolean>
  onDelete: (measurementId: string) => Promise<boolean>
  onReviewMeasurement: (
    measurementId: string,
    action: ManageMeasurementAction,
    note?: string
  ) => Promise<{ success: boolean; error?: string }>
  onFetchForPdf: (measurementId: string) => Promise<Measurement | null>
}

interface ExpandedMeasurementDetailProps {
  measurementId: string
  fallback: Measurement
  canApprove: boolean
  headerActions: React.ReactNode
  onApprove: (id: string) => void
  onRequestRework: (id: string) => void
  onManage?: () => void
}

function ExpandedMeasurementDetail({
  measurementId,
  fallback,
  canApprove,
  headerActions,
  onApprove,
  onRequestRework,
  onManage,
}: ExpandedMeasurementDetailProps) {
  const { data: detail, isLoading } = useMeasurementDetail(measurementId)

  if (isLoading) {
    return (
      <div className="p-4 border-t border-slate-100 space-y-3 bg-slate-50/40">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    )
  }

  const hydrated = detail ? mapMeasurementDetailToView(detail) : fallback

  return (
    <div className="border-t border-slate-100 bg-slate-50/40 p-4 sm:p-5">
      <MeasurementDetailView
        measurement={hydrated}
        onApprove={onApprove}
        onRequestRework={onRequestRework}
        onManage={onManage}
        readOnly={!canApprove}
        headerActions={headerActions}
      />
    </div>
  )
}

export const ProjectMeasurementsTab: React.FC<ProjectMeasurementsTabProps> = ({
  projectId,
  measurements,
  canApprove,
  canCreateMeasurement,
  isMember,
  onFinalize,
  onDelete,
  onReviewMeasurement,
  onFetchForPdf,
}) => {
  const navigate = useNavigate()

  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [managingMeasurement, setManagingMeasurement] =
    useState<Measurement | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [printingId, setPrintingId] = useState<string | null>(null)

  const statusCounts = useMemo(() => {
    let pending = 0
    let approved = 0
    let rework = 0
    let draft = 0

    for (const m of measurements) {
      if (isMeasurementPendingStatus(m.status)) pending += 1
      else if (m.status === "approved") approved += 1
      else if (isMeasurementRevisionStatus(m.status)) rework += 1
      else if (m.status === "draft") draft += 1
    }

    return {
      all: measurements.length,
      pending,
      approved,
      rework,
      draft,
    }
  }, [measurements])

  const filteredMeasurements = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return measurements.filter((m) => {
      if (statusFilter === "pending" && !isMeasurementPendingStatus(m.status)) {
        return false
      }
      if (statusFilter === "approved" && m.status !== "approved") {
        return false
      }
      if (statusFilter === "rework" && !isMeasurementRevisionStatus(m.status)) {
        return false
      }
      if (statusFilter === "draft" && m.status !== "draft") {
        return false
      }

      if (q) {
        const matchTitle = m.title.toLowerCase().includes(q)
        const matchCode = (m.code || "").toLowerCase().includes(q)
        const matchCollab = (m.collaboratorName || "").toLowerCase().includes(q)
        if (!matchTitle && !matchCode && !matchCollab) return false
      }
      return true
    })
  }, [measurements, statusFilter, searchQuery])

  const handlePrintPdf = async (measurement: Measurement) => {
    setPrintingId(measurement.id)
    const full = await onFetchForPdf(measurement.id)
    setPrintingId(null)
    if (full) {
      exportMeasurementToPDF(full)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingId) return
    const ok = await onDelete(deletingId)
    if (ok) {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Cabeçalho de Controles e Filtros */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {isMember ? "Minhas Medições na Obra" : "Medições da Obra"}
            </h3>
            <p className="text-xs text-slate-500">
              Acompanhe lançamentos de campo, aprove etapas executadas e exporte
              relatórios técnicos.
            </p>
          </div>

          {canCreateMeasurement && (
            <Button
              type="button"
              size="sm"
              onClick={() => navigate(`/medicoes/nova?projectId=${projectId}`)}
              className="h-8 gap-1.5 bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5 text-amber-400" />
              <span>Nova Medição</span>
            </Button>
          )}
        </div>

        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { value: "all", label: "Todas", count: statusCounts.all },
              {
                value: "pending",
                label: "Em Conferência",
                count: statusCounts.pending,
              },
              {
                value: "approved",
                label: "Aprovadas",
                count: statusCounts.approved,
              },
              {
                value: "rework",
                label: "Para Ajustar",
                count: statusCounts.rework,
              },
              {
                value: "draft",
                label: "Rascunhos",
                count: statusCounts.draft,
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
                  className={`shrink-0 px-3 py-1 rounded-lg font-semibold text-xs transition-colors flex items-center gap-1.5 ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-[10px] font-bold">({tab.count})</span>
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
              className="pl-8 text-xs h-8 bg-slate-50/50"
            />
          </div>
        </div>
      </div>

      {/* Lista de Medições */}
      {filteredMeasurements.length === 0 ? (
        <Card className="border-dashed border-slate-300 bg-slate-50/60">
          <CardContent className="py-12 text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-200/70 text-slate-500">
              <File className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {measurements.length === 0
                ? isMember
                  ? "Você ainda não enviou medições para esta obra"
                  : "Nenhuma medição enviada para esta obra ainda"
                : "Nenhuma medição encontrada com os filtros selecionados"}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {measurements.length === 0
                ? isMember
                  ? "Clique no botão 'Nova Medição' para lançar seus serviços executados."
                  : "Assim que os instaladores ou o encarregado enviarem medições vinculadas a este projeto, elas aparecerão aqui para conferência."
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
                className="text-xs mt-2"
              >
                Limpar Filtros
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <GroupedMeasurementsList
          measurements={filteredMeasurements}
          renderItem={(measurement) => {
            const isExpanded = expandedId === measurement.id
            const initials = (
              measurement.collaboratorName ||
              measurement.clientName ||
              "MP"
            )
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()
            const itemsCount = measurement.itemsCount ?? measurement.items.length
            const canEditOrDelete =
              measurement.status !== "approved" && !measurement.isLockedInPayout

            const rowActions = (
              <TooltipProvider delayDuration={150}>
                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                  {measurement.status === "draft" && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          size="icon"
                          onClick={() => onFinalize(measurement.id)}
                          className="h-8 w-8 bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                          aria-label="Finalizar e enviar medição"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <span>Finalizar e Enviar Medição</span>
                      </TooltipContent>
                    </Tooltip>
                  )}

                  {canApprove && measurement.status !== "approved" && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          size="icon"
                          onClick={() => setManagingMeasurement(measurement)}
                          className="h-8 w-8 bg-slate-900 hover:bg-slate-800 text-white shadow-2xs"
                          aria-label="Gerenciar aprovação da medição"
                        >
                          <ShieldCheck className="h-4 w-4 text-amber-400" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <span>Gerenciar Medição</span>
                      </TooltipContent>
                    </Tooltip>
                  )}

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        disabled={printingId === measurement.id}
                        onClick={() => handlePrintPdf(measurement)}
                        className="h-8 w-8 text-slate-700 hover:text-slate-900 border-slate-300 bg-white"
                        aria-label="Imprimir ou salvar PDF da medição"
                      >
                        <Printer className="h-3.5 w-3.5 text-blue-600" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <span>Imprimir / PDF</span>
                    </TooltipContent>
                  </Tooltip>

                  {canEditOrDelete && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() =>
                            navigate(`/medicoes/editar/${measurement.id}`)
                          }
                          className="h-8 w-8 text-slate-700 hover:text-slate-900 border-slate-300 bg-white"
                          aria-label="Editar medição"
                        >
                          <Pencil className="h-3.5 w-3.5 text-amber-600" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <span>Editar Medição</span>
                      </TooltipContent>
                    </Tooltip>
                  )}

                  {canEditOrDelete && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setDeletingId(measurement.id)}
                          className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border-slate-300 bg-white"
                          aria-label="Excluir medição"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <span>Excluir Medição</span>
                      </TooltipContent>
                    </Tooltip>
                  )}
                </div>
              </TooltipProvider>
            )

            return (
              <Card
                key={measurement.id}
                className="border-slate-200/90 bg-white shadow-2xs overflow-hidden"
              >
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-amber-400">
                      {initials}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {measurement.code && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {measurement.code}
                          </span>
                        )}
                        <Button
                          type="button"
                          variant="unstyled"
                          size="auto"
                          onClick={() => navigate(`/medicoes/${measurement.id}`)}
                          className="text-sm font-bold text-slate-900 hover:text-amber-700 text-left truncate"
                        >
                          {measurement.title}
                        </Button>
                        <MeasurementStatusBadge status={measurement.status} />
                        {measurement.isLockedInPayout && (
                          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            <Lock className="h-3 w-3" />
                            Quitada
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {measurement.collaboratorName || "Profissional"} •{" "}
                        {measurement.date} • {itemsCount}{" "}
                        {itemsCount === 1 ? "item" : "itens"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                        Valor Total
                      </span>
                      <span className="text-sm font-black font-mono text-slate-900">
                        {formatCurrency(measurement.grandTotal)}
                      </span>
                    </div>

                    {rowActions}

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : measurement.id)
                      }
                      className="h-8 w-8 text-slate-500"
                      aria-label={
                        isExpanded ? "Recolher detalhes" : "Expandir detalhes"
                      }
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <ExpandedMeasurementDetail
                    measurementId={measurement.id}
                    fallback={measurement}
                    canApprove={canApprove}
                    headerActions={rowActions}
                    onApprove={(mid) => {
                      void onReviewMeasurement(mid, "approve")
                    }}
                    onRequestRework={() => setManagingMeasurement(measurement)}
                    onManage={
                      canApprove
                        ? () => setManagingMeasurement(measurement)
                        : undefined
                    }
                  />
                )}
              </Card>
            )
          }}
        />
      )}

      <ManageMeasurementModal
        isOpen={Boolean(managingMeasurement)}
        measurement={managingMeasurement}
        onClose={() => setManagingMeasurement(null)}
        onConfirmAction={onReviewMeasurement}
      />

      <Dialog
        open={Boolean(deletingId)}
        onOpenChange={(open) => !open && setDeletingId(null)}
      >
        <DialogContent
          onClose={() => setDeletingId(null)}
          className="max-w-md bg-white"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-rose-700">
              Excluir Medição
            </DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir esta medição? Essa ação não pode ser
              desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingId(null)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              className="text-xs"
            >
              Confirmar Exclusão
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
