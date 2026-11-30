import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useToast } from "@/components/ui/use-toast"
import { useClientsList, useUpdateClientStatus } from "@/hooks/api/useClients"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type { ClientListItemResponse } from "@/types/api"
import type { Client, ClientStatus, ClientType } from "@/types/client"

function mapApiClientToView(item: ClientListItemResponse): Client {
  return {
    id: item.id,
    name: item.name,
    companyName: item.companyName ?? undefined,
    type: item.clientType,
    status: item.status,
    phone: item.phone,
    whatsapp: item.whatsapp ?? undefined,
    email: item.email ?? undefined,
    document: item.documentNumber ?? undefined,
    address: item.primaryAddress
      ? {
          id: item.primaryAddress.id,
          label: item.primaryAddress.label ?? undefined,
          street: item.primaryAddress.street ?? undefined,
          number: item.primaryAddress.number ?? undefined,
          complement: item.primaryAddress.complement ?? undefined,
          neighborhood: item.primaryAddress.neighborhood ?? undefined,
          city: item.primaryAddress.city,
          state: item.primaryAddress.state ?? undefined,
          zipCode: item.primaryAddress.zipCode ?? undefined,
          isPrimary: item.primaryAddress.isPrimary,
        }
      : undefined,
    notes: item.notes ?? undefined,
    totalMeasurementsCount: item.totalMeasurementsCount,
    totalBilledAmount: item.totalBilledAmount,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  }
}

export function useClients() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const user = useAuthStore((state) => state.user)
  const canManageClients = user?.role !== "MEMBER"

  const [searchQuery, setSearchQuery] = useState("")
  const [typeFilter, setTypeFilter] = useState<ClientType | "all">("all")
  const [statusFilter, setStatusFilter] = useState<ClientStatus | "all">("all")
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid")

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [historyClient, setHistoryClient] = useState<Client | null>(null)
  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null)

  const { data: clientsPage, isLoading, isFetching } = useClientsList({
    page: 1,
    pageSize: 100,
  })
  const updateClientStatusMutation = useUpdateClientStatus()

  const allClients = useMemo<Client[]>(() => {
    return (clientsPage?.items ?? []).map(mapApiClientToView)
  }, [clientsPage?.items])

  const filteredClients = useMemo(() => {
    return allClients.filter((client) => {
      if (typeFilter !== "all" && client.type !== typeFilter) {
        return false
      }
      if (statusFilter !== "all" && client.status !== statusFilter) {
        return false
      }

      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase()
        const matchesName = client.name.toLowerCase().includes(query)
        const matchesCompany =
          client.companyName?.toLowerCase().includes(query) || false
        const matchesEmail = client.email?.toLowerCase().includes(query) || false
        const matchesPhone = client.phone.includes(query)
        const formattedAddress = client.address
          ? `${client.address.street || ""} ${client.address.neighborhood || ""} ${client.address.city || ""}`
          : ""
        const matchesAddress = formattedAddress.toLowerCase().includes(query)

        if (
          !matchesName &&
          !matchesCompany &&
          !matchesEmail &&
          !matchesPhone &&
          !matchesAddress
        ) {
          return false
        }
      }

      return true
    })
  }, [allClients, typeFilter, statusFilter, searchQuery])

  const typeCounts = useMemo(
    () => ({
      all: allClients.length,
      residential: allClients.filter((c) => c.type === "residential").length,
      commercial: allClients.filter((c) => c.type === "commercial").length,
      architect_partner: allClients.filter(
        (c) => c.type === "architect_partner"
      ).length,
    }),
    [allClients]
  )

  const metrics = useMemo(() => {
    const activeCount = allClients.filter((c) => c.status === "active").length
    const totalBilled = allClients.reduce(
      (sum, c) => sum + (c.totalBilledAmount || 0),
      0
    )
    return {
      totalClients: allClients.length,
      totalBilled,
      activeClientsCount: activeCount,
    }
  }, [allClients])

  const openCreateModal = () => {
    if (!canManageClients) return
    setEditingClient(null)
    setIsFormOpen(true)
  }

  const openEditModal = (client: Client) => {
    if (!canManageClients) return
    setEditingClient(client)
    setIsFormOpen(true)
  }

  const openHistoryDrawer = (client: Client) => {
    setHistoryClient(client)
  }

  const closeModals = () => {
    setIsFormOpen(false)
    setEditingClient(null)
    setHistoryClient(null)
  }

  const toggleClientStatus = async (client: Client) => {
    if (!canManageClients) return
    const nextStatus: ClientStatus =
      client.status === "active" ? "inactive" : "active"

    setTogglingStatusId(client.id)
    try {
      await updateClientStatusMutation.mutateAsync({
        id: client.id,
        data: { status: nextStatus },
      })
      toast({
        title:
          nextStatus === "active"
            ? "Cliente reativado"
            : "Cliente marcado como inativo",
        description: `${client.name} foi atualizado com sucesso.`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao alterar status do cliente",
        description: getApiErrorMessage(error),
      })
    } finally {
      setTogglingStatusId(null)
    }
  }

  const handleCreateMeasurementForClient = (client: Client) => {
    navigate(`/medicoes/nova?clientId=${client.id}`)
  }

  const clearFilters = () => {
    setSearchQuery("")
    setTypeFilter("all")
    setStatusFilter("all")
  }

  return {
    clients: filteredClients,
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
    isLoading: isLoading && !clientsPage,
    isFetching,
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
  }
}
