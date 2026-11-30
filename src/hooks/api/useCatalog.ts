import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import { apiQueryKeys } from "./queryKeys"
import type {
  CatalogItemDetailResponse,
  CatalogItemListItemResponse,
  CreateCatalogItemRequest,
  GetCatalogItemsQuery,
  MeasurementUnitResponse,
  MemberCatalogItemResponse,
  PagedResult,
  UpdateCatalogItemRequest,
  UpdateCatalogItemStatusRequest,
  UpsertMemberCatalogItemRequest,
} from "@/types/api"

export function useMeasurementUnits(enabled = true) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return useQuery({
    queryKey: apiQueryKeys.catalog.units,
    queryFn: ({ signal }) =>
      fetchApi<MeasurementUnitResponse[]>({
        endpoint: "/api/catalog/units",
        signal,
      }),
    enabled: enabled && isAuthenticated,
    staleTime: 1000 * 60 * 30,
  })
}

export function useCatalogItems(
  query: GetCatalogItemsQuery = { page: 1, pageSize: 100 },
  enabled = true
) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.catalog.items(activeTenantId || "", query),
    queryFn: ({ signal }) =>
      fetchApi<PagedResult<CatalogItemListItemResponse>>({
        endpoint: "/api/catalog/items",
        queryParams: {
          search: query.search,
          itemType: query.itemType,
          category: query.category,
          isActive: query.isActive,
          complexityTag: query.complexityTag,
          page: query.page ?? 1,
          pageSize: Math.min(Math.max(query.pageSize ?? 100, 1), 100),
        },
        signal,
      }),
    enabled: enabled && Boolean(activeTenantId),
  })
}

export function useCatalogItemDetail(id?: string | null) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.catalog.detail(activeTenantId || "", id || ""),
    queryFn: ({ signal }) =>
      fetchApi<CatalogItemDetailResponse>({
        endpoint: `/api/catalog/items/${id}`,
        signal,
      }),
    enabled: Boolean(activeTenantId && id),
  })
}

export function useCreateCatalogItem() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (payload: CreateCatalogItemRequest) =>
      fetchApi<CatalogItemDetailResponse, CreateCatalogItemRequest>({
        endpoint: "/api/catalog/items",
        method: "POST",
        bodyData: payload,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.catalog.all(activeTenantId) })
    },
  })
}

export function useUpdateCatalogItem() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCatalogItemRequest }) =>
      fetchApi<CatalogItemDetailResponse, UpdateCatalogItemRequest>({
        endpoint: `/api/catalog/items/${id}`,
        method: "PUT",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.catalog.all(activeTenantId) })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.catalog.detail(activeTenantId, vars.id),
      })
    },
  })
}

export function useUpdateCatalogItemStatus() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: UpdateCatalogItemStatusRequest
    }) =>
      fetchApi<CatalogItemDetailResponse, UpdateCatalogItemStatusRequest>({
        endpoint: `/api/catalog/items/${id}/status`,
        method: "PATCH",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.catalog.all(activeTenantId) })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.catalog.detail(activeTenantId, vars.id),
      })
    },
  })
}

export function useDeleteCatalogItem() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (id: string) =>
      fetchApi<void>({
        endpoint: `/api/catalog/items/${id}`,
        method: "DELETE",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.catalog.all(activeTenantId) })
    },
  })
}

export function useMyCatalogItems(enabled = true) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.catalog.myItems(activeTenantId || ""),
    queryFn: ({ signal }) =>
      fetchApi<MemberCatalogItemResponse[]>({
        endpoint: "/api/catalog/members/me/items",
        signal,
      }),
    enabled: enabled && Boolean(activeTenantId),
  })
}

export function useMemberCatalogItems(membershipId?: string | null) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.catalog.memberItems(
      activeTenantId || "",
      membershipId || ""
    ),
    queryFn: ({ signal }) =>
      fetchApi<MemberCatalogItemResponse[]>({
        endpoint: `/api/catalog/members/${membershipId}/items`,
        signal,
      }),
    enabled: Boolean(activeTenantId && membershipId),
  })
}

export function useUpsertMemberCatalogItem() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      itemId,
      membershipId,
      data,
    }: {
      itemId: string
      membershipId: string
      data: UpsertMemberCatalogItemRequest
    }) =>
      fetchApi<MemberCatalogItemResponse, UpsertMemberCatalogItemRequest>({
        endpoint: `/api/catalog/items/${itemId}/members/${membershipId}`,
        method: "PUT",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.catalog.detail(activeTenantId, vars.itemId),
      })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.catalog.memberItems(activeTenantId, vars.membershipId),
      })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.catalog.myItems(activeTenantId),
      })
    },
  })
}

export function useDeleteMemberCatalogItem() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      itemId,
      membershipId,
    }: {
      itemId: string
      membershipId: string
    }) =>
      fetchApi<void>({
        endpoint: `/api/catalog/items/${itemId}/members/${membershipId}`,
        method: "DELETE",
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.catalog.detail(activeTenantId, vars.itemId),
      })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.catalog.memberItems(activeTenantId, vars.membershipId),
      })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.catalog.myItems(activeTenantId),
      })
    },
  })
}
