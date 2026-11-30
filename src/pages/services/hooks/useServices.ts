import { useMemo, useState } from "react"
import { useToast } from "@/components/ui/use-toast"
import {
  useCatalogItems,
  useDeleteCatalogItem,
  useMeasurementUnits,
  useUpdateCatalogItemStatus,
} from "@/hooks/api/useCatalog"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type { CatalogItemListItemResponse } from "@/types/api"
import type {
  CatalogItemType,
  ServiceItem,
  ServiceViewMode,
} from "@/types/service"

function mapApiCatalogItem(item: CatalogItemListItemResponse): ServiceItem {
  return {
    id: item.id,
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

export function useServices() {
  const { toast } = useToast()
  const user = useAuthStore((s) => s.user)

  const isMember = user?.role === "MEMBER"
  const canManageCatalog =
    user?.role === "MANAGER" ||
    user?.role === "MASTER" ||
    user?.role === "SOLO"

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
    isActive: isMember ? true : undefined,
  })
  const { data: units = [] } = useMeasurementUnits()

  const updateStatusMutation = useUpdateCatalogItemStatus()
  const deleteItemMutation = useDeleteCatalogItem()

  const services = useMemo<ServiceItem[]>(() => {
    return (catalogPage?.items ?? []).map(mapApiCatalogItem)
  }, [catalogPage?.items])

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

  const openCreateModal = () => {
    if (!canManageCatalog) return
    setEditingService(null)
    setIsFormOpen(true)
  }

  const openEditModal = (service: ServiceItem) => {
    if (!canManageCatalog) return
    setEditingService(service)
    setIsFormOpen(true)
  }

  const closeFormModal = () => {
    setIsFormOpen(false)
    setEditingService(null)
  }

  const toggleServiceStatus = async (service: ServiceItem) => {
    if (!canManageCatalog) return
    setPendingActionId(service.id)
    try {
      await updateStatusMutation.mutateAsync({
        id: service.id,
        data: { isActive: !service.isActive },
      })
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
    if (!canManageCatalog) return
    setPendingActionId(id)
    try {
      await deleteItemMutation.mutateAsync(id)
      toast({
        title: "Item removido do catálogo",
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

  const clearFilters = () => {
    setSearchTerm("")
    setSelectedCategory("Todas")
    setSelectedItemType("all")
  }

  return {
    services: filteredServices,
    allServices: services,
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
    isLoading: isLoadingCatalog && !catalogPage,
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
  }
}
