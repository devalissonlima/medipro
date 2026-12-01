import { useMemo, useState } from "react"
import { useToast } from "@/components/ui/use-toast"
import {
  useCatalogItems,
  useDeleteCatalogItem,
  useDeleteMyCatalogItem,
  useImportCompanyCatalogItems,
  useMeasurementUnits,
  useMyCatalogItems,
  useUpdateCatalogItemStatus,
  useUpdateMyCatalogItemStatus,
} from "@/hooks/api/useCatalog"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type {
  CatalogItemListItemResponse,
  MemberCatalogItemResponse,
} from "@/types/api"
import type {
  CatalogItemType,
  ServiceItem,
  ServiceViewMode,
} from "@/types/service"

export type CatalogTab = "mine" | "company"

function mapApiCatalogItem(item: CatalogItemListItemResponse): ServiceItem {
  return {
    id: item.id,
    catalogItemId: item.id,
    source: "company",
    itemType: item.itemType,
    name: item.name,
    category: item.category || "Outros",
    unitId: item.unit.id,
    unitCode: item.unit.code,
    unitSymbol: item.unit.symbol,
    unit: item.unit.symbol || item.unit.code,
    basePrice: item.defaultUnitPrice,
    complexityTags: item.complexityTags ?? [],
    description: item.description ?? undefined,
    isActive: item.isActive,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  }
}

function mapApiMemberCatalogItem(item: MemberCatalogItemResponse): ServiceItem {
  return {
    id: item.id,
    catalogItemId: item.catalogItemId,
    source: "personal",
    itemType: item.itemType,
    name: item.effectiveName,
    category: item.category || "Outros",
    unitId: item.unit.id,
    unitCode: item.unit.code,
    unitSymbol: item.unit.symbol,
    unit: item.unit.symbol || item.unit.code,
    basePrice: item.unitPrice,
    complexityTags: item.complexityTags ?? [],
    description: item.description ?? undefined,
    isActive: item.isActive,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  }
}

export function useServices() {
  const { toast } = useToast()
  const user = useAuthStore((s) => s.user)

  const isSolo = user?.role === "SOLO"
  const isMember = user?.role === "MEMBER"
  const hasCatalogTabs =
    user?.role === "MEMBER" || user?.role === "PROJECT_SUPERVISOR"
  const canManageCompanyCatalog =
    user?.role === "MANAGER" || user?.role === "MASTER" || isSolo

  const [activeCatalogTab, setActiveCatalogTab] = useState<CatalogTab>(
    hasCatalogTabs ? "mine" : "company"
  )
  const effectiveTab: CatalogTab = hasCatalogTabs ? activeCatalogTab : "company"
  const formMode: "company" | "personal" = hasCatalogTabs ? "personal" : "company"
  const canManageCurrentTab =
    effectiveTab === "mine" ? hasCatalogTabs : canManageCompanyCatalog
  const canCreateNewItem = canManageCompanyCatalog || hasCatalogTabs

  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("Todas")
  const [selectedItemType, setSelectedItemType] = useState<
    CatalogItemType | "all"
  >("all")
  const [viewMode, setViewMode] = useState<ServiceViewMode>("grid")

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingService, setEditingService] = useState<ServiceItem | null>(null)
  const [pendingActionId, setPendingActionId] = useState<string | null>(null)

  const { data: catalogPage, isLoading: isLoadingCatalog } = useCatalogItems({
    page: 1,
    pageSize: 100,
    isActive: hasCatalogTabs ? true : undefined,
  })
  const { data: myItemsData = [], isLoading: isLoadingMyItems } =
    useMyCatalogItems(hasCatalogTabs)
  const { data: units = [] } = useMeasurementUnits()

  const updateCompanyStatusMutation = useUpdateCatalogItemStatus()
  const deleteCompanyItemMutation = useDeleteCatalogItem()
  const updateMyStatusMutation = useUpdateMyCatalogItemStatus()
  const deleteMyItemMutation = useDeleteMyCatalogItem()
  const importCompanyMutation = useImportCompanyCatalogItems()

  const companyServices = useMemo<ServiceItem[]>(() => {
    return (catalogPage?.items ?? []).map(mapApiCatalogItem)
  }, [catalogPage?.items])

  const myServices = useMemo<ServiceItem[]>(() => {
    return myItemsData.map(mapApiMemberCatalogItem)
  }, [myItemsData])

  const importedCompanyItemIds = useMemo(() => {
    const ids = new Set<string>()
    for (const item of myItemsData) {
      if (item.catalogItemId) {
        ids.add(item.catalogItemId)
      }
    }
    return ids
  }, [myItemsData])

  const unimportedCompanyCount = useMemo(() => {
    return companyServices.filter((s) => !importedCompanyItemIds.has(s.id)).length
  }, [companyServices, importedCompanyItemIds])

  const services = effectiveTab === "mine" ? myServices : companyServices

  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesType =
        selectedItemType === "all" || service.itemType === selectedItemType

      const q = searchTerm.trim().toLowerCase()
      const matchesSearch =
        q === "" ||
        service.name.toLowerCase().includes(q) ||
        service.category.toLowerCase().includes(q) ||
        (service.description?.toLowerCase().includes(q) ?? false) ||
        service.complexityTags.some((tag) => tag.toLowerCase().includes(q))

      const matchesCategory =
        selectedCategory === "Todas" || service.category === selectedCategory

      return matchesType && matchesSearch && matchesCategory
    })
  }, [services, searchTerm, selectedCategory, selectedItemType])

  const itemTypeCounts = useMemo(() => {
    const counts: Record<CatalogItemType | "all", number> = {
      all: services.length,
      labor: 0,
      material: 0,
      subcontract: 0,
    }
    services.forEach((s) => {
      counts[s.itemType] = (counts[s.itemType] || 0) + 1
    })
    return counts
  }, [services])

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { Todas: services.length }
    services.forEach((s) => {
      counts[s.category] = (counts[s.category] || 0) + 1
    })
    return counts
  }, [services])

  const availableCategories = useMemo(() => {
    const set = new Set<string>(services.map((s) => s.category))
    return ["Todas", ...Array.from(set).sort((a, b) => a.localeCompare(b))]
  }, [services])

  const handleTabChange = (nextTab: CatalogTab) => {
    setActiveCatalogTab(nextTab)
    setSelectedCategory("Todas")
  }

  const openCreateModal = () => {
    if (!canCreateNewItem) return
    setEditingService(null)
    setIsFormOpen(true)
  }

  const openEditModal = (service: ServiceItem) => {
    if (!canManageCurrentTab) return
    setEditingService(service)
    setIsFormOpen(true)
  }

  const closeFormModal = () => {
    setIsFormOpen(false)
    setEditingService(null)
  }

  const toggleServiceStatus = async (service: ServiceItem) => {
    if (!canManageCurrentTab) return
    setPendingActionId(service.id)
    try {
      if (effectiveTab === "mine") {
        await updateMyStatusMutation.mutateAsync({
          id: service.id,
          data: { isActive: !service.isActive },
        })
      } else {
        await updateCompanyStatusMutation.mutateAsync({
          id: service.id,
          data: { isActive: !service.isActive },
        })
      }
      toast({
        title: service.isActive ? "Item desativado" : "Item ativado",
        description: `${service.name} foi atualizado com sucesso.`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao alterar status",
        description: getApiErrorMessage(error),
      })
    } finally {
      setPendingActionId(null)
    }
  }

  const deleteService = async (id: string) => {
    if (!canManageCurrentTab) return
    setPendingActionId(id)
    try {
      if (effectiveTab === "mine") {
        await deleteMyItemMutation.mutateAsync(id)
      } else {
        await deleteCompanyItemMutation.mutateAsync(id)
      }
      toast({
        title:
          effectiveTab === "mine"
            ? "Item removido do seu catálogo"
            : "Item removido do catálogo",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Não foi possível excluir o item",
        description: getApiErrorMessage(error),
      })
    } finally {
      setPendingActionId(null)
    }
  }

  const importCompanyItem = async (service: ServiceItem) => {
    if (!hasCatalogTabs) return
    setPendingActionId(service.id)
    try {
      await importCompanyMutation.mutateAsync({
        catalogItemIds: [service.id],
      })
      toast({
        title: "Item importado para Meu Catálogo",
        description: `"${service.name}" agora está disponível no seu catálogo e pode ser precificado livremente.`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao importar item",
        description: getApiErrorMessage(error),
      })
    } finally {
      setPendingActionId(null)
    }
  }

  const importAllCompanyItems = async () => {
    if (!hasCatalogTabs) return
    setPendingActionId("import-all")
    try {
      await importCompanyMutation.mutateAsync({})
      toast({
        title: "Catálogo da empresa importado",
        description:
          "Todos os itens ativos da empresa foram adicionados ao seu catálogo pessoal.",
      })
      setActiveCatalogTab("mine")
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao importar catálogo",
        description: getApiErrorMessage(error),
      })
    } finally {
      setPendingActionId(null)
    }
  }

  const clearFilters = () => {
    setSearchTerm("")
    setSelectedCategory("Todas")
    setSelectedItemType("all")
  }

  const isLoading =
    effectiveTab === "mine"
      ? isLoadingMyItems && myItemsData.length === 0
      : isLoadingCatalog && !catalogPage

  return {
    services: filteredServices,
    allServices: services,
    myServicesCount: myServices.length,
    companyServicesCount: companyServices.length,
    importedCompanyItemIds,
    unimportedCompanyCount,
    hasCatalogTabs,
    isMember,
    activeCatalogTab: effectiveTab,
    setActiveCatalogTab: handleTabChange,
    formMode,
    units,
    totalCount: services.length,
    filteredCount: filteredServices.length,
    categoryCounts,
    availableCategories,
    itemTypeCounts,
    searchTerm,
    selectedCategory,
    selectedItemType,
    viewMode,
    isLoading,
    canManageCatalog: canManageCurrentTab,
    canCreateNewItem,
    isFormOpen,
    editingService,
    pendingActionId,
    isImportingAll: pendingActionId === "import-all" || importCompanyMutation.isPending,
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
  }
}
