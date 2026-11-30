import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import { apiQueryKeys } from "./queryKeys"
import type {
  ClientAddressResponse,
  ClientDetailResponse,
  ClientListItemResponse,
  CreateClientAddressRequest,
  CreateClientRequest,
  GetClientsQuery,
  PagedResult,
  UpdateClientAddressRequest,
  UpdateClientRequest,
  UpdateClientStatusRequest,
} from "@/types/api"

export function useClientsList(
  query: GetClientsQuery = { page: 1, pageSize: 100 },
  enabled = true
) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.clients.list(activeTenantId || "", query),
    queryFn: ({ signal }) =>
      fetchApi<PagedResult<ClientListItemResponse>>({
        endpoint: "/api/clients",
        queryParams: {
          search: query.search,
          clientType: query.clientType,
          status: query.status,
          page: query.page ?? 1,
          pageSize: Math.min(Math.max(query.pageSize ?? 100, 1), 100),
        },
        signal,
      }),
    enabled: enabled && Boolean(activeTenantId),
  })
}

export function useClientDetail(clientId?: string | null) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.clients.detail(activeTenantId || "", clientId || ""),
    queryFn: ({ signal }) =>
      fetchApi<ClientDetailResponse>({
        endpoint: `/api/clients/${clientId}`,
        signal,
      }),
    enabled: Boolean(activeTenantId && clientId),
  })
}

export function useCreateClient() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (payload: CreateClientRequest) =>
      fetchApi<ClientDetailResponse, CreateClientRequest>({
        endpoint: "/api/clients",
        method: "POST",
        bodyData: payload,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.clients.all(activeTenantId) })
    },
  })
}

export function useUpdateClient() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateClientRequest }) =>
      fetchApi<ClientDetailResponse, UpdateClientRequest>({
        endpoint: `/api/clients/${id}`,
        method: "PUT",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.clients.all(activeTenantId) })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.clients.detail(activeTenantId, vars.id),
      })
    },
  })
}

export function useUpdateClientStatus() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: UpdateClientStatusRequest
    }) =>
      fetchApi<ClientDetailResponse, UpdateClientStatusRequest>({
        endpoint: `/api/clients/${id}/status`,
        method: "PATCH",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.clients.all(activeTenantId) })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.clients.detail(activeTenantId, vars.id),
      })
    },
  })
}

export function useAddClientAddress() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      clientId,
      data,
    }: {
      clientId: string
      data: CreateClientAddressRequest
    }) =>
      fetchApi<ClientAddressResponse, CreateClientAddressRequest>({
        endpoint: `/api/clients/${clientId}/addresses`,
        method: "POST",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.clients.detail(activeTenantId, vars.clientId),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.clients.all(activeTenantId) })
    },
  })
}

export function useUpdateClientAddress() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      clientId,
      addressId,
      data,
    }: {
      clientId: string
      addressId: string
      data: UpdateClientAddressRequest
    }) =>
      fetchApi<ClientAddressResponse, UpdateClientAddressRequest>({
        endpoint: `/api/clients/${clientId}/addresses/${addressId}`,
        method: "PUT",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.clients.detail(activeTenantId, vars.clientId),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.clients.all(activeTenantId) })
    },
  })
}

export function useSetPrimaryClientAddress() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      clientId,
      addressId,
    }: {
      clientId: string
      addressId: string
    }) =>
      fetchApi<void>({
        endpoint: `/api/clients/${clientId}/addresses/${addressId}/set-primary`,
        method: "PATCH",
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.clients.detail(activeTenantId, vars.clientId),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.clients.all(activeTenantId) })
    },
  })
}

export function useDeleteClientAddress() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      clientId,
      addressId,
    }: {
      clientId: string
      addressId: string
    }) =>
      fetchApi<void>({
        endpoint: `/api/clients/${clientId}/addresses/${addressId}`,
        method: "DELETE",
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.clients.detail(activeTenantId, vars.clientId),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.clients.all(activeTenantId) })
    },
  })
}
