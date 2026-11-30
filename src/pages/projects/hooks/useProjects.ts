import { useMemo, useState } from "react"
import { useToast } from "@/components/ui/use-toast"
import { useMeasurementsList } from "@/hooks/api/useMeasurements"
import {
  useAssignProjectFolder,
  useCreateProjectFolder,
  useDeleteProjectFolder,
  useProjectFolders,
  useProjectsList,
  useUpdateProjectFolder,
} from "@/hooks/api/useProjects"
import { useRecentAccesses } from "@/hooks/api/useTenancy"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import type { ProjectStatus } from "@/types/project"
import {
  mapProjectFolderToView,
  mapProjectListItemToView,
  type ProjectFolderColor,
  type ProjectFolderView,
  type ProjectView,
} from "@/utils/projectMappers"

export function useProjects(initialFolderId: string | null = null) {
  const { toast } = useToast()
  const user = useAuthStore((state) => state.user)
  const activeTenantId = useAuthStore((state) => state.activeTenantId) || ""

  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all")
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(
    initialFolderId
  )

  const { data: projectsPage, isLoading: isLoadingProjects } = useProjectsList({
    page: 1,
    pageSize: 100,
  })
  const { data: foldersData = [], isLoading: isLoadingFolders } =
    useProjectFolders()
  const { data: measurementsPage } = useMeasurementsList({
    page: 1,
    pageSize: 100,
  })
  const { data: recentAccesses = [] } = useRecentAccesses({
    entityType: "project",
    limit: 10,
  })

  const createFolderMutation = useCreateProjectFolder()
  const updateFolderMutation = useUpdateProjectFolder()
  const deleteFolderMutation = useDeleteProjectFolder()
  const assignProjectFolderMutation = useAssignProjectFolder()

  const isSolo = user?.role === "SOLO"
  const isMember = user?.role === "MEMBER"
  const isSupervisor = user?.role === "PROJECT_SUPERVISOR"
  const canManageProjects =
    user?.role === "MANAGER" ||
    user?.role === "SOLO" ||
    user?.role === "MASTER"
  const canManageFolders = Boolean(user)
  const canViewCommercial = canManageProjects

  const measurementsCountByProject = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const m of measurementsPage?.items ?? []) {
      if (m.projectId) {
        counts[m.projectId] = (counts[m.projectId] || 0) + 1
      }
    }
    return counts
  }, [measurementsPage?.items])

  const rawProjectItems = useMemo(
    () => projectsPage?.items ?? [],
    [projectsPage?.items]
  )

  const visibleProjects = useMemo<ProjectView[]>(() => {
    return rawProjectItems.map((item) =>
      mapProjectListItemToView(
        item,
        measurementsCountByProject[item.id] || 0,
        activeTenantId
      )
    )
  }, [rawProjectItems, measurementsCountByProject, activeTenantId])

  const folders = useMemo<ProjectFolderView[]>(() => {
    return foldersData.map((folder) =>
      mapProjectFolderToView(folder, activeTenantId)
    )
  }, [foldersData, activeTenantId])

  const filteredProjects = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()

    return visibleProjects.filter((p) => {
      if (selectedFolderId !== null) {
        if (selectedFolderId === "unassigned") {
          if (p.folderId) return false
        } else if (p.folderId !== selectedFolderId) {
          return false
        }
      }

      if (statusFilter !== "all" && p.status !== statusFilter) {
        return false
      }

      if (q) {
        const matchTitle = p.title.toLowerCase().includes(q)
        const matchCode = (p.code || "").toLowerCase().includes(q)
        const matchClient = (p.clientName || "").toLowerCase().includes(q)
        const matchAddress = (p.address || "").toLowerCase().includes(q)
        if (!matchTitle && !matchCode && !matchClient && !matchAddress) {
          return false
        }
      }

      return true
    })
  }, [visibleProjects, selectedFolderId, statusFilter, searchQuery])

  const recentProjects = useMemo<ProjectView[]>(() => {
    if (visibleProjects.length === 0) return []
    const byId = new Map(visibleProjects.map((p) => [p.id, p]))
    const ordered: ProjectView[] = []
    for (const access of recentAccesses) {
      if (access.entityType !== "project") continue
      const match = byId.get(access.entityId)
      if (match && !ordered.some((o) => o.id === match.id)) {
        ordered.push(match)
      }
      if (ordered.length >= 4) break
    }
    return ordered
  }, [visibleProjects, recentAccesses])

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: visibleProjects.length,
      active: 0,
      planning: 0,
      paused: 0,
      completed: 0,
      cancelled: 0,
    }
    for (const p of visibleProjects) {
      counts[p.status] = (counts[p.status] || 0) + 1
    }
    return counts
  }, [visibleProjects])

  const totalBudgetVolume = useMemo(() => {
    if (!canViewCommercial) return 0
    return visibleProjects.reduce(
      (sum, p) => sum + (p.approvedBudgetTotal ?? 0),
      0
    )
  }, [visibleProjects, canViewCommercial])

  const handleCreateFolder = async (
    name: string,
    color: ProjectFolderColor
  ) => {
    try {
      await createFolderMutation.mutateAsync({ name, color })
      toast({
        title: "Pasta criada",
        description: `A pasta "${name}" foi adicionada.`,
      })
      return true
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao criar pasta",
        description: getApiErrorMessage(error),
      })
      return false
    }
  }

  const handleUpdateFolder = async (
    folderId: string,
    name: string,
    color: ProjectFolderColor
  ) => {
    try {
      await updateFolderMutation.mutateAsync({
        folderId,
        data: { name, color },
      })
      toast({
        title: "Pasta atualizada",
        description: `A pasta "${name}" foi salva.`,
      })
      return true
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao atualizar pasta",
        description: getApiErrorMessage(error),
      })
      return false
    }
  }

  const handleDeleteFolder = async (folderId: string) => {
    try {
      await deleteFolderMutation.mutateAsync(folderId)
      if (selectedFolderId === folderId) {
        setSelectedFolderId(null)
      }
      toast({
        title: "Pasta excluída",
        description: "Os projetos foram mantidos fora de pastas.",
      })
      return true
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao excluir pasta",
        description: getApiErrorMessage(error),
      })
      return false
    }
  }

  const handleMoveProjectToFolder = async (
    projectId: string,
    folderId: string | null
  ) => {
    const raw = rawProjectItems.find((p) => p.id === projectId)
    if (!raw) return false

    try {
      await assignProjectFolderMutation.mutateAsync({
        id: raw.id,
        folderId,
      })
      toast({
        title: "Projeto movido",
        description: folderId
          ? "O projeto foi vinculado à sua pasta pessoal."
          : "O projeto foi removido da pasta.",
      })
      return true
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao mover projeto",
        description: getApiErrorMessage(error),
      })
      return false
    }
  }

  return {
    visibleProjects,
    filteredProjects,
    recentProjects,
    folders,
    selectedFolderId,
    setSelectedFolderId,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    statusCounts,
    totalBudgetVolume,
    canManageProjects,
    canManageFolders,
    canViewCommercial,
    isLoading: isLoadingProjects || isLoadingFolders,
    isMutatingFolder:
      createFolderMutation.isPending ||
      updateFolderMutation.isPending ||
      deleteFolderMutation.isPending,
    isMovingProject: assignProjectFolderMutation.isPending,
    isSolo,
    isMember,
    isSupervisor,
    createFolder: handleCreateFolder,
    updateFolder: handleUpdateFolder,
    deleteFolder: handleDeleteFolder,
    moveProjectToFolder: handleMoveProjectToFolder,
  }
}
