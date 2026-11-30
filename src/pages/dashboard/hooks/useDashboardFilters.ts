import { useCallback, useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { isThisMonth, isThisWeek, isToday, parseISO } from "date-fns"
import { useToast } from "@/components/ui/use-toast"
import { apiQueryKeys } from "@/hooks/api/queryKeys"
import {
  useMeasurementsList,
  useReviewMeasurement,
} from "@/hooks/api/useMeasurements"
import { useProjectsList } from "@/hooks/api/useProjects"
import { useCurrentTenant, useTenantMembers } from "@/hooks/api/useTenancy"
import { fetchApi, getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type {
  MeasurementDetailResponse,
  ReviewMeasurementItemInput,
} from "@/types/api"
import type { DashboardPeriod } from "@/types/dashboard"
import type { Measurement, MeasurementStatus } from "@/types/measurement"
import {
  isMeasurementPendingStatus,
  isMeasurementRevisionStatus,
  mapMeasurementListItemToView,
} from "@/utils/measurementMappers"
import {
  mapProjectListItemToView,
  type ProjectView,
} from "@/utils/projectMappers"

export function useDashboardFilters() {
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const activeTenantId = useAuthStore((state) => state.activeTenantId) || ""

  const { data: measurementsPage, isLoading: isLoadingMeasurements } =
    useMeasurementsList({
      page: 1,
      pageSize: 100,
    })
  const { data: projectsPage, isLoading: isLoadingProjects } = useProjectsList({
    page: 1,
    pageSize: 100,
  })
  const { data: membersPage } = useTenantMembers({
    page: 1,
    pageSize: 100,
  })
  const { data: currentTenant } = useCurrentTenant()
  const reviewMutation = useReviewMeasurement()

  const [period, setPeriod] = useState<DashboardPeriod>("all")
  const [projectId, setProjectId] = useState<string | "all">("all")
  const [memberId, setMemberId] = useState<string | "all">("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<MeasurementStatus | "all">(
    "all"
  )
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [reworkMeasurementId, setReworkMeasurementId] = useState<string | null>(
    null
  )
  const [isBulkApproving, setIsBulkApproving] = useState(false)
  const [reviewingId, setReviewingId] = useState<string | null>(null)

  const tenantProjects = useMemo<ProjectView[]>(() => {
    return (projectsPage?.items ?? []).map((item) =>
      mapProjectListItemToView(item, 0, activeTenantId)
    )
  }, [projectsPage?.items, activeTenantId])

  const members = useMemo(() => {
    return (membersPage?.items ?? []).filter(
      (m) => m.status === "active" || m.status === "invite_sent"
    )
  }, [membersPage?.items])

  const tenantMeasurements = useMemo<Measurement[]>(() => {
    return (measurementsPage?.items ?? [])
      .filter((m) => m.status !== "draft")
      .map(mapMeasurementListItemToView)
  }, [measurementsPage?.items])

  const projectScopedMeasurements = useMemo(() => {
    if (projectId === "all") return tenantMeasurements
    return tenantMeasurements.filter((m) => m.projectId === projectId)
  }, [tenantMeasurements, projectId])

  const filteredMeasurements = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return projectScopedMeasurements.filter((m) => {
      if (period !== "all") {
        try {
          const dateObj = parseISO(m.date)
          if (period === "today" && !isToday(dateObj)) return false
          if (period === "week" && !isThisWeek(dateObj, { weekStartsOn: 1 })) {
            return false
          }
          if (period === "month" && !isThisMonth(dateObj)) return false
        } catch {
          // ignore unparseable dates
        }
      }

      if (memberId !== "all") {
        const matchMembership =
          m.createdByMembershipId === memberId ||
          m.leaderMembershipId === memberId ||
          m.collaboratorId === memberId
        if (!matchMembership) return false
      }

      if (statusFilter !== "all") {
        if (isMeasurementPendingStatus(statusFilter)) {
          if (!isMeasurementPendingStatus(m.status)) return false
        } else if (isMeasurementRevisionStatus(statusFilter)) {
          if (!isMeasurementRevisionStatus(m.status)) return false
        } else if (m.status !== statusFilter) {
          return false
        }
      }

      if (query) {
        const matchesCode = (m.code || "").toLowerCase().includes(query)
        const matchesTitle = m.title.toLowerCase().includes(query)
        const matchesLocation =
          m.location?.toLowerCase().includes(query) || false
        const matchesMember =
          m.collaboratorName?.toLowerCase().includes(query) || false
        const matchesClient =
          m.clientName?.toLowerCase().includes(query) || false
        const matchesProject =
          m.projectTitle?.toLowerCase().includes(query) || false

        if (
          !matchesCode &&
          !matchesTitle &&
          !matchesLocation &&
          !matchesMember &&
          !matchesClient &&
          !matchesProject
        ) {
          return false
        }
      }

      return true
    })
  }, [projectScopedMeasurements, period, memberId, statusFilter, searchQuery])

  const pendingFilteredIds = useMemo(() => {
    return filteredMeasurements
      .filter((m) => isMeasurementPendingStatus(m.status))
      .map((m) => m.id)
  }, [filteredMeasurements])

  const bulkSelectedTotal = useMemo(() => {
    const selectedSet = new Set(selectedIds)
    return tenantMeasurements
      .filter((m) => selectedSet.has(m.id))
      .reduce((acc, m) => acc + m.grandTotal, 0)
  }, [tenantMeasurements, selectedIds])

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const selectAllPending = () => {
    if (
      selectedIds.length === pendingFilteredIds.length &&
      pendingFilteredIds.length > 0
    ) {
      setSelectedIds([])
    } else {
      setSelectedIds(pendingFilteredIds)
    }
  }

  const clearSelection = () => setSelectedIds([])

  const submitApprovalRequest = useCallback(
    async (
      id: string,
      itemDecisions?: Record<string, "approved" | "rejected" | undefined>
    ) => {
      const detail = await queryClient.fetchQuery({
        queryKey: apiQueryKeys.measurements.detail(activeTenantId, id),
        queryFn: () =>
          fetchApi<MeasurementDetailResponse>({
            endpoint: `/api/measurements/${id}`,
          }),
      })

      const itemReviews: ReviewMeasurementItemInput[] = detail.items
        .filter(
          (item) =>
            item.auditStatus === "pending" ||
            Boolean(itemDecisions?.[item.id])
        )
        .map((item) => ({
          measurementItemId: item.id,
          auditStatus: itemDecisions?.[item.id] ?? "approved",
          notes: null,
        }))

      await reviewMutation.mutateAsync({
        measurementId: id,
        data: {
          decision: "approved",
          notes: null,
          signatureUrl: currentTenant?.settings?.signatureUrl ?? null,
          signatureName:
            currentTenant?.settings?.signerName ?? user?.name ?? null,
          itemReviews: itemReviews.length > 0 ? itemReviews : null,
        },
      })
    },
    [
      queryClient,
      activeTenantId,
      reviewMutation,
      currentTenant?.settings?.signatureUrl,
      currentTenant?.settings?.signerName,
      user?.name,
    ]
  )

  const approveSingle = async (
    id: string,
    itemDecisions?: Record<string, "approved" | "rejected" | undefined>
  ) => {
    setReviewingId(id)
    try {
      await submitApprovalRequest(id, itemDecisions)
      setSelectedIds((prev) => prev.filter((itemId) => itemId !== id))
      toast({
        title: "Medição aprovada com sucesso!",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao aprovar medição",
        description: getApiErrorMessage(error),
      })
    } finally {
      setReviewingId(null)
    }
  }

  const executeBulkApproval = async () => {
    if (selectedIds.length === 0 || isBulkApproving) return

    setIsBulkApproving(true)
    let succeeded = 0
    let failed = 0

    for (const id of selectedIds) {
      try {
        await submitApprovalRequest(id)
        succeeded += 1
      } catch {
        failed += 1
      }
    }

    setIsBulkApproving(false)
    clearSelection()

    if (failed === 0) {
      toast({
        title: `${succeeded} ${
          succeeded === 1 ? "medição aprovada" : "medições aprovadas"
        } em lote!`,
      })
    } else {
      toast({
        variant: "destructive",
        title: "Aprovação em lote concluída com avisos",
        description: `${succeeded} aprovadas, ${failed} falharam. Verifique as medições restantes.`,
      })
    }
  }

  const openReworkModal = (id: string) => setReworkMeasurementId(id)
  const closeReworkModal = () => setReworkMeasurementId(null)

  const confirmRework = async (note: string) => {
    if (!reworkMeasurementId) return
    setReviewingId(reworkMeasurementId)
    try {
      await reviewMutation.mutateAsync({
        measurementId: reworkMeasurementId,
        data: {
          decision: "revision_requested",
          notes: note,
          signatureUrl: null,
          signatureName: null,
          itemReviews: null,
        },
      })
      setSelectedIds((prev) =>
        prev.filter((itemId) => itemId !== reworkMeasurementId)
      )
      closeReworkModal()
      toast({
        title: "Solicitação de ajuste enviada",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao solicitar ajuste",
        description: getApiErrorMessage(error),
      })
    } finally {
      setReviewingId(null)
    }
  }

  const clearFilters = () => {
    setPeriod("all")
    setProjectId("all")
    setMemberId("all")
    setSearchQuery("")
    setStatusFilter("all")
  }

  return {
    period,
    setPeriod,
    projectId,
    setProjectId,
    projects: tenantProjects,
    members,
    memberId,
    setMemberId,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    filteredMeasurements,
    allMeasurements: projectScopedMeasurements,
    selectedIds,
    pendingFilteredIds,
    bulkSelectedTotal,
    reworkMeasurementId,
    isLoading: isLoadingMeasurements || isLoadingProjects,
    isBulkApproving,
    reviewingId,
    isReviewing: reviewMutation.isPending,
    toggleSelect,
    selectAllPending,
    clearSelection,
    executeBulkApproval,
    approveSingle,
    openReworkModal,
    closeReworkModal,
    confirmRework,
    clearFilters,
  }
}
