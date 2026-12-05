import { useNavigate } from "react-router-dom"
import {
  CheckCircle2,
  Clock,
  DollarSign,
  File,
  FileEdit,
  Plus,
} from "lucide-react"
import { EmptyState } from "@/components/shared/EmptyState"
import {
  FilterToolbar,
  type FilterStatusOption,
} from "@/components/shared/FilterToolbar"
import { KpiCard } from "@/components/shared/KpiCard"
import { MobileFab } from "@/components/shared/MobileFab"
import { PageContainer } from "@/components/shared/PageContainer"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { MeasurementStatus } from "@/types/measurement"
import { formatCurrency } from "@/utils/calculations"
import { MeasurementDetailModal } from "./components/MeasurementDetailModal"
import { MeasurementTable } from "./components/MeasurementTable"
import { useMeasurements } from "./hooks/useMeasurements"

export function MeasurementsPage() {
  const navigate = useNavigate()

  const {
    measurements,
    metrics,
    isLoading,
    pendingActionId,
    searchTerm,
    statusFilter,
    selectedMeasurementId,
    setSearchTerm,
    setStatusFilter,
    deleteMeasurement,
    finalizeMeasurement,
    openDetailModal,
    closeDetailModal,
    copyInternalLink,
    printMeasurementPdf,
  } = useMeasurements()

  const statusOptions: FilterStatusOption<MeasurementStatus | "all">[] = [
    { label: "Todas", value: "all", count: metrics.totalCount },
    { label: "Rascunhos", value: "draft", count: metrics.draftCount },
    { label: "Enviadas", value: "submitted", count: metrics.pendingCount },
    { label: "Aprovadas", value: "approved", count: metrics.approvedCount },
    {
      label: "Para Ajustar",
      value: "revision_requested",
      count: metrics.reworkCount,
    },
  ]

  const handleEditMeasurement = (id: string) => {
    navigate(`/medicoes/editar/${id}`)
  }

  const hasActiveFilters = searchTerm !== "" || statusFilter !== "all"

  return (
    <PageContainer className="space-y-6 pb-20">
      <PageHeader
        title="Medições & Apontamentos"
        description="Gestão de medições de campo, rascunhos em elaboração e envio ágil para conferência e liquidação."
        actions={
          <Button
            type="button"
            onClick={() => navigate("/medicoes/nova")}
            className="hidden md:inline-flex gap-2 text-xs h-10 px-4"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            <span>Nova Medição</span>
          </Button>
        }
      />

      {/* Métricas Rápidas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-4">
        <KpiCard
          loading={isLoading}
          label="Rascunhos (Salvos)"
          value={metrics.draftCount}
          subtitle="Em elaboração"
          icon={FileEdit}
          tone="default"
        />

        <KpiCard
          loading={isLoading}
          label="Aguardando Aprovação"
          value={
            <span className="text-amber-700 dark:text-amber-300">
              {metrics.pendingCount}
            </span>
          }
          subtitle="Enviadas para conferência"
          icon={Clock}
          tone="warning"
        />

        <KpiCard
          loading={isLoading}
          label="Valor Aprovado"
          value={
            <span className="font-mono text-emerald-700 dark:text-emerald-300">
              {formatCurrency(metrics.approvedValue)}
            </span>
          }
          subtitle="Liberado para faturamento"
          icon={CheckCircle2}
          tone="success"
        />

        <KpiCard
          loading={isLoading}
          label="Volume Total"
          value={
            <span className="font-mono">{formatCurrency(metrics.totalValue)}</span>
          }
          subtitle={`Total de ${metrics.totalCount} medições`}
          icon={DollarSign}
          tone="info"
        />
      </div>

      <FilterToolbar
        searchQuery={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Buscar por título, obra ou cliente..."
        statusOptions={statusOptions}
        statusValue={statusFilter}
        onStatusChange={setStatusFilter}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={() => {
          setSearchTerm("")
          setStatusFilter("all")
        }}
      />

      {/* Conteúdo Principal / Tabela */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
        </div>
      ) : measurements.length === 0 ? (
        <EmptyState
          icon={File}
          title="Nenhuma medição encontrada"
          description={
            hasActiveFilters
              ? "Tente alterar os filtros de busca ou status para visualizar as medições."
              : "Lance uma medição ou salve um rascunho para continuar editando e enviar mais tarde."
          }
          actionLabel="Nova Medição"
          actionIcon={Plus}
          onAction={() => navigate("/medicoes/nova")}
        />
      ) : (
        <MeasurementTable
          measurements={measurements}
          pendingActionId={pendingActionId}
          onOpenDetail={openDetailModal}
          onEdit={handleEditMeasurement}
          onCopyLink={copyInternalLink}
          onPrintPdf={printMeasurementPdf}
          onDelete={deleteMeasurement}
          onFinalize={finalizeMeasurement}
        />
      )}

      <MeasurementDetailModal
        measurementId={selectedMeasurementId}
        onClose={closeDetailModal}
        onEdit={(m) => {
          closeDetailModal()
          handleEditMeasurement(m.id)
        }}
        onDelete={async (id) => {
          const ok = await deleteMeasurement(id)
          if (ok) closeDetailModal()
        }}
      />

      <MobileFab
        label="Nova Medição"
        icon={Plus}
        onClick={() => navigate("/medicoes/nova")}
      />
    </PageContainer>
  )
}

export default MeasurementsPage
