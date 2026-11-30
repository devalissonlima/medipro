import React from "react"
import { useNavigate } from "react-router-dom"
import { ArrowUpRight, Briefcase, File, History } from "lucide-react"
import { Badge } from "@/components/ui/badge"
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
            <History className="h-4 w-4 text-amber-600" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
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
                className="group flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-3.5 text-left shadow-2xs transition-all hover:border-amber-400 hover:shadow-sm"
              >
                <div className="space-y-1.5 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
                      <Briefcase className="h-3.5 w-3.5" />
                    </span>
                    {item.entityStatus && (
                      <Badge
                        variant="outline"
                        className="text-[10px] font-semibold px-2 py-0 bg-slate-50 text-slate-700 border-slate-200"
                      >
                        {item.entityStatus}
                      </Badge>
                    )}
                  </div>

                  <p className="text-xs font-bold text-slate-900 group-hover:text-amber-800 line-clamp-1 pt-0.5">
                    {item.entityTitle}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 mt-2 border-t border-slate-100 w-full text-[11px] text-slate-500">
                  <span>Abrir obra</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-amber-600 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </Button>
            ))}
          </div>
        </div>
      )}

      {recentMeasurements.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-blue-600" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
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
                className="group flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-3.5 text-left shadow-2xs transition-all hover:border-amber-400 hover:shadow-sm"
              >
                <div className="space-y-1.5 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
                      <File className="h-4 w-4" />
                    </span>
                    {item.entityStatus && (
                      <Badge
                        variant="outline"
                        className="text-[10px] font-semibold px-2 py-0 bg-slate-50 text-slate-700 border-slate-200"
                      >
                        {item.entityStatus}
                      </Badge>
                    )}
                  </div>

                  <p className="text-xs font-bold text-slate-900 group-hover:text-amber-800 line-clamp-1 pt-0.5">
                    {item.entityTitle}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 mt-2 border-t border-slate-100 w-full text-[11px] text-slate-500">
                  <span>Abrir medição</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-amber-600 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
