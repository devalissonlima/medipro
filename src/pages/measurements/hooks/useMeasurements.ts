import { useCallback, useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useToast } from "@/components/ui/use-toast"
import { apiQueryKeys } from "@/hooks/api/queryKeys"
import {
  useDeleteMeasurement,
  useMeasurementsList,
  useSubmitMeasurement,
} from "@/hooks/api/useMeasurements"
import { fetchApi, getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type { MeasurementDetailResponse } from "@/types/api"
import type { Measurement, MeasurementStatus } from "@/types/measurement"
import { exportMeasurementToPDF } from "@/utils/exportUtils"
import {
  isMeasurementPendingStatus,
  isMeasurementRevisionStatus,
  mapMeasurementDetailToView,
  mapMeasurementListItemToView,
} from "@/utils/measurementMappers"

export function useMeasurements() {
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const activeTenantId = useAuthStore((state) => state.activeTenantId) || ""

  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<MeasurementStatus | "all">(
    "all"
  )
  const [selectedMeasurementId, setSelectedMeasurementId] = useState<
    string | null
  >(null)
  const [pendingActionId, setPendingActionId] = useState<string | null>(null)

  const { data: measurementsPage, isLoading } = useMeasurementsList({
    page: 1,
    pageSize: 100,
  })
  const submitMeasurementMutation = useSubmitMeasurement()
  const deleteMeasurementMutation = useDeleteMeasurement()

  const allMeasurements = useMemo<Measurement[]>(() => {
    return (measurementsPage?.items ?? []).map(mapMeasurementListItemToView)
  }, [measurementsPage?.items])

  const filteredMeasurements = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    return allMeasurements.filter((item) => {
      if (q) {
        const matchTitle = item.title.toLowerCase().includes(q)
        const matchCode = (item.code || "").toLowerCase().includes(q)
        const matchClient = (item.clientName || "").toLowerCase().includes(q)
        const matchLocation = (item.location || "").toLowerCase().includes(q)
        const matchProject = (item.projectTitle || "").toLowerCase().includes(q)
        if (
          !matchTitle &&
          !matchCode &&
          !matchClient &&
          !matchLocation &&
          !matchProject
        ) {
          return false
        }
      }

      if (statusFilter === "all") return true
      if (isMeasurementPendingStatus(statusFilter)) {
        return isMeasurementPendingStatus(item.status)
      }
      if (isMeasurementRevisionStatus(statusFilter)) {
        return isMeasurementRevisionStatus(item.status)
      }
      return item.status === statusFilter
    })
  }, [allMeasurements, searchTerm, statusFilter])

  const metrics = useMemo(() => {
    const totalCount = allMeasurements.length
    const draftCount = allMeasurements.filter(
      (m) => m.status === "draft"
    ).length
    const pendingCount = allMeasurements.filter((m) =>
      isMeasurementPendingStatus(m.status)
    ).length
    const approvedCount = allMeasurements.filter(
      (m) => m.status === "approved"
    ).length
    const reworkCount = allMeasurements.filter((m) =>
      isMeasurementRevisionStatus(m.status)
    ).length

    const totalValue = allMeasurements.reduce((acc, m) => acc + m.grandTotal, 0)
    const approvedValue = allMeasurements
      .filter((m) => m.status === "approved")
      .reduce((acc, m) => acc + m.grandTotal, 0)

    return {
      totalCount,
      draftCount,
      pendingCount,
      approvedCount,
      reworkCount,
      totalValue,
      approvedValue,
    }
  }, [allMeasurements])

  const copyInternalLink = useCallback(
    async (measurement: Measurement) => {
      const shareUrl = `${window.location.origin}/#/medicoes/${measurement.id}`
      try {
        await navigator.clipboard.writeText(shareUrl)
        toast({
          title: "Link interno copiado",
          description:
            "Cole para abrir esta medição diretamente no sistema.",
        })
      } catch {
        toast({
          title: "Link direto da medição",
          description: shareUrl,
        })
      }
    },
    [toast]
  )

  const finalizeMeasurement = useCallback(
    async (id: string) => {
      setPendingActionId(id)
      try {
        const updated = await submitMeasurementMutation.mutateAsync({
          measurementId: id,
          data: {},
        })
        toast({
          title: "Medição enviada para conferência",
          description: `"${updated.title}" agora aguarda análise.`,
        })
        return true
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Erro ao finalizar medição",
          description: getApiErrorMessage(error),
        })
        return false
      } finally {
        setPendingActionId(null)
      }
    },
    [submitMeasurementMutation, toast]
  )

  const deleteMeasurement = useCallback(
    async (id: string) => {
      setPendingActionId(id)
      try {
        await deleteMeasurementMutation.mutateAsync(id)
        if (selectedMeasurementId === id) {
          setSelectedMeasurementId(null)
        }
        toast({
          title: "Medição excluída",
        })
        return true
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Erro ao excluir medição",
          description: getApiErrorMessage(error),
        })
        return false
      } finally {
        setPendingActionId(null)
      }
    },
    [deleteMeasurementMutation, selectedMeasurementId, toast]
  )

  const printMeasurementPdf = useCallback(
    async (measurementId: string) => {
      setPendingActionId(measurementId)
      try {
        const detail = await queryClient.fetchQuery({
          queryKey: apiQueryKeys.measurements.detail(
            activeTenantId,
            measurementId
          ),
          queryFn: () =>
            fetchApi<MeasurementDetailResponse>({
              endpoint: `/api/measurements/${measurementId}`,
            }),
        })
        exportMeasurementToPDF(mapMeasurementDetailToView(detail))
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Erro ao preparar impressão",
          description: getApiErrorMessage(error),
        })
      } finally {
        setPendingActionId(null)
      }
    },
    [queryClient, activeTenantId, toast]
  )

  return {
    measurements: filteredMeasurements,
    totalCount: allMeasurements.length,
    filteredCount: filteredMeasurements.length,
    metrics,
    isLoading,
    pendingActionId,
    isMutating:
      submitMeasurementMutation.isPending || deleteMeasurementMutation.isPending,
    searchTerm,
    statusFilter,
    selectedMeasurementId,
    setSearchTerm,
    setStatusFilter,
    openDetailModal: (m: Measurement) => setSelectedMeasurementId(m.id),
    closeDetailModal: () => setSelectedMeasurementId(null),
    deleteMeasurement,
    finalizeMeasurement,
    copyInternalLink,
    printMeasurementPdf,
  }
}
