import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import { apiQueryKeys } from "./queryKeys"
import type {
  AcceptTeamInvitationResponse,
  ActivityEventResponse,
  CreateTenantMemberRequest,
  CurrentTenantResponse,
  GetActivityEventsQuery,
  GetRecentAccessesQuery,
  GetTenantMembersQuery,
  MemberRecentAccessResponse,
  PagedResult,
  PublicTeamInvitationResponse,
  RecordRecentAccessRequest,
  ResendTeamInvitationResponse,
  TenantMemberResponse,
  UpdateCurrentTenantRequest,
  UpdateTenantMemberRequest,
  UpdateTenantMemberStatusRequest,
  UpdateTenantSettingsRequest,
  WorkspaceSummaryResponse,
} from "@/types/api"

export function useWorkspaces(enabled = true) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return useQuery({
    queryKey: apiQueryKeys.tenancy.workspaces,
    queryFn: ({ signal }) =>
      fetchApi<WorkspaceSummaryResponse[]>({
        endpoint: "/api/tenancy/workspaces",
        signal,
      }),
    enabled: enabled && isAuthenticated,
  })
}

export function useCurrentTenant(enabled = true) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.tenancy.current(activeTenantId || ""),
    queryFn: ({ signal }) =>
      fetchApi<CurrentTenantResponse>({
        endpoint: "/api/tenancy/current",
        signal,
      }),
    enabled: enabled && Boolean(activeTenantId),
  })
}

export function useUpdateCurrentTenant() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (payload: UpdateCurrentTenantRequest) =>
      fetchApi<CurrentTenantResponse, UpdateCurrentTenantRequest>({
        endpoint: "/api/tenancy/current",
        method: "PUT",
        bodyData: payload,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.tenancy.current(activeTenantId) })
      qc.invalidateQueries({ queryKey: apiQueryKeys.tenancy.workspaces })
    },
  })
}

export function useUpdateTenantSettings() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (payload: UpdateTenantSettingsRequest) =>
      fetchApi<CurrentTenantResponse, UpdateTenantSettingsRequest>({
        endpoint: "/api/tenancy/current/settings",
        method: "PUT",
        bodyData: payload,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.tenancy.current(activeTenantId) })
      qc.invalidateQueries({ queryKey: apiQueryKeys.tenancy.workspaces })
      qc.invalidateQueries({ queryKey: apiQueryKeys.budgets.all(activeTenantId) })
    },
  })
}

export function useTenantMembers(
  query: GetTenantMembersQuery = { page: 1, pageSize: 100 },
  enabled = true
) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.tenancy.members(activeTenantId || "", query),
    queryFn: ({ signal }) =>
      fetchApi<PagedResult<TenantMemberResponse>>({
        endpoint: "/api/tenancy/members",
        queryParams: {
          search: query.search,
          role: query.role,
          status: query.status,
          page: query.page ?? 1,
          pageSize: Math.min(Math.max(query.pageSize ?? 100, 1), 100),
        },
        signal,
      }),
    enabled: enabled && Boolean(activeTenantId),
  })
}

export function useCreateTenantMember() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (payload: CreateTenantMemberRequest) =>
      fetchApi<TenantMemberResponse, CreateTenantMemberRequest>({
        endpoint: "/api/tenancy/members",
        method: "POST",
        bodyData: payload,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tenancy", activeTenantId, "members"] })
      qc.invalidateQueries({ queryKey: apiQueryKeys.tenancy.current(activeTenantId) })
    },
  })
}

export function useUpdateTenantMember() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      membershipId,
      data,
    }: {
      membershipId: string
      data: UpdateTenantMemberRequest
    }) =>
      fetchApi<TenantMemberResponse, UpdateTenantMemberRequest>({
        endpoint: `/api/tenancy/members/${membershipId}`,
        method: "PUT",
        bodyData: data,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tenancy", activeTenantId, "members"] })
      qc.invalidateQueries({ queryKey: apiQueryKeys.tenancy.current(activeTenantId) })
    },
  })
}

export function useUpdateTenantMemberStatus() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      membershipId,
      data,
    }: {
      membershipId: string
      data: UpdateTenantMemberStatusRequest
    }) =>
      fetchApi<TenantMemberResponse, UpdateTenantMemberStatusRequest>({
        endpoint: `/api/tenancy/members/${membershipId}/status`,
        method: "PATCH",
        bodyData: data,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tenancy", activeTenantId, "members"] })
      qc.invalidateQueries({ queryKey: apiQueryKeys.tenancy.current(activeTenantId) })
      qc.invalidateQueries({ queryKey: ["tenancy", activeTenantId, "activity-events"] })
    },
  })
}

export function useActivityEvents(
  query: GetActivityEventsQuery = { page: 1, pageSize: 30 },
  enabled = true
) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.tenancy.activityEvents(activeTenantId || "", query),
    queryFn: ({ signal }) =>
      fetchApi<PagedResult<ActivityEventResponse>>({
        endpoint: "/api/tenancy/activity-events",
        queryParams: {
          eventType: query.eventType,
          unreadOnly: query.unreadOnly,
          page: query.page ?? 1,
          pageSize: Math.min(Math.max(query.pageSize ?? 30, 1), 100),
        },
        signal,
      }),
    enabled: enabled && Boolean(activeTenantId),
  })
}

export function useRecentAccesses(
  query: GetRecentAccessesQuery = { limit: 10 },
  enabled = true
) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.tenancy.recentAccesses(activeTenantId || "", query),
    queryFn: ({ signal }) =>
      fetchApi<MemberRecentAccessResponse[]>({
        endpoint: "/api/tenancy/recent-accesses",
        queryParams: {
          entityType: query.entityType,
          limit: query.limit ?? 10,
        },
        signal,
      }),
    enabled: enabled && Boolean(activeTenantId),
  })
}

export function useRecordRecentAccess() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (payload: RecordRecentAccessRequest) =>
      fetchApi<MemberRecentAccessResponse, RecordRecentAccessRequest>({
        endpoint: "/api/tenancy/recent-accesses",
        method: "POST",
        bodyData: payload,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tenancy", activeTenantId, "recent-accesses"] })
    },
  })
}

export function usePublicInvitation(token?: string | null) {
  const cleanToken = token?.trim() || ""
  return useQuery({
    queryKey: ["tenancy", "invitation", cleanToken],
    queryFn: ({ signal }) =>
      fetchApi<PublicTeamInvitationResponse>({
        endpoint: `/api/tenancy/invitations/${encodeURIComponent(cleanToken)}`,
        isPublic: true,
        signal,
      }),
    enabled: Boolean(cleanToken),
    retry: false,
  })
}

export function useAcceptInvitation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: { token: string; accessToken?: string }) =>
      fetchApi<AcceptTeamInvitationResponse>({
        endpoint: `/api/tenancy/invitations/${encodeURIComponent(payload.token.trim())}/accept`,
        method: "POST",
        accessTokenOverride: payload.accessToken,
        skipTenantHeader: true,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.tenancy.workspaces })
    },
  })
}

export function useResendMemberInvitation() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (membershipId: string) =>
      fetchApi<ResendTeamInvitationResponse>({
        endpoint: `/api/tenancy/members/${membershipId}/resend-invitation`,
        method: "POST",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tenancy", activeTenantId, "members"] })
    },
  })
}
