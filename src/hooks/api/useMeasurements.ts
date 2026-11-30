import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import { apiQueryKeys } from "./queryKeys"
import type {
  CreateMeasurementEvidenceRequest,
  CreateMeasurementRequest,
  GetMeasurementsQuery,
  MeasurementCostInput,
  MeasurementCostResponse,
  MeasurementDetailResponse,
  MeasurementEvidenceResponse,
  MeasurementListItemResponse,
  PagedResult,
  ReviewMeasurementRequest,
  SubmitMeasurementRequest,
  UpdateMeasurementRequest,
} from "@/types/api"

export function useMeasurementsList(
  query: GetMeasurementsQuery = { page: 1, pageSize: 100 },
  enabled = true
) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.measurements.list(activeTenantId || "", query),
    queryFn: ({ signal }) =>
      fetchApi<PagedResult<MeasurementListItemResponse>>({
        endpoint: "/api/measurements",
        queryParams: {
          projectId: query.projectId,
          status: query.status,
          leaderMembershipId: query.leaderMembershipId,
          createdByMembershipId: query.createdByMembershipId,
          dateFrom: query.dateFrom,
          dateTo: query.dateTo,
          search: query.search,
          page: query.page ?? 1,
          pageSize: Math.min(Math.max(query.pageSize ?? 100, 1), 100),
        },
        signal,
      }),
    enabled: enabled && Boolean(activeTenantId),
  })
}

export function useMeasurementDetail(id?: string | null) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.measurements.detail(activeTenantId || "", id || ""),
    queryFn: ({ signal }) =>
      fetchApi<MeasurementDetailResponse>({
        endpoint: `/api/measurements/${id}`,
        signal,
      }),
    enabled: Boolean(activeTenantId && id),
  })
}

export function useCreateMeasurement() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (payload: CreateMeasurementRequest) =>
      fetchApi<MeasurementDetailResponse, CreateMeasurementRequest>({
        endpoint: "/api/measurements",
        method: "POST",
        bodyData: payload,
      }),
    onSuccess: (created) => {
      qc.setQueryData(
        apiQueryKeys.measurements.detail(activeTenantId, created.id),
        created
      )
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.all(activeTenantId),
      })
      if (created.projectId) {
        qc.invalidateQueries({
          queryKey: apiQueryKeys.projects.detail(activeTenantId, created.projectId),
        })
      }
      qc.invalidateQueries({
        queryKey: ["tenancy", activeTenantId, "activity-events"],
      })
    },
  })
}

export function useUpdateMeasurement() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateMeasurementRequest }) =>
      fetchApi<MeasurementDetailResponse, UpdateMeasurementRequest>({
        endpoint: `/api/measurements/${id}`,
        method: "PUT",
        bodyData: data,
      }),
    onSuccess: (updated, vars) => {
      qc.setQueryData(
        apiQueryKeys.measurements.detail(activeTenantId, vars.id),
        updated
      )
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.all(activeTenantId),
      })
      if (updated.projectId) {
        qc.invalidateQueries({
          queryKey: apiQueryKeys.projects.detail(activeTenantId, updated.projectId),
        })
      }
    },
  })
}

export function useAddMeasurementEvidence() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      measurementId,
      measurementItemId,
      data,
    }: {
      measurementId: string
      measurementItemId: string
      data: CreateMeasurementEvidenceRequest
    }) =>
      fetchApi<MeasurementEvidenceResponse, CreateMeasurementEvidenceRequest>({
        endpoint: `/api/measurements/${measurementId}/items/${measurementItemId}/evidences`,
        method: "POST",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.detail(
          activeTenantId,
          vars.measurementId
        ),
      })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.all(activeTenantId),
      })
    },
  })
}

export function useDeleteMeasurementEvidence() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      measurementId,
      measurementItemId,
      evidenceId,
    }: {
      measurementId: string
      measurementItemId: string
      evidenceId: string
    }) =>
      fetchApi<void>({
        endpoint: `/api/measurements/${measurementId}/items/${measurementItemId}/evidences/${evidenceId}`,
        method: "DELETE",
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.detail(
          activeTenantId,
          vars.measurementId
        ),
      })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.all(activeTenantId),
      })
    },
  })
}

export function useAddMeasurementCost() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      measurementId,
      data,
    }: {
      measurementId: string
      data: MeasurementCostInput
    }) =>
      fetchApi<MeasurementCostResponse, MeasurementCostInput>({
        endpoint: `/api/measurements/${measurementId}/costs`,
        method: "POST",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.detail(
          activeTenantId,
          vars.measurementId
        ),
      })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.all(activeTenantId),
      })
    },
  })
}

export function useDeleteMeasurementCost() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      measurementId,
      costId,
    }: {
      measurementId: string
      costId: string
    }) =>
      fetchApi<void>({
        endpoint: `/api/measurements/${measurementId}/costs/${costId}`,
        method: "DELETE",
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.detail(
          activeTenantId,
          vars.measurementId
        ),
      })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.all(activeTenantId),
      })
    },
  })
}

export function useSubmitMeasurement() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      measurementId,
      data,
    }: {
      measurementId: string
      data?: SubmitMeasurementRequest
    }) =>
      fetchApi<MeasurementDetailResponse, SubmitMeasurementRequest>({
        endpoint: `/api/measurements/${measurementId}/submit`,
        method: "POST",
        bodyData: data ?? {},
      }),
    onSuccess: (updated, vars) => {
      qc.setQueryData(
        apiQueryKeys.measurements.detail(activeTenantId, vars.measurementId),
        updated
      )
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.all(activeTenantId),
      })
      if (updated.projectId) {
        qc.invalidateQueries({
          queryKey: apiQueryKeys.projects.detail(activeTenantId, updated.projectId),
        })
      }
      qc.invalidateQueries({
        queryKey: ["tenancy", activeTenantId, "activity-events"],
      })
    },
  })
}

export function useReviewMeasurement() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      measurementId,
      data,
    }: {
      measurementId: string
      data: ReviewMeasurementRequest
    }) =>
      fetchApi<MeasurementDetailResponse, ReviewMeasurementRequest>({
        endpoint: `/api/measurements/${measurementId}/review`,
        method: "POST",
        bodyData: data,
      }),
    onSuccess: (updated, vars) => {
      qc.setQueryData(
        apiQueryKeys.measurements.detail(activeTenantId, vars.measurementId),
        updated
      )
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.all(activeTenantId),
      })
      if (updated.projectId) {
        qc.invalidateQueries({
          queryKey: apiQueryKeys.projects.detail(activeTenantId, updated.projectId),
        })
        qc.invalidateQueries({
          queryKey: apiQueryKeys.projects.all(activeTenantId),
        })
      }
      qc.invalidateQueries({
        queryKey: apiQueryKeys.clients.all(activeTenantId),
      })
      qc.invalidateQueries({
        queryKey: ["tenancy", activeTenantId, "activity-events"],
      })
    },
  })
}

export function useDeleteMeasurement() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (measurementId: string) =>
      fetchApi<void>({
        endpoint: `/api/measurements/${measurementId}`,
        method: "DELETE",
      }),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.measurements.all(activeTenantId),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
    },
  })
}
