import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import { apiQueryKeys } from "./queryKeys"
import type {
  AssignProjectMemberRequest,
  CreateProjectFolderRequest,
  CreateProjectFromBudgetRequest,
  CreateProjectRequest,
  GetProjectsQuery,
  PagedResult,
  ProjectDetailResponse,
  ProjectFolderResponse,
  ProjectListItemResponse,
  ProjectMemberResponse,
  ProjectScopeItemInput,
  ProjectScopeItemResponse,
  SetProjectFolderRequest,
  TransitionProjectStatusRequest,
  UpdateProjectFolderRequest,
  UpdateProjectMemberRequest,
  UpdateProjectRequest,
} from "@/types/api"

export function useProjectFolders(enabled = true) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.projects.folders(activeTenantId || ""),
    queryFn: ({ signal }) =>
      fetchApi<ProjectFolderResponse[]>({
        endpoint: "/api/projects/folders",
        signal,
      }),
    enabled: enabled && Boolean(activeTenantId),
  })
}

export function useCreateProjectFolder() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (payload: CreateProjectFolderRequest) =>
      fetchApi<ProjectFolderResponse, CreateProjectFolderRequest>({
        endpoint: "/api/projects/folders",
        method: "POST",
        bodyData: payload,
      }),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.projects.folders(activeTenantId),
      })
    },
  })
}

export function useUpdateProjectFolder() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      folderId,
      data,
    }: {
      folderId: string
      data: UpdateProjectFolderRequest
    }) =>
      fetchApi<ProjectFolderResponse, UpdateProjectFolderRequest>({
        endpoint: `/api/projects/folders/${folderId}`,
        method: "PUT",
        bodyData: data,
      }),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.projects.all(activeTenantId),
      })
    },
  })
}

export function useDeleteProjectFolder() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (folderId: string) =>
      fetchApi<void>({
        endpoint: `/api/projects/folders/${folderId}`,
        method: "DELETE",
      }),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.projects.all(activeTenantId),
      })
    },
  })
}

export function useProjectsList(
  query: GetProjectsQuery = { page: 1, pageSize: 100 },
  enabled = true
) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.projects.list(activeTenantId || "", query),
    queryFn: ({ signal }) =>
      fetchApi<PagedResult<ProjectListItemResponse>>({
        endpoint: "/api/projects",
        queryParams: {
          search: query.search,
          status: query.status,
          folderId: query.folderId,
          clientId: query.clientId,
          page: query.page ?? 1,
          pageSize: Math.min(Math.max(query.pageSize ?? 100, 1), 100),
        },
        signal,
      }),
    enabled: enabled && Boolean(activeTenantId),
  })
}

export function useProjectDetail(id?: string | null) {
  const activeTenantId = useAuthStore((s) => s.activeTenantId)
  return useQuery({
    queryKey: apiQueryKeys.projects.detail(activeTenantId || "", id || ""),
    queryFn: ({ signal }) =>
      fetchApi<ProjectDetailResponse>({
        endpoint: `/api/projects/${id}`,
        signal,
      }),
    enabled: Boolean(activeTenantId && id),
  })
}

export function useCreateProject() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (payload: CreateProjectRequest) =>
      fetchApi<ProjectDetailResponse, CreateProjectRequest>({
        endpoint: "/api/projects",
        method: "POST",
        bodyData: payload,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
      qc.invalidateQueries({ queryKey: apiQueryKeys.tenancy.current(activeTenantId) })
    },
  })
}

export function useCreateProjectFromBudget() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      budgetId,
      data,
    }: {
      budgetId: string
      data?: CreateProjectFromBudgetRequest
    }) =>
      fetchApi<ProjectDetailResponse, CreateProjectFromBudgetRequest>({
        endpoint: `/api/projects/from-budget/${budgetId}`,
        method: "POST",
        bodyData: data ?? {},
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
      qc.invalidateQueries({ queryKey: apiQueryKeys.budgets.all(activeTenantId) })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.budgets.detail(activeTenantId, vars.budgetId),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.tenancy.current(activeTenantId) })
      qc.invalidateQueries({
        queryKey: ["tenancy", activeTenantId, "activity-events"],
      })
    },
  })
}

export function useUpdateProject() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateProjectRequest }) =>
      fetchApi<ProjectDetailResponse, UpdateProjectRequest>({
        endpoint: `/api/projects/${id}`,
        method: "PUT",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.projects.detail(activeTenantId, vars.id),
      })
    },
  })
}

export function useAssignProjectFolder() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      id,
      folderId,
    }: {
      id: string
      folderId: string | null
    }) =>
      fetchApi<ProjectDetailResponse, SetProjectFolderRequest>({
        endpoint: `/api/projects/${id}/folder`,
        method: "PATCH",
        bodyData: { folderId },
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.projects.detail(activeTenantId, vars.id),
      })
    },
  })
}

export function useTransitionProjectStatus() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: TransitionProjectStatusRequest
    }) =>
      fetchApi<ProjectDetailResponse, TransitionProjectStatusRequest>({
        endpoint: `/api/projects/${id}/status`,
        method: "PATCH",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
      qc.invalidateQueries({
        queryKey: apiQueryKeys.projects.detail(activeTenantId, vars.id),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.tenancy.current(activeTenantId) })
    },
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: (id: string) =>
      fetchApi<void>({
        endpoint: `/api/projects/${id}`,
        method: "DELETE",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
      qc.invalidateQueries({ queryKey: apiQueryKeys.tenancy.current(activeTenantId) })
    },
  })
}

export function useAssignProjectMember() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      projectId,
      data,
    }: {
      projectId: string
      data: AssignProjectMemberRequest
    }) =>
      fetchApi<ProjectMemberResponse, AssignProjectMemberRequest>({
        endpoint: `/api/projects/${projectId}/members`,
        method: "POST",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.projects.detail(activeTenantId, vars.projectId),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
    },
  })
}

export function useUpdateProjectMember() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      projectId,
      projectMemberId,
      data,
    }: {
      projectId: string
      projectMemberId: string
      data: UpdateProjectMemberRequest
    }) =>
      fetchApi<ProjectMemberResponse, UpdateProjectMemberRequest>({
        endpoint: `/api/projects/${projectId}/members/${projectMemberId}`,
        method: "PUT",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.projects.detail(activeTenantId, vars.projectId),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
    },
  })
}

export function useRemoveProjectMember() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      projectId,
      projectMemberId,
    }: {
      projectId: string
      projectMemberId: string
    }) =>
      fetchApi<void>({
        endpoint: `/api/projects/${projectId}/members/${projectMemberId}`,
        method: "DELETE",
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.projects.detail(activeTenantId, vars.projectId),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
    },
  })
}

export function useAddProjectScopeItem() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      projectId,
      data,
    }: {
      projectId: string
      data: ProjectScopeItemInput
    }) =>
      fetchApi<ProjectScopeItemResponse, ProjectScopeItemInput>({
        endpoint: `/api/projects/${projectId}/scope-items`,
        method: "POST",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.projects.detail(activeTenantId, vars.projectId),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
    },
  })
}

export function useUpdateProjectScopeItem() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      projectId,
      scopeItemId,
      data,
    }: {
      projectId: string
      scopeItemId: string
      data: ProjectScopeItemInput
    }) =>
      fetchApi<ProjectScopeItemResponse, ProjectScopeItemInput>({
        endpoint: `/api/projects/${projectId}/scope-items/${scopeItemId}`,
        method: "PUT",
        bodyData: data,
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.projects.detail(activeTenantId, vars.projectId),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
    },
  })
}

export function useDeleteProjectScopeItem() {
  const qc = useQueryClient()
  const activeTenantId = useAuthStore((s) => s.activeTenantId) || ""
  return useMutation({
    mutationFn: ({
      projectId,
      scopeItemId,
    }: {
      projectId: string
      scopeItemId: string
    }) =>
      fetchApi<void>({
        endpoint: `/api/projects/${projectId}/scope-items/${scopeItemId}`,
        method: "DELETE",
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: apiQueryKeys.projects.detail(activeTenantId, vars.projectId),
      })
      qc.invalidateQueries({ queryKey: apiQueryKeys.projects.all(activeTenantId) })
    },
  })
}
