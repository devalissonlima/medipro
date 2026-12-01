import React from "react"
import { useNavigate } from "react-router-dom"
import {
  Building2,
  MapPin,
  File,
  ArrowRight,
  FolderInput,
  Calendar,
  Layers,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PROJECT_STATUS_CONFIG } from "@/types/project"
import { formatCurrency } from "@/utils/calculations"
import type { ProjectView } from "@/utils/projectMappers"
import { getProjectUrl } from "@/utils/projectRoutes"

interface ProjectCardProps {
  project: ProjectView
  isSolo?: boolean
  canManageFolders?: boolean
  onRequestMoveFolder?: (project: ProjectView) => void
}

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  canManageFolders = false,
  onRequestMoveFolder,
}) => {
  const navigate = useNavigate()

  const statusConfig =
    PROJECT_STATUS_CONFIG[project.status] || PROJECT_STATUS_CONFIG.planning
  const projectMeasurementsCount = project.measurementsCount ?? 0

  const handleOpenProject = () => {
    navigate(getProjectUrl(project, "dashboard"))
  }

  return (
    <Card
      onClick={handleOpenProject}
      className="group relative border-slate-200/90 bg-white shadow-2xs hover:shadow-md hover:border-amber-300 transition-all cursor-pointer overflow-hidden flex flex-col justify-between"
    >
      <div
        className={`h-1.5 w-full ${
          project.status === "active"
            ? "bg-amber-500"
            : project.status === "completed"
              ? "bg-emerald-500"
              : project.status === "paused"
                ? "bg-orange-400"
                : project.status === "cancelled"
                  ? "bg-rose-400"
                  : "bg-blue-500"
        }`}
      />

      <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Badge
              variant="outline"
              className={`text-[10px] font-bold px-2 py-0.5 border ${statusConfig.badgeClass}`}
            >
              {statusConfig.label}
            </Badge>

            {canManageFolders && onRequestMoveFolder && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation()
                  onRequestMoveFolder(project)
                }}
                title="Mover projeto de pasta"
                aria-label="Mover projeto de pasta"
                className="h-7 w-7 text-slate-400 hover:text-amber-700 hover:bg-amber-50"
              >
                <FolderInput className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-700 transition-colors leading-snug line-clamp-2">
              {project.title}
            </h3>

            <div className="mt-2 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{project.clientName}</span>
              </div>
              {project.address && (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{project.address}</span>
                </div>
              )}
              {project.expectedEndDate && (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>
                    Previsão:{" "}
                    {new Date(
                      `${project.expectedEndDate.slice(0, 10)}T00:00:00`
                    ).toLocaleDateString("pt-BR")}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-slate-100">
          {project.hasCommercialData &&
          project.approvedBudgetTotal !== undefined &&
          project.approvedBudgetTotal !== null ? (
            <div className="flex items-center justify-between text-xs bg-slate-50/70 rounded-lg px-3 py-2 border border-slate-100">
              <span className="text-slate-500 font-medium">Valor Previsto:</span>
              <span className="font-mono font-bold text-slate-900">
                {formatCurrency(project.approvedBudgetTotal)}
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs bg-slate-50/70 rounded-lg px-3 py-2 border border-slate-100">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-slate-400" />
                Escopo Previsto:
              </span>
              <span className="font-mono font-bold text-slate-800">
                {project.scopeItemsCount}{" "}
                {project.scopeItemsCount === 1 ? "item" : "itens"}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1 font-medium text-slate-600">
              <File className="h-3.5 w-3.5 text-slate-400" />
              {projectMeasurementsCount}{" "}
              {projectMeasurementsCount === 1 ? "medição" : "medições"}
            </span>

            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 group-hover:translate-x-0.5 transition-transform">
              <span>Abrir</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
