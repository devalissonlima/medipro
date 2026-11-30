import { CheckSquare, ShieldCheck, Square } from "lucide-react"
import { GroupedMeasurementsList } from "@/components/shared/GroupedMeasurementsList"
import { PageContainer } from "@/components/shared/PageContainer"
import { PageHeader } from "@/components/shared/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  isMeasurementPendingStatus,
  isMeasurementRevisionStatus,
} from "@/utils/measurementMappers"
import { BulkApprovalBar } from "./components/BulkApprovalBar"
import { DashboardEmptyState } from "./components/DashboardEmptyState"
import { DashboardFilters } from "./components/DashboardFilters"
import { DashboardMetrics } from "./components/DashboardMetrics"
import { MeasurementReviewRow } from "./components/MeasurementReviewRow"
import { RequestReworkModal } from "./components/RequestReworkModal"
import { useDashboardFilters } from "./hooks/useDashboardFilters"
import { useDashboardMetrics } from "./hooks/useDashboardMetrics"

export function DashboardPage() {
  const {
    period,
    setPeriod,
    projectId,
    setProjectId,
    projects,
    members,
    memberId,
    setMemberId,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    filteredMeasurements,
    allMeasurements,
    selectedIds,
    pendingFilteredIds,
    bulkSelectedTotal,
    reworkMeasurementId,
    isLoading,
    isBulkApproving,
    reviewingId,
    isReviewing,
    toggleSelect,
    selectAllPending,
    clearSelection,
    executeBulkApproval,
    approveSingle,
    openReworkModal,
    closeReworkModal,
    confirmRework,
    clearFilters,
  } = useDashboardFilters()

  const metrics = useDashboardMetrics(filteredMeasurements)

  const statusCounts = {
    all: allMeasurements.length,
    pending: allMeasurements.filter((m) =>
      isMeasurementPendingStatus(m.status)
    ).length,
    approved: allMeasurements.filter((m) => m.status === "approved").length,
    rework: allMeasurements.filter((m) =>
      isMeasurementRevisionStatus(m.status)
    ).length,
  }

  const isAllPendingSelected =
    pendingFilteredIds.length > 0 &&
    selectedIds.length === pendingFilteredIds.length

  return (
    <PageContainer className="pb-28 space-y-6">
      <PageHeader
        title="Dashboard do Gestor"
        description="Auditoria de medições, conferência de metragens e liquidação financeira de serviços enviados pelas equipes de campo."
        badge={
          <Badge className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 gap-1 text-[10px]">
            <ShieldCheck className="h-3 w-3" />
            Central de Comando
          </Badge>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <DashboardMetrics metrics={metrics} />
      )}

      <DashboardFilters
        period={period}
        projectId={projectId}
        projects={projects}
        members={members}
        memberId={memberId}
        searchQuery={searchQuery}
        statusFilter={statusFilter}
        statusCounts={statusCounts}
        onPeriodChange={setPeriod}
        onProjectChange={setProjectId}
        onMemberChange={setMemberId}
        onSearchChange={setSearchQuery}
        onStatusChange={setStatusFilter}
        onClearFilters={clearFilters}
      />

      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            {pendingFilteredIds.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={selectAllPending}
                className="text-xs text-slate-600 hover:text-slate-900 h-8 px-2 gap-1.5"
              >
                {isAllPendingSelected ? (
                  <CheckSquare className="h-4 w-4 text-amber-600" />
                ) : (
                  <Square className="h-4 w-4 text-slate-400" />
                )}
                <span>
                  {isAllPendingSelected
                    ? "Desmarcar Pendentes"
                    : `Selecionar Pendentes (${pendingFilteredIds.length})`}
                </span>
              </Button>
            )}
          </div>

          <span className="text-xs text-slate-400 font-medium">
            Exibindo {filteredMeasurements.length} de {allMeasurements.length}{" "}
            medições
          </span>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        ) : filteredMeasurements.length === 0 ? (
          <DashboardEmptyState onClearFilters={clearFilters} />
        ) : (
          <GroupedMeasurementsList
            measurements={filteredMeasurements}
            renderItem={(measurement) => (
              <MeasurementReviewRow
                measurement={measurement}
                isSelected={selectedIds.includes(measurement.id)}
                isReviewing={reviewingId === measurement.id || isBulkApproving}
                onToggleSelect={toggleSelect}
                onApprove={approveSingle}
                onRequestRework={openReworkModal}
              />
            )}
          />
        )}
      </div>

      <BulkApprovalBar
        selectedCount={selectedIds.length}
        totalAmount={bulkSelectedTotal}
        isSubmitting={isBulkApproving}
        onClearSelection={clearSelection}
        onBulkApprove={executeBulkApproval}
      />

      <RequestReworkModal
        isOpen={Boolean(reworkMeasurementId)}
        isSubmitting={isReviewing}
        onClose={closeReworkModal}
        onConfirm={confirmRework}
      />
    </PageContainer>
  )
}
