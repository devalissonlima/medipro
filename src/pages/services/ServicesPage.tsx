import { DollarSign, Layers, Plus } from "lucide-react"
import { PageContainer } from "@/components/shared/PageContainer"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCurrency } from "@/utils/calculations"
import { ServiceCard } from "./components/ServiceCard"
import { ServiceFilters } from "./components/ServiceFilters"
import { ServiceFormModal } from "./components/ServiceFormModal"
import { ServicesEmptyState } from "./components/ServicesEmptyState"
import { ServiceTable } from "./components/ServiceTable"
import { useServices } from "./hooks/useServices"

interface ServicesPageProps {
  embedded?: boolean
}

export function ServicesPage({ embedded = false }: ServicesPageProps) {
  const {
    services,
    allServices,
    totalCount,
    filteredCount,
    categoryCounts,
    availableCategories,
    itemTypeCounts,
    searchTerm,
    selectedCategory,
    selectedItemType,
    viewMode,
    isLoading,
    canManageCatalog,
    isFormOpen,
    editingService,
    pendingActionId,
    setSearchTerm,
    setSelectedCategory,
    setSelectedItemType,
    setViewMode,
    openCreateModal,
    openEditModal,
    closeFormModal,
    toggleServiceStatus,
    deleteService,
    clearFilters,
  } = useServices()

  const pricedServices = allServices.filter((s) => s.basePrice !== null)
  const averagePrice =
    pricedServices.length > 0
      ? pricedServices.reduce((acc, s) => acc + (s.basePrice || 0), 0) /
        pricedServices.length
      : null

  const body = (
    <div className="space-y-6">
      {!embedded && (
        <PageHeader
          title="Catálogo de Serviços"
          description="Tabela unificada de serviços, materiais e terceiros para orçamentos, obras e medições."
          actions={
            canManageCatalog ? (
              <Button
                type="button"
                onClick={openCreateModal}
                className="gap-2 bg-slate-900 text-white hover:bg-slate-800 shadow-sm text-xs font-semibold h-10 px-4"
              >
                <Plus className="h-4 w-4 text-amber-400" />
                Novo Item no Catálogo
              </Button>
            ) : undefined
          }
        />
      )}

      {embedded && canManageCatalog && (
        <div className="flex justify-end">
          <Button
            type="button"
            onClick={openCreateModal}
            className="gap-2 bg-slate-900 text-white hover:bg-slate-800 shadow-sm text-xs font-semibold h-9 px-4"
          >
            <Plus className="h-4 w-4 text-amber-400" />
            Novo Item no Catálogo
          </Button>
        </div>
      )}

      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="border-slate-200/80 shadow-2xs bg-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-medium">
                  Itens no Catálogo
                </p>
                <h3 className="text-2xl font-bold text-slate-900 mt-0.5">
                  {isLoading ? "—" : totalCount}
                </h3>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
                <Layers className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200/80 shadow-2xs bg-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-medium">
                  Preço Médio Unitário
                </p>
                <h3 className="text-2xl font-bold text-slate-900 mt-0.5 font-mono">
                  {isLoading ? "—" : formatCurrency(averagePrice ?? 0)}
                </h3>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                <DollarSign className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        <ServiceFilters
          searchTerm={searchTerm}
          selectedCategory={selectedCategory}
          selectedItemType={selectedItemType}
          viewMode={viewMode}
          categoriesList={availableCategories}
          categoryCounts={categoryCounts}
          itemTypeCounts={itemTypeCounts}
          totalCount={totalCount}
          filteredCount={filteredCount}
          onSearchChange={setSearchTerm}
          onCategoryChange={setSelectedCategory}
          onItemTypeChange={setSelectedItemType}
          onViewModeChange={setViewMode}
          onClearFilters={clearFilters}
        />

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-56 w-full rounded-xl" />
            ))}
          </div>
        ) : services.length === 0 ? (
          <ServicesEmptyState
            isFiltered={
              searchTerm !== "" ||
              selectedCategory !== "Todas" ||
              selectedItemType !== "all"
            }
            canManage={canManageCatalog}
            onResetFilters={clearFilters}
            onOpenCreate={openCreateModal}
          />
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                canManage={canManageCatalog}
                isPendingAction={pendingActionId === service.id}
                onEdit={openEditModal}
                onToggleStatus={toggleServiceStatus}
                onDelete={deleteService}
              />
            ))}
          </div>
        ) : (
          <ServiceTable
            services={services}
            canManage={canManageCatalog}
            pendingActionId={pendingActionId}
            onEdit={openEditModal}
            onToggleStatus={toggleServiceStatus}
            onDelete={deleteService}
          />
        )}
      </div>

      {canManageCatalog && (
        <ServiceFormModal
          open={isFormOpen}
          editingService={editingService}
          onClose={closeFormModal}
        />
      )}

      {!embedded && canManageCatalog && (
        <div className="fixed bottom-6 right-6 sm:hidden z-30">
          <Button
            type="button"
            onClick={openCreateModal}
            size="icon"
            className="h-14 w-14 rounded-full bg-slate-900 text-white shadow-xl hover:bg-slate-800"
            aria-label="Adicionar novo item ao catálogo"
          >
            <Plus className="h-6 w-6" />
          </Button>
        </div>
      )}
    </div>
  )

  if (embedded) return body

  return <PageContainer className="pb-20">{body}</PageContainer>
}
