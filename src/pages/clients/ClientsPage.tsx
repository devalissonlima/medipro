import { Plus } from "lucide-react"
import { MobileFab } from "@/components/shared/MobileFab"
import { PageContainer } from "@/components/shared/PageContainer"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ClientCard } from "./components/ClientCard"
import { ClientFilters } from "./components/ClientFilters"
import { ClientFormModal } from "./components/ClientFormModal"
import { ClientHistoryDrawer } from "./components/ClientHistoryDrawer"
import { ClientMetrics } from "./components/ClientMetrics"
import { ClientsEmptyState } from "./components/ClientsEmptyState"
import { ClientTable } from "./components/ClientTable"
import { useClients } from "./hooks/useClients"

export function ClientsPage() {
  const {
    clients,
    allClients,
    metrics,
    searchQuery,
    setSearchQuery,
    typeFilter,
    setTypeFilter,
    statusFilter,
    setStatusFilter,
    typeCounts,
    viewMode,
    setViewMode,
    isLoading,
    canManageClients,
    isFormOpen,
    editingClient,
    historyClient,
    togglingStatusId,
    openCreateModal,
    openEditModal,
    openHistoryDrawer,
    closeModals,
    toggleClientStatus,
    handleCreateMeasurementForClient,
    clearFilters,
  } = useClients()

  return (
    <PageContainer className="space-y-6 pb-24">
      <PageHeader
        title="Meus Clientes"
        description="Centralize os contatos, endereços de obras e histórico consolidado de medições, orçamentos e projetos."
        actions={
          canManageClients ? (
            <Button
              type="button"
              onClick={openCreateModal}
              className="hidden md:inline-flex gap-2 text-xs h-10 px-4"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              <span>Novo Cliente</span>
            </Button>
          ) : undefined
        }
      />

      <ClientMetrics metrics={metrics} isLoading={isLoading} />

      <ClientFilters
        searchQuery={searchQuery}
        typeFilter={typeFilter}
        statusFilter={statusFilter}
        typeCounts={typeCounts}
        viewMode={viewMode}
        onSearchChange={setSearchQuery}
        onTypeChange={setTypeFilter}
        onStatusChange={setStatusFilter}
        onViewModeChange={setViewMode}
        onClearFilters={clearFilters}
      />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-60 w-full rounded-xl" />
          ))}
        </div>
      ) : clients.length === 0 ? (
        <ClientsEmptyState
          onClearFilters={clearFilters}
          onOpenCreate={openCreateModal}
          canManage={canManageClients}
          isFiltered={
            searchQuery !== "" ||
            typeFilter !== "all" ||
            statusFilter !== "all"
          }
        />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-muted-foreground tabular-nums">
              Clientes Listados ({clients.length})
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              Total na carteira: {allClients.length}
            </span>
          </div>

          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {clients.map((client) => (
                <ClientCard
                  key={client.id}
                  client={client}
                  canManage={canManageClients}
                  isTogglingStatus={togglingStatusId === client.id}
                  onEdit={openEditModal}
                  onOpenHistory={openHistoryDrawer}
                  onCreateMeasurement={handleCreateMeasurementForClient}
                  onToggleStatus={toggleClientStatus}
                />
              ))}
            </div>
          ) : (
            <ClientTable
              clients={clients}
              canManage={canManageClients}
              togglingStatusId={togglingStatusId}
              onEdit={openEditModal}
              onOpenHistory={openHistoryDrawer}
              onCreateMeasurement={handleCreateMeasurementForClient}
              onToggleStatus={toggleClientStatus}
            />
          )}
        </div>
      )}

      {canManageClients && (
        <ClientFormModal
          open={isFormOpen}
          editingClient={editingClient}
          onClose={closeModals}
        />
      )}

      <ClientHistoryDrawer
        client={historyClient}
        canManage={canManageClients}
        onClose={closeModals}
      />

      {canManageClients && (
        <MobileFab
          label="Novo Cliente"
          icon={Plus}
          onClick={openCreateModal}
        />
      )}
    </PageContainer>
  )
}
