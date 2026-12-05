import React from "react"
import { useNavigate } from "react-router-dom"
import { ArrowUpRight, Briefcase, File, History } from "lucide-react"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useRecentAccesses } from "@/hooks/api/useTenancy"

export const RecentAccessSection: React.FC = () => {
  const navigate = useNavigate()
  const { data: recentAccesses, isLoading } = useRecentAccesses({ limit: 8 })

  if (isLoading) {
    return (
      <div className="space-y-2.5">
        <Skeleton className="h-4 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  const items = recentAccesses ?? []
  const recentProjects = items
    .filter((i) => i.entityType === "project")
    .slice(0, 4)
  const recentMeasurements = items
    .filter((i) => i.entityType === "measurement")
    .slice(0, 4)

  if (recentProjects.length === 0 && recentMeasurements.length === 0) {
    return null
  }

  return (
    <div className="space-y-4">
      {recentProjects.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" strokeWidth={1.75} />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Últimos Projetos Acessados
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recentProjects.map((item) => (
              <Button
                key={item.id}
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => navigate(item.targetRoute)}
                className="group flex flex-col justify-between rounded-xl border border-border bg-card p-3.5 text-left shadow-card transition-all hover:border-primary/50 hover:shadow-elevated"
              >
                <div className="space-y-2 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                      <Briefcase className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    {item.entityStatus && (
                      <StatusBadge status={item.entityStatus} size="sm" />
                    )}
                  </div>

                  <p className="text-xs font-bold text-foreground group-hover:text-primary line-clamp-1 pt-0.5 transition-colors">
                    {item.entityTitle}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2.5 mt-2.5 border-t border-border/60 w-full text-[11px] text-muted-foreground">
                  <span>Abrir obra</span>
                  <ArrowUpRight
                    strokeWidth={1.75}
                    className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </div>
              </Button>
            ))}
          </div>
        </div>
      )}

      {recentMeasurements.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <History
              className="h-4 w-4 text-sky-600 dark:text-sky-400"
              strokeWidth={1.75}
            />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Últimas Medições Acessadas
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recentMeasurements.map((item) => (
              <Button
                key={item.id}
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => navigate(item.targetRoute)}
                className="group flex flex-col justify-between rounded-xl border border-border bg-card p-3.5 text-left shadow-card transition-all hover:border-primary/50 hover:shadow-elevated"
              >
                <div className="space-y-2 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-300">
                      <File className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    {item.entityStatus && (
                      <StatusBadge status={item.entityStatus} size="sm" />
                    )}
                  </div>

                  <p className="text-xs font-bold text-foreground group-hover:text-primary line-clamp-1 pt-0.5 transition-colors">
                    {item.entityTitle}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2.5 mt-2.5 border-t border-border/60 w-full text-[11px] text-muted-foreground">
                  <span>Abrir medição</span>
                  <ArrowUpRight
                    strokeWidth={1.75}
                    className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </div>
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
