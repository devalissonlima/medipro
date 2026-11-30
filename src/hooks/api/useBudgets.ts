import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import { apiQueryKeys } from "./queryKeys"
import type {
  BudgetDetailResponse,
  BudgetListItemResponse,
  BudgetPublicLinkResponse,
  CreateBudgetPublicLinkRequest,
  CreateBudgetRequest,
  GetBudgetsQuery,
  PagedResult,
  PublicBudgetProposalResponse,
  RespondPublicBudgetRequest,
  TransitionBudgetStatusRequest,
  UpdateBudgetRequest,
  VerifyPublicBudgetCodeRequest,
  VerifyPublicBudgetCodeResponse,
} from "@/types/api"

export function useBudgetsList(
  query: GetBudgetsQuery = { page: 1, pageSize: 100 },
  enabled = true
) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.budgets.list(activeTenantId || "", query),
    queryFn: ({ signal }) =>
      fetchApi<PagedResult<BudgetListItemResponse>>({
        endpoint: "/api/budgets",
        queryParams: {
          search: query.search,
          status: query.status,
          budgetType: query.budgetType,
          clientId: query.clientId,
          projectId: query.projectId,
          dateFrom: query.dateFrom,
          dateTo: query.dateTo,
          page: query.page ?? 1,
          pageSize: Math.min(Math.max(query.pageSize ?? 100, 1), 100),
        },
        signal,
      }),
    enabled: enabled && Boolean(activeTenantId),
  })
}

export function useBudgetDetail(id?: string | null) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.budgets.detail(activeTenantId || "", id || ""),
    queryFn: ({ signal }) =>
      fetchApi<BudgetDetailResponse>({
        endpoint: `/api/budgets/${id}`,
        signal,
      }),
    enabled: Boolean(activeTenantId && id),
  })
}

export function useCreateBudget() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (payload: CreateBudgetRequest) =>
      fetchApi<BudgetDetailResponse, CreateBudgetRequest>({
        endpoint: "/api/budgets",
        method: "POST",
        bodyData: payload,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.budgets.all(activeTenantId) })
    },
  })
}

export function useUpdateBudget() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateBudgetRequest }) =>
      fetchApi<BudgetDetailResponse, UpdateBudgetRequest>({
        endpoint: `/api/budgets/${id}`,
        method: "PUT",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.budgets.all(activeTenantId) })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.budgets.detail(activeTenantId, vars.id),
      })
    },
  })
}

export function useTransitionBudgetStatus() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: TransitionBudgetStatusRequest
    }) =>
      fetchApi<BudgetDetailResponse, TransitionBudgetStatusRequest>({
        endpoint: `/api/budgets/${id}/status`,
        method: "PATCH",
        bodyData: data,
      }),
    onSuccess: (updated, vars) => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.budgets.all(activeTenantId) })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.budgets.detail(activeTenantId, vars.id),
      })
      if (updated.projectId) {
        qc.invalidateQueries({
          queryKey: apiQueryKeys.projects.all(activeTenantId),
        })
      }
      qc.invalidateQueries({
        queryKey: ["tenancy", activeTenantId, "activity-events"],
      })
    },
  })
}

export function useCreateBudgetPublicLink() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: CreateBudgetPublicLinkRequest
    }) =>
      fetchApi<BudgetPublicLinkResponse, CreateBudgetPublicLinkRequest>({
        endpoint: `/api/budgets/${id}/public-links`,
        method: "POST",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.budgets.detail(activeTenantId, vars.id),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.budgets.all(activeTenantId) })
    },
  })
}

export function useRevokeBudgetPublicLink() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({ id, linkId }: { id: string; linkId: string }) =>
      fetchApi<void>({
        endpoint: `/api/budgets/${id}/public-links/${linkId}`,
        method: "DELETE",
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.budgets.detail(activeTenantId, vars.id),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.budgets.all(activeTenantId) })
    },
  })
}

export function useDeleteBudget() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (id: string) =>
      fetchApi<void>({
        endpoint: `/api/budgets/${id}`,
        method: "DELETE",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.budgets.all(activeTenantId) })
    },
  })
}

export function usePublicBudgetProposal(token?: string | null) {
  return useQuery({
    queryKey: apiQueryKeys.budgets.publicProposal(token || ""),
    queryFn: ({ signal }) =>
      fetchApi<PublicBudgetProposalResponse>({
        endpoint: `/api/public/budgets/${encodeURIComponent(token || "")}`,
        isPublic: true,
        signal,
      }),
    enabled: Boolean(token),
    retry: false,
  })
}

export function useVerifyPublicBudgetCode() {
  return useMutation({
    mutationFn: ({
      token,
      authorizationCode,
    }: {
      token: string
      authorizationCode: string
    }) =>
      fetchApi<VerifyPublicBudgetCodeResponse, VerifyPublicBudgetCodeRequest>({
        endpoint: `/api/public/budgets/${encodeURIComponent(token)}/verify-code`,
        method: "POST",
        bodyData: { authorizationCode },
        isPublic: true,
      }),
  })
}

export function useRespondPublicBudget() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      token,
      data,
    }: {
      token: string
      data: RespondPublicBudgetRequest
    }) =>
      fetchApi<PublicBudgetProposalResponse, RespondPublicBudgetRequest>({
        endpoint: `/api/public/budgets/${encodeURIComponent(token)}/respond`,
        method: "POST",
        bodyData: data,
        isPublic: true,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.budgets.publicProposal(vars.token),
      })
    },
  })
}
