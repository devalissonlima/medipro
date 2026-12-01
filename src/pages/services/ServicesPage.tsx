import {
  Building2,
  DollarSign,
  Download,
  Layers,
  Plus,
  Sparkles,
  UserCheck,
} from "lucide-react"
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
    myServicesCount,
    companyServicesCount,
    importedCompanyItemIds,
    unimportedCompanyCount,
    hasCatalogTabs,
    activeCatalogTab,
    setActiveCatalogTab,
    formMode,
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
    canCreateNewItem,
    isFormOpen,
    editingService,
    pendingActionId,
    isImportingAll,
    setSearchTerm,
    setSelectedCategory,
    setSelectedItemType,
    setViewMode,
    openCreateModal,
    openEditModal,
    closeFormModal,
    toggleServiceStatus,
    deleteService,
    importCompanyItem,
    importAllCompanyItems,
    clearFilters,
  } = useServices()

  const pricedServices = allServices.filter((s) => s.basePrice !== null)
  const averagePrice =
    pricedServices.length > 0
      ? pricedServices.reduce((acc, s) => acc + (s.basePrice || 0), 0) /
        pricedServices.length
      : null

  const showImportAction =
    hasCatalogTabs && activeCatalogTab === "company"

  const body = (
    <div className="space-y-6">
      {!embedded && (
        <PageHeader
          title="Catálogo de Serviços"
          description={
            hasCatalogTabs
              ? "Gerencie seu catálogo pessoal de preços e serviços ou importe itens padrão do catálogo da empresa."
              : "Tabela unificada de serviços, materiais e terceiros para orçamentos, obras e medições."
          }
          actions={
            (canCreateNewItem || showImportAction) && (
              <div className="flex flex-wrap items-center gap-2">
                {showImportAction && unimportedCompanyCount > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isImportingAll}
                    onClick={importAllCompanyItems}
                    className="gap-2 border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 text-xs font-semibold h-10 px-4"
                  >
                    <Download className="h-4 w-4 text-amber-600" />
                    <span>
                      {isImportingAll
                        ? "Importando..."
                        : `Importar Catálogo da Empresa (${unimportedCompanyCount})`}
                    </span>
                  </Button>
                )}
                {canCreateNewItem && (
                  <Button
                    type="button"
                    onClick={openCreateModal}
                    className="gap-2 bg-slate-900 text-white hover:bg-slate-800 shadow-sm text-xs font-semibold h-10 px-4"
                  >
                    <Plus className="h-4 w-4 text-amber-400" />
                    Novo Item no Catálogo
                  </Button>
                )}
              </div>
            )
          }
        />
      )}

      {embedded && (canCreateNewItem || showImportAction) && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {showImportAction && unimportedCompanyCount > 0 && (
            <Button
              type="button"
              variant="outline"
              disabled={isImportingAll}
              onClick={importAllCompanyItems}
              className="gap-2 border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 text-xs font-semibold h-9 px-3.5"
            >
              <Download className="h-4 w-4 text-amber-600" />
              <span>
                {isImportingAll
                  ? "Importando..."
                  : `Importar Tudo (${unimportedCompanyCount})`}
              </span>
            </Button>
          )}
          {canCreateNewItem && (
            <Button
              type="button"
              onClick={openCreateModal}
              className="gap-2 bg-slate-900 text-white hover:bg-slate-800 shadow-sm text-xs font-semibold h-9 px-4"
            >
              <Plus className="h-4 w-4 text-amber-400" />
              Novo Item no Catálogo
            </Button>
          )}
        </div>
      )}

      {hasCatalogTabs && (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          <Button
            type="button"
            variant="unstyled"
            size="auto"
            onClick={() => setActiveCatalogTab("mine")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all border ${
              activeCatalogTab === "mine"
                ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <UserCheck className="h-4 w-4" />
            <span>Meu Catálogo</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                activeCatalogTab === "mine"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {myServicesCount}
            </span>
          </Button>

          <Button
            type="button"
            variant="unstyled"
            size="auto"
            onClick={() => setActiveCatalogTab("company")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all border ${
              activeCatalogTab === "company"
                ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>Catálogo da Empresa</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                activeCatalogTab === "company"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {companyServicesCount}
            </span>
            {unimportedCompanyCount > 0 && (
              <span className="rounded-full bg-sky-100 border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                +{unimportedCompanyCount}{" "}
                {unimportedCompanyCount === 1 ? "novo" : "novos"}
              </span>
            )}
          </Button>
        </div>
      )}

      {hasCatalogTabs &&
        activeCatalogTab === "mine" &&
        unimportedCompanyCount > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-xs text-sky-950">
            <div className="flex items-start sm:items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-sky-600 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <p className="font-bold">
                  Novos serviços disponíveis da empresa ({unimportedCompanyCount})
                </p>
                <p className="text-[11px] text-sky-800/90 mt-0.5">
                  Existem itens no catálogo da empresa ainda não importados para o seu
                  catálogo pessoal. Importe para definir seus valores padrão.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setActiveCatalogTab("company")}
                className="h-8 text-xs font-semibold border-sky-300 bg-white text-sky-900 hover:bg-sky-100"
              >
                Ver Catálogo da Empresa
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isImportingAll}
                onClick={importAllCompanyItems}
                className="h-8 text-xs font-semibold bg-sky-700 hover:bg-sky-800 text-white"
              >
                <Download className="h-3.5 w-3.5 mr-1.5" />
                {isImportingAll ? "Importando..." : "Importar Todos"}
              </Button>
            </div>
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
            canManage={canCreateNewItem}
            isPersonalTab={hasCatalogTabs && activeCatalogTab === "mine"}
            onViewCompanyCatalog={() => setActiveCatalogTab("company")}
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
                showImportAction={showImportAction}
                isImported={
                  showImportAction && importedCompanyItemIds.has(service.id)
                }
                onImport={importCompanyItem}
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
            showImportAction={showImportAction}
            importedIds={importedCompanyItemIds}
            onImport={importCompanyItem}
            onEdit={openEditModal}
            onToggleStatus={toggleServiceStatus}
            onDelete={deleteService}
          />
        )}
      </div>

      {canCreateNewItem && (
        <ServiceFormModal
          open={isFormOpen}
          editingService={editingService}
          mode={formMode}
          onSaved={
            hasCatalogTabs && !editingService
              ? () => setActiveCatalogTab("mine")
              : undefined
          }
          onClose={closeFormModal}
        />
      )}

      {!embedded && canCreateNewItem && (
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
