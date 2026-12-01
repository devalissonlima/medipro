import React, { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import {
  Building2,
  Clock,
  Folder,
  FolderOpen,
  FolderPlus,
  Layers,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react"
import { PageContainer } from "@/components/shared/PageContainer"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/components/ui/use-toast"
import { PROJECT_STATUS_CONFIG, type ProjectStatus } from "@/types/project"
import { formatCurrency } from "@/utils/calculations"
import {
  getFolderCustomStyles,
  normalizeFolderColor,
  resolveFolderColorHex,
  type PresetFolderColor,
  type ProjectFolderColor,
  type ProjectFolderView,
  type ProjectView,
} from "@/utils/projectMappers"
import { getFolderUrl, getProjectUrl } from "@/utils/projectRoutes"
import { ProjectCard } from "./components/ProjectCard"
import { useProjects } from "./hooks/useProjects"

const FOLDER_COLOR_STYLES: Record<
  PresetFolderColor,
  { bg: string; icon: string; border: string; badge: string }
> = {
  amber: {
    bg: "bg-amber-50/70 hover:bg-amber-50",
    icon: "text-amber-600 bg-amber-100",
    border: "border-amber-200/80 hover:border-amber-300",
    badge: "bg-amber-100 text-amber-800",
  },
  blue: {
    bg: "bg-blue-50/70 hover:bg-blue-50",
    icon: "text-blue-600 bg-blue-100",
    border: "border-blue-200/80 hover:border-blue-300",
    badge: "bg-blue-100 text-blue-800",
  },
  emerald: {
    bg: "bg-emerald-50/70 hover:bg-emerald-50",
    icon: "text-emerald-600 bg-emerald-100",
    border: "border-emerald-200/80 hover:border-emerald-300",
    badge: "bg-emerald-100 text-emerald-800",
  },
  purple: {
    bg: "bg-purple-50/70 hover:bg-purple-50",
    icon: "text-purple-600 bg-purple-100",
    border: "border-purple-200/80 hover:border-purple-300",
    badge: "bg-purple-100 text-purple-800",
  },
  slate: {
    bg: "bg-slate-50/80 hover:bg-slate-100/70",
    icon: "text-slate-600 bg-slate-200/70",
    border: "border-slate-200 hover:border-slate-300",
    badge: "bg-slate-200 text-slate-700",
  },
}

const FOLDER_COLOR_OPTIONS: {
  id: PresetFolderColor
  label: string
  dotClass: string
}[] = [
  { id: "amber", label: "Âmbar", dotClass: "bg-amber-500" },
  { id: "blue", label: "Azul", dotClass: "bg-blue-500" },
  { id: "emerald", label: "Esmeralda", dotClass: "bg-emerald-500" },
  { id: "purple", label: "Roxo", dotClass: "bg-purple-500" },
  { id: "slate", label: "Grafite", dotClass: "bg-slate-500" },
]

export function ProjectsPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { folderId: urlFolderId } = useParams<{ folderId?: string }>()

  const {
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
    isLoading,
    isMutatingFolder,
    isMovingProject,
    isSolo,
    isMember,
    isSupervisor,
    createFolder,
    updateFolder,
    deleteFolder,
    moveProjectToFolder,
  } = useProjects(urlFolderId || null)

  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false)
  const [editingFolder, setEditingFolder] = useState<ProjectFolderView | null>(
    null
  )
  const [folderName, setFolderName] = useState("")
  const [folderColor, setFolderColor] = useState<ProjectFolderColor>("#f59e0b")
  const [folderHexInput, setFolderHexInput] = useState("#f59e0b")

  const [deletingFolderTarget, setDeletingFolderTarget] =
    useState<ProjectFolderView | null>(null)

  const [movingProject, setMovingProject] = useState<ProjectView | null>(null)
  const [targetFolderId, setTargetFolderId] = useState<string>("")

  useEffect(() => {
    const nextFolder = urlFolderId || null
    if (
      !isLoading &&
      nextFolder &&
      nextFolder !== "unassigned" &&
      !folders.some((f) => f.id === nextFolder)
    ) {
      navigate("/projetos", { replace: true })
      return
    }
    setSelectedFolderId(nextFolder)
  }, [urlFolderId, folders, isLoading, navigate, setSelectedFolderId])

  const openFolderRoute = (folderId: string | null) => {
    setSelectedFolderId(folderId)
    if (folderId) {
      navigate(getFolderUrl(folderId))
    } else {
      navigate("/projetos")
    }
  }

  const openNewFolderModal = () => {
    setEditingFolder(null)
    setFolderName("")
    setFolderColor("#f59e0b")
    setFolderHexInput("#f59e0b")
    setIsFolderModalOpen(true)
  }

  const openEditFolderModal = (folder: ProjectFolderView) => {
    setEditingFolder(folder)
    setFolderName(folder.name)
    const resolvedHex = resolveFolderColorHex(folder.color)
    setFolderColor(normalizeFolderColor(folder.color))
    setFolderHexInput(resolvedHex)
    setIsFolderModalOpen(true)
  }

  const handleSaveFolder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!folderName.trim()) {
      toast({
        variant: "destructive",
        title: "Nome obrigatório",
        description: "Informe o nome da pasta antes de salvar.",
      })
      return
    }

    const success = editingFolder
      ? await updateFolder(editingFolder.id, folderName.trim(), folderColor)
      : await createFolder(folderName.trim(), folderColor)

    if (success) {
      setIsFolderModalOpen(false)
    }
  }

  const handleConfirmDeleteFolder = async () => {
    if (!deletingFolderTarget) return
    const deletingId = deletingFolderTarget.id
    const success = await deleteFolder(deletingId)
    if (success) {
      setDeletingFolderTarget(null)
      if (urlFolderId === deletingId) {
        navigate("/projetos", { replace: true })
      }
    }
  }

  const openMoveModal = (project: ProjectView) => {
    setMovingProject(project)
    setTargetFolderId(project.folderId || "")
  }

  const handleConfirmMove = async () => {
    if (!movingProject) return
    const success = await moveProjectToFolder(
      movingProject.id,
      targetFolderId || null
    )
    if (success) {
      setMovingProject(null)
    }
  }

  const statusTabs: { value: ProjectStatus | "all"; label: string }[] = [
    { value: "all", label: "Todos" },
    { value: "active", label: "Em Andamento" },
    { value: "planning", label: "Planejamento" },
    { value: "paused", label: "Pausados" },
    { value: "completed", label: "Concluídos" },
  ]

  const currentFolder =
    selectedFolderId && selectedFolderId !== "unassigned"
      ? folders.find((f) => f.id === selectedFolderId)
      : null

  return (
    <PageContainer className="space-y-6 pb-20">
      <PageHeader
        title="Projetos & Obras"
        description={
          isMember
            ? "Acesse os projetos nos quais você está alocado e acompanhe as medições enviadas."
            : isSupervisor
              ? "Gerencie a equipe de campo, acompanhe o andamento do escopo e aprove as medições dos projetos sob sua supervisão."
              : "Organize suas obras por pastas, acompanhe o andamento financeiro e controle equipes e medições."
        }
        actions={
          (canManageFolders || canManageProjects) && (
            <div className="flex flex-wrap items-center gap-2">
              {canManageFolders && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={openNewFolderModal}
                  className="h-9 gap-2 border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <FolderPlus className="h-4 w-4 text-amber-600" />
                  <span>Nova Pasta</span>
                </Button>
              )}
              {canManageProjects && (
                <Button
                  type="button"
                  onClick={() => navigate("/projetos/novo")}
                  className="h-9 gap-2 bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 shadow-xs"
                >
                  <Plus className="h-4 w-4 text-amber-400" />
                  <span>Novo Projeto / Obra</span>
                </Button>
              )}
            </div>
          )
        }
      />

      <div
        className={`grid grid-cols-1 gap-4 ${
          canViewCommercial ? "sm:grid-cols-3" : "sm:grid-cols-2"
        }`}
      >
        <Card className="border-slate-200/90 bg-white shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Projetos Ativos
              </span>
              {isLoading ? (
                <Skeleton className="h-7 w-12" />
              ) : (
                <p className="text-2xl font-black text-slate-900 font-mono">
                  {statusCounts.active}
                </p>
              )}
              <span className="text-[11px] text-slate-500 block">
                {statusCounts.all} no total
              </span>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
              <Building2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/90 bg-white shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Em Planejamento / Pausados
              </span>
              {isLoading ? (
                <Skeleton className="h-7 w-12" />
              ) : (
                <p className="text-2xl font-black text-slate-900 font-mono">
                  {statusCounts.planning + statusCounts.paused}
                </p>
              )}
              <span className="text-[11px] text-slate-500 block">
                {statusCounts.completed} concluídos
              </span>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
              <Layers className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {canViewCommercial && (
          <Card className="border-slate-200/90 bg-white shadow-2xs">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Volume Contratado
                </span>
                {isLoading ? (
                  <Skeleton className="h-7 w-28" />
                ) : (
                  <p className="text-2xl font-black text-slate-900 font-mono">
                    {formatCurrency(totalBudgetVolume)}
                  </p>
                )}
                <span className="text-[11px] text-emerald-700 font-medium block">
                  Escopo total das obras
                </span>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                <TrendingUp className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {!selectedFolderId && recentProjects.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Clock className="h-3.5 w-3.5 text-amber-600" />
            <span>Acessados Recentemente</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recentProjects.map((proj) => (
              <Button
                key={proj.id}
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => navigate(getProjectUrl(proj, "dashboard"))}
                className="flex flex-col items-start text-left rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs hover:border-amber-300 hover:bg-amber-50/30 transition-all group"
              >
                <div className="flex items-center justify-between w-full gap-2 mb-1.5">
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                    {proj.code}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">
                    {PROJECT_STATUS_CONFIG[proj.status]?.label || proj.status}
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-900 group-hover:text-amber-800 line-clamp-1 w-full">
                  {proj.title}
                </span>
                <span className="text-[11px] text-slate-500 line-clamp-1 w-full mt-0.5">
                  {proj.clientName}
                </span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {!selectedFolderId && (folders.length > 0 || canManageFolders) && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Folder className="h-3.5 w-3.5 text-amber-600" />
              <span>Minhas Pastas de Projetos</span>
            </div>
            {canManageFolders && folders.length === 0 && !isLoading && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={openNewFolderModal}
                className="h-7 text-xs text-amber-700 hover:bg-amber-50 gap-1 font-semibold"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                Criar primeira pasta
              </Button>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {folders.map((folder) => {
                const count = visibleProjects.filter(
                  (p) => p.folderId === folder.id
                ).length
                const normalizedColor = normalizeFolderColor(folder.color)
                const presetStyle =
                  FOLDER_COLOR_STYLES[normalizedColor as PresetFolderColor]
                const customStyles = !presetStyle
                  ? getFolderCustomStyles(folder.color)
                  : null

                return (
                  <div
                    key={folder.id}
                    onClick={() => openFolderRoute(folder.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        openFolderRoute(folder.id)
                      }
                    }}
                    style={customStyles?.cardStyle}
                    className={`group relative rounded-xl border p-3.5 transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      presetStyle
                        ? `${presetStyle.bg} ${presetStyle.border}`
                        : "hover:brightness-95"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        style={customStyles?.iconStyle}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          presetStyle ? presetStyle.icon : ""
                        }`}
                      >
                        <Folder className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {folder.name}
                        </p>
                        <span className="text-[11px] text-slate-500">
                          {count} {count === 1 ? "projeto" : "projetos"}
                        </span>
                      </div>
                    </div>

                    {canManageFolders && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={(e) => e.stopPropagation()}
                            className="h-7 w-7 text-slate-400 hover:text-slate-700"
                            aria-label="Opções da pasta"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <DropdownMenuItem
                            onClick={() => openEditFolderModal(folder)}
                            className="gap-2 text-xs"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Renomear / Cor
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setDeletingFolderTarget(folder)}
                            className="gap-2 text-xs text-rose-600 focus:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Excluir Pasta
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      <div className="space-y-4">
        {selectedFolderId && (() => {
          const customBanner = currentFolder
            ? getFolderCustomStyles(currentFolder.color)
            : null
          return (
            <div
              style={customBanner?.bannerStyle}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
                customBanner
                  ? ""
                  : "border-amber-200 bg-amber-50/70"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  style={customBanner?.iconStyle}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    customBanner ? "" : "bg-amber-100 text-amber-700"
                  }`}
                >
                  <FolderOpen className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 block">
                    Visualizando Pasta
                  </span>
                  <h2 className="text-sm font-bold text-slate-900">
                    {currentFolder?.name || "Sem Pasta"}
                  </h2>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => openFolderRoute(null)}
                className="h-8 text-xs bg-white border-slate-200 hover:bg-slate-50"
              >
                Ver Todos os Projetos
              </Button>
            </div>
          )
        })()}

        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {statusTabs.map((tab) => {
              const isSelected = statusFilter === tab.value
              return (
                <Button
                  key={tab.value}
                  type="button"
                  variant="unstyled"
                  size="auto"
                  onClick={() => setStatusFilter(tab.value)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                      isSelected
                        ? "bg-slate-800 text-amber-400"
                        : "bg-white text-slate-600 border border-slate-200"
                    }`}
                  >
                    {statusCounts[tab.value] || 0}
                  </span>
                </Button>
              )
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <Input
              type="text"
              placeholder="Buscar projeto, código, cliente..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-7 h-8 text-xs bg-slate-50/50 focus:bg-white"
            />
            {searchQuery && (
              <Button
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                aria-label="Limpar busca"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-60 rounded-2xl" />
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <Card className="border-dashed border-slate-300 bg-slate-50/70">
            <CardContent className="py-16 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-200/70 text-slate-500">
                <Building2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  {visibleProjects.length === 0
                    ? "Nenhum projeto cadastrado ainda"
                    : "Nenhum projeto encontrado com os filtros aplicados"}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {visibleProjects.length === 0
                    ? canManageProjects
                      ? "Crie sua primeira obra manualmente ou converta um orçamento aprovado em projeto."
                      : "Você ainda não está vinculado a nenhum projeto ativo."
                    : "Tente limpar a busca ou selecionar outro status de execução."}
                </p>
              </div>
              {searchQuery || statusFilter !== "all" || selectedFolderId ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("")
                    setStatusFilter("all")
                    if (selectedFolderId) openFolderRoute(null)
                  }}
                  className="text-xs"
                >
                  Limpar Filtros
                </Button>
              ) : (
                canManageProjects && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => navigate("/projetos/novo")}
                    className="gap-1.5 text-xs bg-slate-900 text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5 text-amber-400" />
                    Criar Novo Projeto
                  </Button>
                )
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                isSolo={isSolo}
                canManageFolders={canManageFolders}
                onRequestMoveFolder={openMoveModal}
              />
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={isFolderModalOpen}
        onOpenChange={(open) => !open && setIsFolderModalOpen(false)}
      >
        <DialogContent
          onClose={() => setIsFolderModalOpen(false)}
          className="max-w-md bg-white"
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <Folder className="h-4 w-4 text-amber-600" />
              <span>
                {editingFolder ? "Renomear Pasta" : "Nova Pasta de Projetos"}
              </span>
            </DialogTitle>
            <DialogDescription>
              Suas pastas são pessoais e visíveis apenas para o seu perfil.
              Organize seus projetos por construtora, região ou prioridade.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveFolder} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Nome da Pasta <span className="text-rose-500">*</span>
              </label>
              <Input
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder="Ex: Obras Residenciais Zona Sul"
                required
              />
            </div>

            <div className="space-y-3">
              <label className="text-xs font-semibold text-slate-700 block">
                Cor de Identificação
              </label>
              <div className="grid grid-cols-5 gap-2">
                {FOLDER_COLOR_OPTIONS.map((opt) => {
                  const isSelected =
                    folderColor === opt.id ||
                    resolveFolderColorHex(folderColor).toLowerCase() ===
                      resolveFolderColorHex(opt.id).toLowerCase()
                  return (
                    <Button
                      key={opt.id}
                      type="button"
                      variant="unstyled"
                      size="auto"
                      onClick={() => {
                        const hex = resolveFolderColorHex(opt.id)
                        setFolderColor(opt.id)
                        setFolderHexInput(hex)
                      }}
                      className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-[11px] font-semibold transition-all ${
                        isSelected
                          ? "border-slate-900 bg-slate-50 ring-2 ring-slate-900/10"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <span className={`h-4 w-4 rounded-full ${opt.dotClass}`} />
                      <span className="text-slate-700">{opt.label}</span>
                    </Button>
                  )
                })}
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                <label
                  htmlFor="custom-folder-color"
                  className="text-xs font-medium text-slate-600 shrink-0"
                >
                  Cor personalizada:
                </label>
                <input
                  id="custom-folder-color"
                  type="color"
                  value={resolveFolderColorHex(folderColor)}
                  onChange={(e) => {
                    const hex = e.target.value.toLowerCase()
                    setFolderColor(hex)
                    setFolderHexInput(hex)
                  }}
                  className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-white p-0.5 shrink-0"
                  aria-label="Selecionar cor personalizada da pasta"
                />
                <Input
                  value={folderHexInput}
                  onChange={(e) => {
                    const raw = e.target.value
                    setFolderHexInput(raw)
                    const candidate = raw.startsWith("#") ? raw : `#${raw}`
                    if (/^#[0-9a-f]{6}$/i.test(candidate)) {
                      setFolderColor(candidate.toLowerCase())
                    }
                  }}
                  placeholder="#f59e0b"
                  maxLength={7}
                  className="h-8 w-28 font-mono text-xs bg-white uppercase"
                  aria-label="Código hexadecimal da cor da pasta"
                />
                <div
                  style={getFolderCustomStyles(folderColor).iconStyle}
                  className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/5"
                  title="Prévia da cor"
                >
                  <Folder className="h-4 w-4" />
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={isMutatingFolder}
                onClick={() => setIsFolderModalOpen(false)}
                className="text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isMutatingFolder}
                className="bg-slate-900 text-white hover:bg-slate-800 text-xs"
              >
                {isMutatingFolder
                  ? "Salvando..."
                  : editingFolder
                    ? "Salvar Alterações"
                    : "Criar Pasta"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deletingFolderTarget)}
        onOpenChange={(open) => !open && setDeletingFolderTarget(null)}
      >
        <DialogContent
          onClose={() => setDeletingFolderTarget(null)}
          className="max-w-md bg-white"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-rose-700">
              Excluir Pasta
            </DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir a pasta{" "}
              <strong>{deletingFolderTarget?.name}</strong>? Os projetos
              vinculados não serão excluídos e ficarão disponíveis na listagem
              geral.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isMutatingFolder}
              onClick={() => setDeletingFolderTarget(null)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isMutatingFolder}
              onClick={handleConfirmDeleteFolder}
              className="text-xs"
            >
              {isMutatingFolder ? "Excluindo..." : "Confirmar Exclusão"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(movingProject)}
        onOpenChange={(open) => !open && setMovingProject(null)}
      >
        <DialogContent
          onClose={() => setMovingProject(null)}
          className="max-w-md bg-white"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Mover Projeto de Pasta
            </DialogTitle>
            <DialogDescription>
              Selecione a pasta de destino para{" "}
              <strong>{movingProject?.title}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <label className="text-xs font-semibold text-slate-700 block">
              Pasta de Destino
            </label>
            <Select
              value={targetFolderId}
              onChange={(e) => setTargetFolderId(e.target.value)}
            >
              <option value="">Sem Pasta (Listagem Geral)</option>
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
            </Select>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isMovingProject}
              onClick={() => setMovingProject(null)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={isMovingProject}
              onClick={handleConfirmMove}
              className="bg-slate-900 text-white hover:bg-slate-800 text-xs"
            >
              {isMovingProject ? "Movendo..." : "Confirmar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
