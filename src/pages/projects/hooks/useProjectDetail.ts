import { useCallback, useEffect, useMemo, useRef } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useToast } from "@/components/ui/use-toast"
import { apiQueryKeys } from "@/hooks/api/queryKeys"
import {
  useBudgetsList,
  useTransitionBudgetStatus,
} from "@/hooks/api/useBudgets"
import {
  useDeleteMeasurement,
  useMeasurementsList,
  useReviewMeasurement,
  useSubmitMeasurement,
} from "@/hooks/api/useMeasurements"
import {
  useAddProjectScopeItem,
  useAssignProjectMember,
  useDeleteProject,
  useDeleteProjectScopeItem,
  useProjectDetail as useProjectDetailQuery,
  useRemoveProjectMember,
  useTransitionProjectStatus,
  useUpdateProjectMember,
} from "@/hooks/api/useProjects"
import { useCurrentTenant, useRecordRecentAccess } from "@/hooks/api/useTenancy"
import { ApiError, fetchApi, getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type {
  AssignProjectMemberRequest,
  MeasurementDetailResponse,
  ProjectScopeItemInput,
  ReviewMeasurementItemInput,
} from "@/types/api"
import type { BudgetStatus } from "@/types/budget"
import type { Measurement } from "@/types/measurement"
import type { ProjectStatus } from "@/types/project"
import {
  mapMeasurementDetailToView,
  mapMeasurementListItemToView,
} from "@/utils/measurementMappers"
import {
  mapProjectDetailToView,
  mapProjectMemberToView,
  mapProjectScopeItemToView,
  type ProjectMemberView,
  type ProjectScopeItemView,
  type ProjectView,
} from "@/utils/projectMappers"

export function useProjectDetail(id?: string) {
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const activeTenantId = useAuthStore((state) => state.activeTenantId) || ""

  const isMember = user?.role === "MEMBER"
  const isSolo = user?.role === "SOLO"
  const isManagerOrMaster =
    user?.role === "MANAGER" || user?.role === "MASTER"
  const isSupervisor = user?.role === "PROJECT_SUPERVISOR"

  const canViewBudgetsTab = !isMember
  const canViewTeamTab = !isSolo && !isMember
  const canManageProject = isManagerOrMaster || isSolo
  const canManageTeam = isManagerOrMaster
  const canApprove = isManagerOrMaster || isSupervisor || isSolo
  const canCreateMeasurement = Boolean(user)

  const { data: rawProjectDetail, isLoading: isLoadingProject } =
    useProjectDetailQuery(id)
  const { data: measurementsPage, isLoading: isLoadingMeasurements } =
    useMeasurementsList(
      { projectId: id, page: 1, pageSize: 100 },
      Boolean(id)
    )
  const { data: budgetsPage, isLoading: isLoadingBudgets } = useBudgetsList(
    { projectId: id, page: 1, pageSize: 100 },
    Boolean(id) && canViewBudgetsTab
  )
  const { data: currentTenant } = useCurrentTenant()

  const transitionStatusMutation = useTransitionProjectStatus()
  const deleteProjectMutation = useDeleteProject()
  const assignMemberMutation = useAssignProjectMember()
  const updateMemberMutation = useUpdateProjectMember()
  const removeMemberMutation = useRemoveProjectMember()
  const addScopeItemMutation = useAddProjectScopeItem()
  const deleteScopeItemMutation = useDeleteProjectScopeItem()
  const submitMeasurementMutation = useSubmitMeasurement()
  const reviewMeasurementMutation = useReviewMeasurement()
  const deleteMeasurementMutation = useDeleteMeasurement()
  const transitionBudgetMutation = useTransitionBudgetStatus()
  const { mutate: recordRecentAccess } = useRecordRecentAccess()

  const recordedIdRef = useRef<string | null>(null)
  useEffect(() => {
    if (
      rawProjectDetail?.id &&
      recordedIdRef.current !== rawProjectDetail.id
    ) {
      recordedIdRef.current = rawProjectDetail.id
      recordRecentAccess({
        entityType: "project",
        entityId: rawProjectDetail.id,
      })
    }
  }, [rawProjectDetail?.id, recordRecentAccess])

  const projectMeasurements = useMemo<Measurement[]>(() => {
    return (measurementsPage?.items ?? []).map(mapMeasurementListItemToView)
  }, [measurementsPage?.items])

  const project = useMemo<ProjectView | null>(() => {
    if (!rawProjectDetail) return null
    return mapProjectDetailToView(
      rawProjectDetail,
      projectMeasurements.length,
      activeTenantId
    )
  }, [rawProjectDetail, projectMeasurements.length, activeTenantId])

  const scopeItems = useMemo<ProjectScopeItemView[]>(() => {
    if (!rawProjectDetail) return []
    return rawProjectDetail.scopeItems.map((item) =>
      mapProjectScopeItemToView(item, rawProjectDetail.id)
    )
  }, [rawProjectDetail])

  const projectMembers = useMemo<ProjectMemberView[]>(() => {
    if (!rawProjectDetail) return []
    return rawProjectDetail.members.map((member) =>
      mapProjectMemberToView(member, rawProjectDetail.id)
    )
  }, [rawProjectDetail])

  const activeMembersCount = useMemo(() => {
    return projectMembers.filter((m) => m.status === "active").length
  }, [projectMembers])

  const projectBudgets = useMemo(
    () => budgetsPage?.items ?? [],
    [budgetsPage?.items]
  )

  const handleTransitionStatus = async (status: ProjectStatus) => {
    if (!id) return false
    try {
      await transitionStatusMutation.mutateAsync({
        id,
        data: {
          status,
          actualEndDate:
            status === "completed"
              ? new Date().toISOString().split("T")[0]
              : null,
        },
      })
      toast({
        title: "Status do projeto atualizado",
      })
      return true
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao atualizar status",
        description: getApiErrorMessage(error),
      })
      return false
    }
  }

  const handleDeleteProject = async () => {
    if (!id) return false
    try {
      await deleteProjectMutation.mutateAsync(id)
      toast({
        title: "Projeto excluído",
      })
      return true
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao excluir projeto",
        description: getApiErrorMessage(error),
      })
      return false
    }
  }

  const handleAddMember = async (
    payload: AssignProjectMemberRequest
  ): Promise<{ success: boolean; error?: string }> => {
    if (!id) return { success: false, error: "Projeto não identificado." }
    try {
      await assignMemberMutation.mutateAsync({
        projectId: id,
        data: payload,
      })
      toast({
        title: "Membro alocado na obra",
      })
      return { success: true }
    } catch (error) {
      const msg = getApiErrorMessage(error)
      return { success: false, error: msg }
    }
  }

  const handleToggleMemberStatus = async (member: ProjectMemberView) => {
    if (!id) return false
    const nextStatus = member.status === "active" ? "inactive" : "active"
    try {
      await updateMemberMutation.mutateAsync({
        projectId: id,
        projectMemberId: member.id,
        data: {
          projectRole: member.projectRole,
          specialtyTag: member.specialtyTag,
          status: nextStatus,
        },
      })
      toast({
        title:
          nextStatus === "active"
            ? "Membro reativado na obra"
            : "Membro inativado na obra",
      })
      return true
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao atualizar membro",
        description: getApiErrorMessage(error),
      })
      return false
    }
  }

  const handleRemoveMember = async (projectMemberId: string) => {
    if (!id) return false
    try {
      await removeMemberMutation.mutateAsync({
        projectId: id,
        projectMemberId,
      })
      toast({
        title: "Membro removido da obra",
      })
      return true
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao remover membro",
        description: getApiErrorMessage(error),
      })
      return false
    }
  }

  const handleAddScopeItem = async (payload: ProjectScopeItemInput) => {
    if (!id) return false
    try {
      await addScopeItemMutation.mutateAsync({
        projectId: id,
        data: payload,
      })
      toast({
        title: "Item adicionado ao escopo",
      })
      return true
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao adicionar item ao escopo",
        description: getApiErrorMessage(error),
      })
      return false
    }
  }

  const handleDeleteScopeItem = async (scopeItemId: string) => {
    if (!id) return false
    try {
      await deleteScopeItemMutation.mutateAsync({
        projectId: id,
        scopeItemId,
      })
      toast({
        title: "Item removido do escopo",
      })
      return true
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao remover item",
        description: getApiErrorMessage(error),
      })
      return false
    }
  }

  const handleFinalizeMeasurement = async (measurementId: string) => {
    try {
      await submitMeasurementMutation.mutateAsync({
        measurementId,
        data: {},
      })
      toast({
        title: "Medição enviada para aprovação",
      })
      return true
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao enviar medição",
        description: getApiErrorMessage(error),
      })
      return false
    }
  }

  const handleReviewMeasurement = async (
    measurementId: string,
    action: "approve" | "rework" | "reject",
    note?: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      let itemReviews: ReviewMeasurementItemInput[] | null = null

      if (action === "approve") {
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

        const pendingItems = detail.items.filter(
          (item) => item.auditStatus === "pending"
        )
        if (pendingItems.length > 0) {
          itemReviews = pendingItems.map((item) => ({
            measurementItemId: item.id,
            auditStatus: "approved" as const,
            notes: null,
          }))
        }
      }

      const decision =
        action === "approve"
          ? "approved"
          : action === "rework"
            ? "revision_requested"
            : "rejected"

      await reviewMeasurementMutation.mutateAsync({
        measurementId,
        data: {
          decision,
          notes: note?.trim() || null,
          signatureUrl: currentTenant?.settings?.signatureUrl ?? null,
          signatureName:
            currentTenant?.settings?.signerName ?? user?.name ?? null,
          itemReviews,
        },
      })

      toast({
        title:
          action === "approve"
            ? "Medição aprovada com sucesso!"
            : action === "rework"
              ? "Solicitação de ajuste enviada"
              : "Medição rejeitada",
      })
      return { success: true }
    } catch (error) {
      const msg = getApiErrorMessage(error)
      toast({
        variant: "destructive",
        title: "Erro ao revisar medição",
        description: msg,
      })
      return { success: false, error: msg }
    }
  }

  const handleDeleteMeasurement = async (measurementId: string) => {
    try {
      await deleteMeasurementMutation.mutateAsync(measurementId)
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
    }
  }

  const handleTransitionBudgetStatus = async (
    budgetId: string,
    status: BudgetStatus
  ): Promise<{ success: boolean; requiresSignature?: boolean }> => {
    try {
      await transitionBudgetMutation.mutateAsync({
        id: budgetId,
        data: { status },
      })
      toast({
        title: "Status do orçamento atualizado!",
      })
      return { success: true }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao atualizar orçamento",
        description: getApiErrorMessage(error),
      })
      return {
        success: false,
        requiresSignature:
          error instanceof ApiError && error.code === "signature_required",
      }
    }
  }

  const fetchMeasurementForPdf = useCallback(
    async (measurementId: string): Promise<Measurement | null> => {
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
        return mapMeasurementDetailToView(detail)
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Erro ao carregar medição para impressão",
          description: getApiErrorMessage(error),
        })
        return null
      }
    },
    [queryClient, activeTenantId, toast]
  )

  return {
    project,
    scopeItems,
    projectMembers,
    activeMembersCount,
    projectMeasurements,
    projectBudgets,
    isLoading: isLoadingProject || isLoadingMeasurements || isLoadingBudgets,
    isLoadingProject,
    isMutatingStatus: transitionStatusMutation.isPending,
    isDeletingProject: deleteProjectMutation.isPending,
    isMutatingMember:
      assignMemberMutation.isPending ||
      updateMemberMutation.isPending ||
      removeMemberMutation.isPending,
    isMutatingScope:
      addScopeItemMutation.isPending || deleteScopeItemMutation.isPending,
    isReviewingMeasurement: reviewMeasurementMutation.isPending,
    isMutatingMeasurement:
      submitMeasurementMutation.isPending ||
      reviewMeasurementMutation.isPending ||
      deleteMeasurementMutation.isPending,
    isTransitioningBudget: transitionBudgetMutation.isPending,
    isMember,
    isSolo,
    isManagerOrMaster,
    isSupervisor,
    canViewBudgetsTab,
    canViewTeamTab,
    canManageProject,
    canManageTeam,
    canApprove,
    canCreateMeasurement,
    transitionStatus: handleTransitionStatus,
    deleteProject: handleDeleteProject,
    addMember: handleAddMember,
    toggleMemberStatus: handleToggleMemberStatus,
    removeMember: handleRemoveMember,
    addScopeItem: handleAddScopeItem,
    deleteScopeItem: handleDeleteScopeItem,
    finalizeMeasurement: handleFinalizeMeasurement,
    reviewMeasurement: handleReviewMeasurement,
    deleteMeasurement: handleDeleteMeasurement,
    transitionBudgetStatus: handleTransitionBudgetStatus,
    fetchMeasurementForPdf,
  }
}
