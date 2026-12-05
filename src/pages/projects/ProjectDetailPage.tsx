import { useEffect, useState } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router-dom"
import {
  ArrowLeft,
  Building2,
  Calendar,
  ExternalLink,
  File,
  Folder,
  LayoutDashboard,
  MapPin,
  Plus,
  ReceiptText,
  Trash2,
  Users,
} from "lucide-react"
import { PageContainer } from "@/components/shared/PageContainer"
import { Badge } from "@/components/ui/badge"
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
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useSmartBack } from "@/hooks/useSmartBack"
import { PROJECT_STATUS_CONFIG, type ProjectStatus } from "@/types/project"
import { getFolderUrl, getProjectUrl } from "@/utils/projectRoutes"
import { ProjectBudgetsTab } from "./components/ProjectBudgetsTab"
import { ProjectDashboardTab } from "./components/ProjectDashboardTab"
import { ProjectMeasurementsTab } from "./components/ProjectMeasurementsTab"
import { ProjectTeamTab } from "./components/ProjectTeamTab"
import { useProjectDetail } from "./hooks/useProjectDetail"

export type ProjectDetailTab = "dashboard" | "measurements" | "budgets" | "team"

interface ProjectDetailPageProps {
  currentTab?: ProjectDetailTab
}

export function ProjectDetailPage({
  currentTab: propTab,
}: ProjectDetailPageProps) {
  const { id, folderId } = useParams<{ id?: string; folderId?: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const goBack = useSmartBack("/projetos")

  const pathname = location.pathname.replace(/\/+$/, "")
  const currentTab: ProjectDetailTab =
    propTab ??
    (pathname.endsWith("/medicoes")
      ? "measurements"
      : pathname.endsWith("/orcamentos")
        ? "budgets"
        : pathname.endsWith("/equipe")
          ? "team"
          : "dashboard")

  const {
    project,
    scopeItems,
    projectMembers,
    activeMembersCount,
    projectMeasurements,
    projectBudgets,
    isLoading,
    isLoadingProject,
    isMutatingStatus,
    isDeletingProject,
    isMutatingMember,
    isMutatingScope,
    isReviewingMeasurement,
    isTransitioningBudget,
    isMember,
    canViewBudgetsTab,
    canViewTeamTab,
    canManageProject,
    canManageTeam,
    canApprove,
    canCreateMeasurement,
    transitionStatus,
    deleteProject,
    addMember,
    toggleMemberStatus,
    removeMember,
    addScopeItem,
    deleteScopeItem,
    finalizeMeasurement,
    reviewMeasurement,
    deleteMeasurement,
    transitionBudgetStatus,
    fetchMeasurementForPdf,
  } = useProjectDetail(id)

  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)

  useEffect(() => {
    if (isLoadingProject || !project) return

    const routeTab =
      currentTab === "measurements"
        ? "medicoes"
        : currentTab === "budgets"
          ? "orcamentos"
          : currentTab === "team"
            ? "equipe"
            : "dashboard"

    if (project.folderId && folderId !== project.folderId) {
      navigate(getProjectUrl(project, routeTab), { replace: true })
    } else if (!project.folderId && folderId) {
      navigate(getProjectUrl(project, routeTab), { replace: true })
    }
  }, [isLoadingProject, project, folderId, currentTab, navigate])

  useEffect(() => {
    if (isLoadingProject || !project) return
    if (currentTab === "budgets" && !canViewBudgetsTab) {
      navigate(getProjectUrl(project, "dashboard"), { replace: true })
    } else if (currentTab === "team" && !canViewTeamTab) {
      navigate(getProjectUrl(project, "dashboard"), { replace: true })
    }
  }, [
    isLoadingProject,
    project,
    currentTab,
    canViewBudgetsTab,
    canViewTeamTab,
    navigate,
  ])

  const handleConfirmDeleteProject = async () => {
    const deleted = await deleteProject()
    if (deleted) {
      setIsDeleteConfirmOpen(false)
      navigate("/projetos", { replace: true })
    }
  }

  if (isLoadingProject || isLoading) {
    return (
      <PageContainer className="space-y-6 pb-20">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </PageContainer>
    )
  }

  if (!project) {
    return (
      <PageContainer className="py-12">
        <Card className="mx-auto max-w-md border-slate-200 bg-white text-center">
          <CardContent className="p-8 space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Building2 className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900">
                Projeto não encontrado
              </h2>
              <p className="text-xs text-slate-500">
                Este projeto pode ter sido excluído ou você não possui permissão
                de acesso.
              </p>
            </div>
            <Button onClick={() => goBack("/projetos")} className="w-full">
              Voltar para Projetos
            </Button>
          </CardContent>
        </Card>
      </PageContainer>
    )
  }

  const statusConfig =
    PROJECT_STATUS_CONFIG[project.status] || PROJECT_STATUS_CONFIG.planning
  const backTarget = project.folderId
    ? getFolderUrl(project.folderId)
    : "/projetos"

  return (
    <PageContainer className="space-y-6 pb-20">
      {/* Cabeçalho do Projeto + Navegação */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate(backTarget)}
            className="h-8 -ml-2 text-xs font-semibold text-slate-600 hover:text-slate-900 gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>
              {project.folderName
                ? `Pasta: ${project.folderName}`
                : "Todos os Projetos"}
            </span>
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            {canManageProject && (
              <>
                <div className="w-44">
                  <Select
                    value={project.status}
                    disabled={isMutatingStatus}
                    onChange={(e) =>
                      transitionStatus(e.target.value as ProjectStatus)
                    }
                    className="h-8 text-xs font-semibold bg-slate-50"
                    aria-label="Alterar status do projeto"
                  >
                    <option value="planning">Planejamento</option>
                    <option value="active">Em Andamento</option>
                    <option value="paused">Pausado</option>
                    <option value="completed">Concluído</option>
                    <option value="cancelled">Cancelado</option>
                  </Select>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={isDeletingProject}
                  onClick={() => setIsDeleteConfirmOpen(true)}
                  className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border-slate-300"
                  aria-label="Excluir projeto"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </>
            )}

            {canCreateMeasurement && (
              <Button
                type="button"
                size="sm"
                onClick={() => navigate(`/medicoes/nova?projectId=${project.id}`)}
                className="h-9 gap-1.5 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Nova Medição</span>
              </Button>
            )}
          </div>
        </div>

        {/* Título e Metadados */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono font-bold text-slate-800 border border-slate-200">
              {project.code}
            </span>
            <Badge
              variant="outline"
              className={`text-[11px] font-bold border ${statusConfig.badgeClass}`}
            >
              {statusConfig.label}
            </Badge>
            {project.folderName && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200">
                <Folder className="h-3 w-3" />
                {project.folderName}
              </span>
            )}
            {project.originBudgetId && !isMember && (
              <Link
                to={`/orcamentos/${project.originBudgetId}`}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
              >
                <span>
                  Origem:{" "}
                  {project.originBudgetCode || project.originBudgetTitle || "Orçamento"}
                </span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            {project.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
            <span className="flex items-center gap-1.5 font-medium text-slate-800">
              <Building2 className="h-3.5 w-3.5 text-slate-400" />
              {project.clientName}
            </span>
            {project.address && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {project.address}
              </span>
            )}
            {project.expectedEndDate && (
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Entrega prevista:{" "}
                {new Date(
                  `${project.expectedEndDate.slice(0, 10)}T00:00:00`
                ).toLocaleDateString("pt-BR")}
              </span>
            )}
          </div>
        </div>

        {/* Abas de Navegação Interna */}
        <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap scrollbar-none pt-3 border-t border-slate-100">
          <Button
            type="button"
            variant="unstyled"
            size="auto"
            onClick={() => navigate(getProjectUrl(project, "dashboard"))}
            className={`min-h-11 md:min-h-0 flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors shrink-0 ${
              currentTab === "dashboard"
                ? "bg-amber-500/15 text-amber-900 border border-amber-500/30"
                : "text-slate-600 hover:bg-slate-100 border border-transparent"
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Dashboard</span>
          </Button>

          <Button
            type="button"
            variant="unstyled"
            size="auto"
            onClick={() => navigate(getProjectUrl(project, "medicoes"))}
            className={`min-h-11 md:min-h-0 flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors shrink-0 ${
              currentTab === "measurements"
                ? "bg-amber-500/15 text-amber-900 border border-amber-500/30"
                : "text-slate-600 hover:bg-slate-100 border border-transparent"
            }`}
          >
            <File className="h-4 w-4" />
            <span>{isMember ? "Minhas Medições" : "Medições da Obra"}</span>
            <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 border border-slate-200 tabular-nums">
              {projectMeasurements.length}
            </span>
          </Button>

          {canViewBudgetsTab && (
            <Button
              type="button"
              variant="unstyled"
              size="auto"
              onClick={() => navigate(getProjectUrl(project, "orcamentos"))}
              className={`min-h-11 md:min-h-0 flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors shrink-0 ${
                currentTab === "budgets"
                  ? "bg-amber-500/15 text-amber-900 border border-amber-500/30"
                  : "text-slate-600 hover:bg-slate-100 border border-transparent"
              }`}
            >
              <ReceiptText className="h-4 w-4" />
              <span>Orçamentos</span>
              <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 border border-slate-200 tabular-nums">
                {projectBudgets.length}
              </span>
            </Button>
          )}

          {canViewTeamTab && (
            <Button
              type="button"
              variant="unstyled"
              size="auto"
              onClick={() => navigate(getProjectUrl(project, "equipe"))}
              className={`min-h-11 md:min-h-0 flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors shrink-0 ${
                currentTab === "team"
                  ? "bg-amber-500/15 text-amber-900 border border-amber-500/30"
                  : "text-slate-600 hover:bg-slate-100 border border-transparent"
            }`}
            >
              <Users className="h-4 w-4" />
              <span>Equipe</span>
              <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 border border-slate-200 tabular-nums">
                {activeMembersCount}
              </span>
            </Button>
          )}
        </div>
      </div>

      {/* Conteúdo da Aba Selecionada */}
      {currentTab === "dashboard" && (
        <ProjectDashboardTab
          project={project}
          scopeItems={scopeItems}
          measurements={projectMeasurements}
          activeMembersCount={activeMembersCount}
          canViewTeam={canViewTeamTab}
          canManageScope={canManageProject}
          isMutatingScope={isMutatingScope}
          isMember={isMember}
          onAddScopeItem={addScopeItem}
          onDeleteScopeItem={deleteScopeItem}
          onNavigateToMeasurements={() =>
            navigate(getProjectUrl(project, "medicoes"))
          }
          onNavigateToTeam={
            canViewTeamTab
              ? () => navigate(getProjectUrl(project, "equipe"))
              : undefined
          }
        />
      )}

      {currentTab === "measurements" && (
        <ProjectMeasurementsTab
          projectId={project.id}
          measurements={projectMeasurements}
          canApprove={canApprove}
          canCreateMeasurement={canCreateMeasurement}
          isMember={isMember}
          isReviewing={isReviewingMeasurement}
          onFinalize={finalizeMeasurement}
          onDelete={deleteMeasurement}
          onReviewMeasurement={reviewMeasurement}
          onFetchForPdf={fetchMeasurementForPdf}
        />
      )}

      {currentTab === "budgets" && canViewBudgetsTab && (
        <ProjectBudgetsTab
          project={project}
          budgets={projectBudgets}
          canApproveOrFinalize={canManageProject}
          isTransitioning={isTransitioningBudget}
          onTransitionStatus={transitionBudgetStatus}
        />
      )}

      {currentTab === "team" && canViewTeamTab && (
        <ProjectTeamTab
          members={projectMembers}
          maxMembers={project.maxMembers}
          canManageTeam={canManageTeam}
          isMutating={isMutatingMember}
          onAddMember={addMember}
          onToggleStatus={toggleMemberStatus}
          onRemoveMember={removeMember}
        />
      )}

      {/* Dialog: Confirmar Exclusão do Projeto */}
      <Dialog
        open={isDeleteConfirmOpen}
        onOpenChange={(open) => !open && setIsDeleteConfirmOpen(false)}
      >
        <DialogContent
          onClose={() => setIsDeleteConfirmOpen(false)}
          className="max-w-md bg-white"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-rose-700">
              Excluir Projeto / Obra
            </DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir{" "}
              <strong>{project.title}</strong> ({project.code})? Esta ação só é
              permitida caso não haja medições bloqueadas vinculadas.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isDeletingProject}
              onClick={() => setIsDeleteConfirmOpen(false)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeletingProject}
              onClick={handleConfirmDeleteProject}
              className="text-xs"
            >
              {isDeletingProject ? "Excluindo..." : "Confirmar Exclusão"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
