import React from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowRight,
  Building2,
  Calendar,
  File,
  FolderInput,
  Layers,
  MapPin,
} from "lucide-react"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
      className="group relative border-border bg-card shadow-card hover:shadow-elevated hover:border-primary/45 transition-all cursor-pointer overflow-hidden flex flex-col justify-between"
    >
      <div
        className={`h-1.5 w-full ${
          project.status === "active"
            ? "bg-primary"
            : project.status === "completed"
              ? "bg-emerald-500"
              : project.status === "paused"
                ? "bg-amber-500"
                : project.status === "cancelled"
                  ? "bg-rose-500"
                  : "bg-sky-500"
        }`}
      />

      <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge
              status={project.status}
              label={statusConfig.label}
              size="sm"
            />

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
                className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10"
              >
                <FolderInput className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Button>
            )}
          </div>

          <div>
            <h3 className="font-display text-base font-bold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
              {project.title}
            </h3>

            <div className="mt-2 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                <Building2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span className="truncate text-foreground/85">
                  {project.clientName}
                </span>
              </div>
              {project.address && (
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span className="truncate">{project.address}</span>
                </div>
              )}
              {project.expectedEndDate && (
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                  <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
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

        <div className="space-y-3 pt-3 border-t border-border/70">
          {project.hasCommercialData &&
          project.approvedBudgetTotal !== undefined &&
          project.approvedBudgetTotal !== null ? (
            <div className="flex items-center justify-between text-xs bg-muted/50 rounded-lg px-3 py-2 border border-border">
              <span className="text-muted-foreground font-medium">
                Valor Previsto:
              </span>
              <span className="font-mono font-bold text-foreground tabular-nums">
                {formatCurrency(project.approvedBudgetTotal)}
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs bg-muted/50 rounded-lg px-3 py-2 border border-border">
              <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
                Escopo Previsto:
              </span>
              <span className="font-mono font-bold text-foreground tabular-nums">
                {project.scopeItemsCount}{" "}
                {project.scopeItemsCount === 1 ? "item" : "itens"}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5 font-medium text-foreground/80 tabular-nums">
              <File className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
              {projectMeasurementsCount}{" "}
              {projectMeasurementsCount === 1 ? "medição" : "medições"}
            </span>

            <span className="inline-flex items-center gap-1 text-xs font-bold text-primary group-hover:translate-x-0.5 transition-transform">
              <span>Abrir</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
